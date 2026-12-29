import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

interface DotItem {
  x: number;
  y: number;
  r: number;
}

interface EstimatePrompt {
  kind: 'dots' | 'round';
  dots?: DotItem[];
  expr?: string;
  answer: number;
  choices: number[];
}

function generateEstimatePrompt(roundIdx: number, tier: number): EstimatePrompt {
  const isDots = roundIdx % 2 === 0;

  if (isDots) {
    const count = 12 + Math.floor(Math.random() * (14 + tier * 6));
    const dots: DotItem[] = [];
    for (let i = 0; i < count; i += 1) {
      dots.push({
        x: 24 + Math.random() * 252,
        y: 18 + Math.random() * 94,
        r: 4 + Math.random() * 2.2,
      });
    }
    const step = Math.max(4, Math.round(count * 0.22));
    const offsetIdx = Math.floor(Math.random() * 4);
    const choices = [0, 1, 2, 3].map((i) => Math.max(5, count + (i - offsetIdx) * step));
    const unique = Array.from(new Set(choices));
    while (unique.length < 4) unique.push(count + unique.length * step);
    return {
      kind: 'dots',
      dots,
      answer: count,
      choices: unique.sort((a, b) => a - b),
    };
  }

  // Big-number quick rounding estimate
  const templates = [
    () => {
      const a = (Math.floor(Math.random() * 7) + 2) * 10 + (Math.random() < 0.5 ? -1 : 1);
      const b = (Math.floor(Math.random() * 6) + 2) * 10 + (Math.random() < 0.5 ? -1 : 1);
      const rounded = Math.round((a * b) / 100) * 100;
      const step = rounded >= 1000 ? 200 : 100;
      return { expr: `${a} × ${b}`, answer: rounded, step };
    },
    () => {
      const a = (Math.floor(Math.random() * 7) + 2) * 100 + Math.floor(Math.random() * 17) - 8;
      const b = (Math.floor(Math.random() * 6) + 2) * 100 + Math.floor(Math.random() * 17) - 8;
      const rounded = Math.round((a + b) / 100) * 100;
      return { expr: `${a} + ${b}`, answer: rounded, step: 100 };
    },
  ];
  const pick = templates[Math.floor(Math.random() * templates.length)]();
  const offsetIdx = Math.floor(Math.random() * 4);
  const choices = [0, 1, 2, 3].map((i) => Math.max(100, pick.answer + (i - offsetIdx) * pick.step));
  const unique = Array.from(new Set(choices));
  while (unique.length < 4) unique.push(pick.answer + unique.length * pick.step);
  return {
    kind: 'round',
    expr: pick.expr,
    answer: pick.answer,
    choices: unique.sort((a, b) => a - b),
  };
}

export function EstimateRushGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalSec = 45;
  const baseTier = difficulty === 'intense' ? 3 : difficulty === 'casual' ? 1 : 2;
  const finishedRef = useRef(false);

  const [timeLeft, setTimeLeft] = useState(totalSec);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [roundIdx, setRoundIdx] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');
  const [prompt, setPrompt] = useState<EstimatePrompt>(() => generateEstimatePrompt(0, baseTier));

  const latestRef = useRef({ score, correct, attempts, bestStreak });
  latestRef.current = { score, correct, attempts, bestStreak };

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `${timeLeft}s`,
      progressPercent: ((totalSec - timeLeft) / totalSec) * 100,
    });
  }, [score, streak, timeLeft, onHudChange]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          if (!finishedRef.current) {
            finishedRef.current = true;
            sound.complete();
            const stats = latestRef.current;
            const accuracy =
              stats.attempts > 0 ? Math.round((stats.correct / stats.attempts) * 100) : 0;
            const normalized = clampScore(
              (stats.score / 1850) * 900 * difficultyMultiplier(difficulty) + accuracy * 1.15,
            );
            onComplete({
              rawScore: stats.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: stats.bestStreak,
              roundsCompleted: stats.correct,
              summaryStatLabel: 'Estimates',
              summaryStatValue: `${stats.correct} hits`,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [difficulty, onComplete]);

  const handleChoice = (val: number) => {
    if (finishedRef.current) return;
    setAttempts((a) => a + 1);
    const nextIdx = roundIdx + 1;

    if (val === prompt.answer) {
      const nextStreak = streak + 1;
      setCorrect((c) => c + 1);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setScore((s) => s + 70 + Math.min(nextStreak, 10) * 9);
      setFeedback('good');
      sound.correct(nextStreak);
    } else {
      setStreak(0);
      setFeedback('bad');
      sound.wrong();
    }

    setRoundIdx(nextIdx);
    setPrompt(generateEstimatePrompt(nextIdx, baseTier + Math.floor(correct / 6)));
    window.setTimeout(() => setFeedback('idle'), 210);
  };

  return (
    <div className="game-stage">
      <div className="game-banner">
        {prompt.kind === 'dots'
          ? 'Estimate the number of dots in the cloud — pick the closest value'
          : 'Snap to the closest rounded estimate'}
      </div>

      <div className={`prompt-card estimate-stage prompt-card-${feedback}`}>
        {prompt.kind === 'dots' && prompt.dots ? (
          <svg
            key={`dots-${roundIdx}`}
            viewBox="0 0 300 130"
            className="estimate-dots-svg card-deal-in"
            role="img"
            aria-label="Dot cloud estimation field"
          >
            {prompt.dots.map((d, i) => (
              <circle
                key={i}
                cx={d.x}
                cy={d.y}
                r={d.r}
                fill={i % 3 === 0 ? '#D97706' : '#F59E0B'}
                fillOpacity="0.9"
              />
            ))}
          </svg>
        ) : (
          <div key={`round-${roundIdx}`} className="estimate-expr-wrap card-deal-in">
            <span className="percent-kicker">NEAREST ESTIMATE</span>
            <strong className="estimate-expr mono-num">{prompt.expr} ≈ ?</strong>
          </div>
        )}
      </div>

      <div className="choice-grid-2x2">
        {prompt.choices.map((c) => (
          <button
            key={c}
            type="button"
            className="choice-btn choice-btn-lg mono-num"
            onClick={() => handleChoice(c)}
          >
            ≈ {c}
          </button>
        ))}
      </div>
    </div>
  );
}

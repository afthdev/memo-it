import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

interface PercentQuestion {
  pct: number;
  base: number;
  mode: 'of' | 'off';
  answer: number;
  choices: number[];
}

const EASY_PCTS = [10, 20, 25, 50, 75];
const HARD_PCTS = [5, 10, 15, 20, 25, 30, 40, 60, 75, 80];

function makePercentChoices(answer: number): number[] {
  const set = new Set<number>([answer]);
  const deltas = [-20, -15, -10, -8, -5, -4, -2, 2, 4, 5, 8, 10, 15, 20];
  while (set.size < 4) {
    const d = deltas[Math.floor(Math.random() * deltas.length)];
    const candidate = answer + d;
    if (candidate > 0 && candidate !== answer) {
      set.add(candidate);
    }
  }
  return Array.from(set).sort(() => Math.random() - 0.5);
}

function generatePercentQuestion(tier: number): PercentQuestion {
  const pctPool = tier <= 1 ? EASY_PCTS : HARD_PCTS;
  for (let guard = 0; guard < 40; guard += 1) {
    const pct = pctPool[Math.floor(Math.random() * pctPool.length)];
    const basePool = [20, 40, 50, 60, 80, 100, 120, 140, 160, 200, 240, 300];
    const base = basePool[Math.floor(Math.random() * basePool.length)];
    const part = (pct * base) / 100;
    if (Number.isInteger(part) && part > 0) {
      const mode: 'of' | 'off' = tier >= 3 && Math.random() < 0.35 ? 'off' : 'of';
      const answer = mode === 'of' ? part : base - part;
      return {
        pct,
        base,
        mode,
        answer,
        choices: makePercentChoices(answer),
      };
    }
  }
  return { pct: 25, base: 80, mode: 'of', answer: 20, choices: [15, 20, 25, 30] };
}

export function PercentPulseGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalSec = 45;
  const baseTier = difficulty === 'intense' ? 3 : difficulty === 'casual' ? 1 : 2;
  const finishedRef = useRef(false);

  const [timeLeft, setTimeLeft] = useState(totalSec);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [nonce, setNonce] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');
  const [question, setQuestion] = useState<PercentQuestion>(() =>
    generatePercentQuestion(baseTier),
  );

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
              (stats.score / 1950) * 900 * difficultyMultiplier(difficulty) + accuracy * 1.15,
            );
            onComplete({
              rawScore: stats.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: stats.bestStreak,
              roundsCompleted: stats.correct,
              summaryStatLabel: 'Solved',
              summaryStatValue: `${stats.correct} pct`,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [difficulty, onComplete]);

  const handleAnswer = (val: number) => {
    if (finishedRef.current) return;
    setAttempts((a) => a + 1);
    let nextCorrect = correct;

    if (val === question.answer) {
      const nextStreak = streak + 1;
      nextCorrect = correct + 1;
      setCorrect(nextCorrect);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setScore((s) => s + 70 + Math.min(nextStreak, 10) * 10);
      setFeedback('good');
      sound.correct(nextStreak);
    } else {
      setStreak(0);
      setFeedback('bad');
      sound.wrong();
    }

    setNonce((n) => n + 1);
    setQuestion(generatePercentQuestion(baseTier + Math.floor(nextCorrect / 5)));
    window.setTimeout(() => setFeedback('idle'), 210);
  };

  const radius = 38;
  const circ = 2 * Math.PI * radius;
  const gaugeShare = question.mode === 'of' ? question.pct : 100 - question.pct;

  return (
    <div className="game-stage">
      <div className="game-banner">
        {question.mode === 'of'
          ? 'Calculate the exact percentage value'
          : 'Discount mode: calculate the final price after % OFF'}
      </div>

      <div className={`prompt-card percent-stage prompt-card-${feedback}`}>
        <div key={nonce} className="percent-visual-row card-deal-in">
          <svg viewBox="0 0 96 96" width="88" height="88" aria-hidden="true">
            <circle cx="48" cy="48" r={radius} fill="none" stroke="var(--ring-track)" strokeWidth="8" />
            <circle
              cx="48"
              cy="48"
              r={radius}
              fill="none"
              stroke="#D97706"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={`${(gaugeShare / 100) * circ} ${circ}`}
              transform="rotate(-90 48 48)"
            />
            <text
              x="48"
              y="53"
              textAnchor="middle"
              fill="var(--cat-math-text)"
              fontSize="16"
              fontWeight="900"
              fontFamily="ui-monospace, monospace"
            >
              {question.pct}%
            </text>
          </svg>

          <div className="percent-prompt-text">
            <span className="percent-kicker">
              {question.mode === 'of' ? 'SHARE OF TOTAL' : 'AFTER DISCOUNT'}
            </span>
            <strong className="percent-equation mono-num">
              {question.pct}% {question.mode === 'of' ? 'of' : 'off'} {question.base}
            </strong>
          </div>
        </div>
      </div>

      <div className="choice-grid-2x2">
        {question.choices.map((c) => (
          <button
            key={c}
            type="button"
            className="choice-btn choice-btn-lg mono-num"
            onClick={() => handleAnswer(c)}
          >
            {c}
          </button>
        ))}
      </div>
    </div>
  );
}

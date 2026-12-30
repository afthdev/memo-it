import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

interface RatioPrompt {
  a: number;
  b: number;
  c: number;
  answer: number;
  choices: number[];
}

function nextRatioPrompt(streak: number): RatioPrompt {
  const a = 2 + Math.floor(Math.random() * 6);
  let b = 2 + Math.floor(Math.random() * 7);
  if (b === a) b += 1;
  const k = 2 + Math.floor(Math.random() * (streak < 4 ? 4 : 7));
  const c = a * k;
  const answer = b * k;

  const set = new Set<number>([answer]);
  const offsets = [-b, -k, -2, -1, 1, 2, k, b];
  while (set.size < 4) {
    const off = offsets[Math.floor(Math.random() * offsets.length)];
    if (answer + off > 0) set.add(answer + off);
  }
  return { a, b, c, answer, choices: Array.from(set).sort((x, y) => x - y) };
}

export function RatioScaleGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalSec = 45;
  const finishedRef = useRef(false);

  const [timeLeft, setTimeLeft] = useState(totalSec);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [nonce, setNonce] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');
  const [prompt, setPrompt] = useState<RatioPrompt>(() => nextRatioPrompt(0));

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
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          if (!finishedRef.current) {
            finishedRef.current = true;
            sound.complete();
            const s = latestRef.current;
            const accuracy = s.attempts > 0 ? Math.round((s.correct / s.attempts) * 100) : 0;
            const normalized = clampScore(
              (s.score / 1800) * 890 * difficultyMultiplier(difficulty) + accuracy * 1.15,
            );
            onComplete({
              rawScore: s.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: s.bestStreak,
              roundsCompleted: s.correct,
              summaryStatLabel: 'Ratios Scaled',
              summaryStatValue: `${s.correct} solved`,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [difficulty, onComplete]);

  const handlePick = (val: number) => {
    if (finishedRef.current) return;
    setAttempts((a) => a + 1);
    let nextStreak = streak;
    if (val === prompt.answer) {
      nextStreak = streak + 1;
      setCorrect((c) => c + 1);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setScore((s) => s + 80 + Math.min(nextStreak, 10) * 10);
      setFeedback('good');
      sound.correct(nextStreak);
    } else {
      nextStreak = 0;
      setStreak(0);
      setFeedback('bad');
      sound.wrong();
    }
    setNonce((n) => n + 1);
    setPrompt(nextRatioPrompt(nextStreak));
    window.setTimeout(() => setFeedback('idle'), 200);
  };

  const totalBase = prompt.a + prompt.b;
  const pctA = Math.round((prompt.a / totalBase) * 100);

  return (
    <div className="game-stage">
      <div className="game-banner">Scale the proportion evenly — find the missing value</div>

      <div className={`prompt-card prompt-card-${feedback}`}>
        <div key={nonce} className="card-deal-in" style={{ width: '100%', textAlign: 'center' }}>
          <div className="ratio-bar-visual" aria-hidden="true">
            <div style={{ width: `${pctA}%`, backgroundColor: '#D97706' }}>{prompt.a}</div>
            <div style={{ width: `${100 - pctA}%`, backgroundColor: '#3F51B5' }}>{prompt.b}</div>
          </div>
          <strong className="mono-num" style={{ fontSize: '2.1rem', display: 'block', marginTop: 14 }}>
            {prompt.a} : {prompt.b} = {prompt.c} : ?
          </strong>
        </div>
      </div>

      <div className="choice-grid-2x2">
        {prompt.choices.map((val) => (
          <button
            key={val}
            type="button"
            className="choice-btn mono-num"
            onClick={() => handlePick(val)}
          >
            {val}
          </button>
        ))}
      </div>
    </div>
  );
}

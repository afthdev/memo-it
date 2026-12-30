import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

interface ClockPrompt {
  startMin: number; // minutes past 12:00 (0..719)
  deltaMin: number; // signed minutes
  answerStr: string;
  choices: string[];
}

function fmtClock(totalMin: number): string {
  const norm = ((totalMin % 720) + 720) % 720;
  const h = Math.floor(norm / 60) || 12;
  const m = norm % 60;
  return `${h}:${String(m).padStart(2, '0')}`;
}

function fmtDelta(delta: number): string {
  const sign = delta >= 0 ? '+' : '−';
  const abs = Math.abs(delta);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  if (h > 0 && m > 0) return `${sign}${h}h ${m}m`;
  if (h > 0) return `${sign}${h}h`;
  return `${sign}${m}m`;
}

function generateClockPrompt(): ClockPrompt {
  const startH = Math.floor(Math.random() * 12);
  const startM = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55][Math.floor(Math.random() * 12)];
  const startMin = startH * 60 + startM;
  const deltas = [25, 35, 45, 50, 75, 85, 95, 105, 130, -25, -35, -45, -50, -75, -85];
  const deltaMin = deltas[Math.floor(Math.random() * deltas.length)];
  const ansMin = startMin + deltaMin;
  const answerStr = fmtClock(ansMin);

  const opts = new Set<string>([answerStr]);
  const shifts = [-60, -15, -10, 10, 15, 30, 60];
  while (opts.size < 4) {
    const s = shifts[Math.floor(Math.random() * shifts.length)];
    opts.add(fmtClock(ansMin + s));
  }

  return {
    startMin,
    deltaMin,
    answerStr,
    choices: Array.from(opts).sort(() => Math.random() - 0.5),
  };
}

function AnalogClockSvg({ totalMin }: { totalMin: number }) {
  const m = totalMin % 60;
  const h = (totalMin / 60) % 12;
  const minAngle = (m * 6 - 90) * (Math.PI / 180);
  const hourAngle = (h * 30 - 90) * (Math.PI / 180);

  return (
    <svg viewBox="0 0 120 120" width="118" height="118" role="img" aria-label={`Analog clock showing ${fmtClock(totalMin)}`}>
      <circle cx="60" cy="60" r="52" fill="var(--bg-page)" stroke="var(--border-strong)" strokeWidth="2.5" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i * 30 - 90) * (Math.PI / 180);
        const r1 = i % 3 === 0 ? 41 : 45;
        return (
          <line
            key={i}
            x1={60 + Math.cos(a) * r1}
            y1={60 + Math.sin(a) * r1}
            x2={60 + Math.cos(a) * 49}
            y2={60 + Math.sin(a) * 49}
            stroke="var(--text-secondary)"
            strokeWidth={i % 3 === 0 ? 2.4 : 1.3}
            strokeLinecap="round"
          />
        );
      })}
      {/* Hour hand */}
      <line
        x1="60"
        y1="60"
        x2={60 + Math.cos(hourAngle) * 28}
        y2={60 + Math.sin(hourAngle) * 28}
        stroke="var(--text-primary)"
        strokeWidth="4"
        strokeLinecap="round"
      />
      {/* Minute hand */}
      <line
        x1="60"
        y1="60"
        x2={60 + Math.cos(minAngle) * 40}
        y2={60 + Math.sin(minAngle) * 40}
        stroke="#D97706"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <circle cx="60" cy="60" r="4" fill="#D97706" />
    </svg>
  );
}

export function ClockMathGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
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
  const [prompt, setPrompt] = useState<ClockPrompt>(() => generateClockPrompt());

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
              (s.score / 1600) * 890 * difficultyMultiplier(difficulty) + accuracy * 1.15,
            );
            onComplete({
              rawScore: s.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: s.bestStreak,
              roundsCompleted: s.correct,
              summaryStatLabel: 'Times Solved',
              summaryStatValue: `${s.correct} clocks`,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [difficulty, onComplete]);

  const handlePick = (val: string) => {
    if (finishedRef.current) return;
    setAttempts((a) => a + 1);
    if (val === prompt.answerStr) {
      const nextStreak = streak + 1;
      setCorrect((c) => c + 1);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setScore((s) => s + 90 + Math.min(nextStreak, 10) * 10);
      setFeedback('good');
      sound.correct(nextStreak);
    } else {
      setStreak(0);
      setFeedback('bad');
      sound.wrong();
    }
    setNonce((n) => n + 1);
    setPrompt(generateClockPrompt());
    window.setTimeout(() => setFeedback('idle'), 200);
  };

  return (
    <div className="game-stage">
      <div className="game-banner">
        Read the clock and shift by <strong className="mono-num">{fmtDelta(prompt.deltaMin)}</strong>
      </div>

      <div className={`prompt-card prompt-card-${feedback}`}>
        <div key={nonce} className="card-deal-in" style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <AnalogClockSvg totalMin={prompt.startMin} />
          <strong className="mono-num" style={{ fontSize: '1.75rem', color: 'var(--cat-math-text)' }}>
            {fmtDelta(prompt.deltaMin)}
          </strong>
        </div>
      </div>

      <div className="choice-grid-2x2">
        {prompt.choices.map((opt) => (
          <button
            key={opt}
            type="button"
            className="choice-btn mono-num"
            onClick={() => handlePick(opt)}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

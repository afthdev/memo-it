import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

function toRoman(num: number): string {
  const map: [number, string][] = [
    [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
    [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
  ];
  let n = num;
  let out = '';
  for (const [val, sym] of map) {
    while (n >= val) {
      out += sym;
      n -= val;
    }
  }
  return out;
}

interface RomanPrompt {
  mode: 'decode' | 'encode';
  question: string;
  answer: string;
  choices: string[];
}

function nextRomanPrompt(streak: number): RomanPrompt {
  const maxN = streak < 4 ? 49 : streak < 8 ? 99 : 149;
  const val = 4 + Math.floor(Math.random() * maxN);
  const mode: 'decode' | 'encode' = streak >= 3 && Math.random() < 0.4 ? 'encode' : 'decode';

  const vals = new Set<number>([val]);
  const deltas = [-10, -5, -2, -1, 1, 2, 5, 10, 11, -9];
  while (vals.size < 4) {
    const d = deltas[Math.floor(Math.random() * deltas.length)];
    if (val + d >= 1 && val + d <= 199) vals.add(val + d);
  }
  const arr = Array.from(vals).sort(() => Math.random() - 0.5);

  if (mode === 'decode') {
    return {
      mode,
      question: toRoman(val),
      answer: String(val),
      choices: arr.map(String),
    };
  }
  return {
    mode,
    question: String(val),
    answer: toRoman(val),
    choices: arr.map(toRoman),
  };
}

export function RomanNumeralsGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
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
  const [prompt, setPrompt] = useState<RomanPrompt>(() => nextRomanPrompt(0));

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
              (s.score / 2000) * 890 * difficultyMultiplier(difficulty) + accuracy * 1.15,
            );
            onComplete({
              rawScore: s.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: s.bestStreak,
              roundsCompleted: s.correct,
              summaryStatLabel: 'Translated',
              summaryStatValue: `${s.correct} numerals`,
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
    let nextStreak = streak;
    if (val === prompt.answer) {
      nextStreak = streak + 1;
      setCorrect((c) => c + 1);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setScore((s) => s + 75 + Math.min(nextStreak, 12) * 9);
      setFeedback('good');
      sound.correct(nextStreak);
    } else {
      nextStreak = 0;
      setStreak(0);
      setFeedback('bad');
      sound.wrong();
    }
    setNonce((n) => n + 1);
    setPrompt(nextRomanPrompt(nextStreak));
    window.setTimeout(() => setFeedback('idle'), 200);
  };

  return (
    <div className="game-stage">
      <div className="game-banner">
        {prompt.mode === 'decode'
          ? 'Decode this Roman numeral into a modern number'
          : 'Encode this number into a Roman numeral'}
      </div>

      <div className={`prompt-card prompt-card-${feedback}`}>
        <strong
          key={nonce}
          className="card-deal-in"
          style={{
            fontSize: '2.7rem',
            letterSpacing: '0.1em',
            fontFamily: prompt.mode === 'decode' ? 'var(--font-serif)' : 'var(--font-mono)',
          }}
        >
          {prompt.question}
        </strong>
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

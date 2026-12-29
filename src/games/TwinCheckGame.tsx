import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

interface CodePair {
  left: string;
  right: string;
  identical: boolean;
}

const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CONFUSABLE: Record<string, string> = {
  B: '8',
  '8': 'B',
  E: 'F',
  F: 'E',
  M: 'N',
  N: 'M',
  P: 'R',
  R: 'P',
  C: 'G',
  G: 'C',
  D: 'Q',
  Q: 'D',
  '5': 'S',
  S: '5',
  '2': 'Z',
  Z: '2',
};

function generateCodePair(length: number): CodePair {
  let left = '';
  for (let i = 0; i < length; i += 1) {
    left += CHARS[Math.floor(Math.random() * CHARS.length)];
  }
  const identical = Math.random() < 0.48;
  if (identical) return { left, right: left, identical: true };

  const arr = left.split('');
  if (Math.random() < 0.35 && length >= 4) {
    // Adjacent transposition
    const idx = Math.floor(Math.random() * (length - 1));
    if (arr[idx] !== arr[idx + 1]) {
      [arr[idx], arr[idx + 1]] = [arr[idx + 1], arr[idx]];
      return { left, right: arr.join(''), identical: false };
    }
  }

  const pos = Math.floor(Math.random() * length);
  const orig = arr[pos];
  let rep = CONFUSABLE[orig] ?? CHARS[(CHARS.indexOf(orig) + 3) % CHARS.length];
  if (rep === orig) rep = CHARS[(CHARS.indexOf(orig) + 1) % CHARS.length];
  arr[pos] = rep;
  return { left, right: arr.join(''), identical: false };
}

export function TwinCheckGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalSec = 40;
  const baseLen = difficulty === 'intense' ? 6 : difficulty === 'casual' ? 4 : 5;
  const finishedRef = useRef(false);

  const [timeLeft, setTimeLeft] = useState(totalSec);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [nonce, setNonce] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');
  const [pair, setPair] = useState<CodePair>(() => generateCodePair(baseLen));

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
              (stats.score / 2300) * 900 * difficultyMultiplier(difficulty) + accuracy * 1.15,
            );
            onComplete({
              rawScore: stats.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: stats.bestStreak,
              roundsCompleted: stats.correct,
              summaryStatLabel: 'Verified',
              summaryStatValue: `${stats.correct} codes`,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [difficulty, onComplete]);

  const handleDecide = (claimsSame: boolean) => {
    if (finishedRef.current) return;
    setAttempts((a) => a + 1);
    let nextCorrect = correct;

    if (claimsSame === pair.identical) {
      const nextStreak = streak + 1;
      nextCorrect = correct + 1;
      setCorrect(nextCorrect);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setScore((s) => s + 55 + Math.min(nextStreak, 12) * 8);
      setFeedback('good');
      sound.correct(nextStreak);
    } else {
      setStreak(0);
      setFeedback('bad');
      sound.wrong();
    }

    const nextLen = Math.min(7, baseLen + Math.floor(nextCorrect / 8));
    setNonce((n) => n + 1);
    setPair(generateCodePair(nextLen));
    window.setTimeout(() => setFeedback('idle'), 180);
  };

  return (
    <div className="game-stage">
      <div className="game-banner">Scan both verification codes — are they 100% identical?</div>

      <div className={`prompt-card twin-stage prompt-card-${feedback}`}>
        <div key={nonce} className="twin-codes-stack card-deal-in">
          <div className="twin-code-plaque">
            <span className="twin-code-tag">CODE A</span>
            <strong className="twin-code-str mono-num">{pair.left}</strong>
          </div>
          <div className="twin-code-plaque">
            <span className="twin-code-tag">CODE B</span>
            <strong className="twin-code-str mono-num">{pair.right}</strong>
          </div>
        </div>
      </div>

      <div className="choice-grid-2">
        <button
          type="button"
          className="choice-btn choice-btn-no"
          onClick={() => handleDecide(false)}
        >
          DIFFERENT
          <span className="choice-sub">Spot a mismatch</span>
        </button>
        <button
          type="button"
          className="choice-btn choice-btn-yes"
          onClick={() => handleDecide(true)}
        >
          IDENTICAL
          <span className="choice-sub">Exact character match</span>
        </button>
      </div>
    </div>
  );
}

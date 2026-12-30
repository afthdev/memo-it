import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

type Op = '+' | '−' | '×';

interface CraftPuzzle {
  target: number;
  nums: number[]; // 4 candidate operands
}

function evalOp(a: number, op: Op, b: number): number {
  if (op === '+') return a + b;
  if (op === '−') return a - b;
  return a * b;
}

function generateCraftPuzzle(streak: number): CraftPuzzle {
  const ops: Op[] = ['+', '−', '×'];
  const op = ops[Math.floor(Math.random() * ops.length)];
  let a = 0;
  let b = 0;
  if (op === '+') {
    a = 5 + Math.floor(Math.random() * (14 + streak));
    b = 4 + Math.floor(Math.random() * 14);
  } else if (op === '−') {
    a = 14 + Math.floor(Math.random() * 22);
    b = 3 + Math.floor(Math.random() * (a - 3));
  } else {
    a = 3 + Math.floor(Math.random() * 8);
    b = 3 + Math.floor(Math.random() * 8);
  }
  const target = evalOp(a, op, b);
  const pool = new Set<number>([a, b]);
  while (pool.size < 4) {
    pool.add(2 + Math.floor(Math.random() * 20));
  }
  return { target, nums: Array.from(pool).sort(() => Math.random() - 0.5) };
}

export function EquationBuilderGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalSec = 50;
  const finishedRef = useRef(false);

  const [timeLeft, setTimeLeft] = useState(totalSec);
  const [puzzle, setPuzzle] = useState<CraftPuzzle>(() => generateCraftPuzzle(0));
  const [firstIdx, setFirstIdx] = useState<number | null>(null);
  const [op, setOp] = useState<Op | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [solved, setSolved] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');

  const latestRef = useRef({ score, solved, attempts, bestStreak });
  latestRef.current = { score, solved, attempts, bestStreak };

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
            const accuracy = s.attempts > 0 ? Math.round((s.solved / s.attempts) * 100) : 0;
            const normalized = clampScore(
              (s.score / 1500) * 890 * difficultyMultiplier(difficulty) + accuracy * 1.15,
            );
            onComplete({
              rawScore: s.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: s.bestStreak,
              roundsCompleted: s.solved,
              summaryStatLabel: 'Crafted',
              summaryStatValue: `${s.solved} equations`,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [difficulty, onComplete]);

  const handleNumTap = (idx: number) => {
    if (finishedRef.current) return;
    sound.tap();
    if (firstIdx === null) {
      setFirstIdx(idx);
      return;
    }
    if (firstIdx === idx) {
      setFirstIdx(null);
      setOp(null);
      return;
    }
    if (op === null) {
      setFirstIdx(idx);
      return;
    }

    // Evaluate firstIdx (op) idx
    const val = evalOp(puzzle.nums[firstIdx], op, puzzle.nums[idx]);
    setAttempts((a) => a + 1);
    if (val === puzzle.target) {
      const nextStreak = streak + 1;
      setSolved((c) => c + 1);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setScore((s) => s + 110 + Math.min(nextStreak, 10) * 12);
      setFeedback('good');
      sound.correct(nextStreak);
      setPuzzle(generateCraftPuzzle(nextStreak));
    } else {
      setStreak(0);
      setFeedback('bad');
      sound.wrong();
    }
    setFirstIdx(null);
    setOp(null);
    window.setTimeout(() => setFeedback('idle'), 240);
  };

  return (
    <div className="game-stage">
      <div className="game-banner">
        Tap <strong>Number → Operator → Number</strong> to equal the Target!
      </div>

      <div className={`prompt-card prompt-card-${feedback}`}>
        <span className="intro-hint">TARGET VALUE</span>
        <strong className="mono-num" style={{ fontSize: '2.5rem', color: 'var(--cat-math-text)' }}>
          {puzzle.target}
        </strong>
        <div className="equation-craft-preview mono-num">
          <span>{firstIdx !== null ? puzzle.nums[firstIdx] : '?'}</span>
          <span>{op ?? '◦'}</span>
          <span>?</span>
          <span>= {puzzle.target}</span>
        </div>
      </div>

      <div className="choice-grid-2x2">
        {puzzle.nums.map((n, idx) => (
          <button
            key={`${idx}-${n}`}
            type="button"
            className={`choice-btn mono-num ${firstIdx === idx ? 'party-count-active' : ''}`}
            onClick={() => handleNumTap(idx)}
          >
            {n}
          </button>
        ))}
      </div>

      <div className="choice-grid-3">
        {(['+', '−', '×'] as Op[]).map((sym) => (
          <button
            key={sym}
            type="button"
            className={`choice-btn mono-num ${op === sym ? 'party-count-active' : ''}`}
            disabled={firstIdx === null}
            onClick={() => {
              sound.tap();
              setOp(sym);
            }}
          >
            {sym}
          </button>
        ))}
      </div>
    </div>
  );
}

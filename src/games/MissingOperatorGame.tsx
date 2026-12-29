import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

type OpSymbol = '+' | '−' | '×' | '÷';

interface OpPuzzle {
  a: number;
  b: number;
  result: number;
  answer: OpSymbol;
}

const OPS: OpSymbol[] = ['+', '−', '×', '÷'];

function evaluate(a: number, b: number, op: OpSymbol): number {
  if (op === '+') return a + b;
  if (op === '−') return a - b;
  if (op === '×') return a * b;
  return b !== 0 && a % b === 0 ? a / b : Number.NaN;
}

function generateOpPuzzle(tier: number): OpPuzzle {
  for (let guard = 0; guard < 40; guard += 1) {
    const op = OPS[Math.floor(Math.random() * OPS.length)];
    let a = 6;
    let b = 3;
    let result = 9;

    if (op === '+') {
      a = Math.floor(Math.random() * (14 + tier * 6)) + 5;
      b = Math.floor(Math.random() * (12 + tier * 5)) + 4;
      result = a + b;
    } else if (op === '−') {
      a = Math.floor(Math.random() * (18 + tier * 7)) + 14;
      b = Math.floor(Math.random() * (a - 4)) + 3;
      result = a - b;
    } else if (op === '×') {
      a = Math.floor(Math.random() * Math.min(13, 5 + tier)) + 3;
      b = Math.floor(Math.random() * Math.min(11, 4 + tier)) + 2;
      result = a * b;
    } else {
      b = Math.floor(Math.random() * Math.min(10, 3 + tier)) + 2;
      result = Math.floor(Math.random() * Math.min(12, 4 + tier)) + 2;
      a = b * result;
    }

    // Guarantee strictly ONE unique valid operator so puzzles are never ambiguous (e.g. 2 ? 2 = 4)
    const validOps = OPS.filter((candidate) => evaluate(a, b, candidate) === result);
    if (validOps.length === 1) {
      return { a, b, result, answer: op };
    }
  }
  return { a: 12, b: 4, result: 48, answer: '×' };
}

export function MissingOperatorGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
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
  const [puzzle, setPuzzle] = useState<OpPuzzle>(() => generateOpPuzzle(baseTier));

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
              (stats.score / 2250) * 900 * difficultyMultiplier(difficulty) + accuracy * 1.1,
            );
            onComplete({
              rawScore: stats.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: stats.bestStreak,
              roundsCompleted: stats.correct,
              summaryStatLabel: 'Forged',
              summaryStatValue: `${stats.correct} eq`,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [difficulty, onComplete]);

  const handleSelect = (op: OpSymbol) => {
    if (finishedRef.current) return;
    setAttempts((a) => a + 1);
    let nextCorrect = correct;

    if (op === puzzle.answer) {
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

    setNonce((n) => n + 1);
    setPuzzle(generateOpPuzzle(baseTier + Math.floor(nextCorrect / 6)));
    window.setTimeout(() => setFeedback('idle'), 200);
  };

  return (
    <div className="game-stage">
      <div className="game-banner">Select the exact operator that completes the equation</div>

      <div className={`prompt-card arith-stage prompt-card-${feedback}`}>
        <div
          key={nonce}
          className="arith-equation-track card-deal-in"
          aria-label={`${puzzle.a} missing operator ${puzzle.b} equals ${puzzle.result}`}
        >
          <span className="arith-num-block mono-num">{puzzle.a}</span>
          <span className="arith-vault-slot mono-num" aria-hidden="true">?</span>
          <span className="arith-num-block mono-num">{puzzle.b}</span>
          <span className="arith-equals" aria-hidden="true">=</span>
          <span className="arith-num-block mono-num">{puzzle.result}</span>
        </div>
      </div>

      <div className="choice-grid-2x2">
        {OPS.map((op) => (
          <button
            key={op}
            type="button"
            className="choice-btn choice-btn-lg mono-num"
            onClick={() => handleSelect(op)}
            aria-label={
              op === '+'
                ? 'Plus'
                : op === '−'
                  ? 'Minus'
                  : op === '×'
                    ? 'Multiply'
                    : 'Divide'
            }
          >
            {op}
          </button>
        ))}
      </div>
    </div>
  );
}

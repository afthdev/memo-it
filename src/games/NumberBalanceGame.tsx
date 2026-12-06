import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

interface BalancePair {
  leftText: string;
  rightText: string;
  leftVal: number;
  rightVal: number;
  relation: 'left' | 'equal' | 'right';
}

function makeExpr(tier: number): { text: string; val: number } {
  const mode = Math.random();
  if (mode < 0.42) {
    const a = Math.floor(Math.random() * (10 + tier * 5)) + 4;
    const b = Math.floor(Math.random() * (8 + tier * 4)) + 3;
    return { text: `${a} + ${b}`, val: a + b };
  }
  if (mode < 0.74) {
    const a = Math.floor(Math.random() * (14 + tier * 6)) + 12;
    const b = Math.floor(Math.random() * (a - 3)) + 2;
    return { text: `${a} − ${b}`, val: a - b };
  }
  const a = Math.floor(Math.random() * Math.min(11, 3 + tier)) + 2;
  const b = Math.floor(Math.random() * Math.min(9, 3 + tier)) + 2;
  return { text: `${a} × ${b}`, val: a * b };
}

function generatePair(tier: number): BalancePair {
  const left = makeExpr(tier);
  // 22% chance to craft an exact equality for suspense
  if (Math.random() < 0.22 && left.val > 6) {
    const split = Math.floor(Math.random() * (left.val - 3)) + 2;
    const rightText = `${split} + ${left.val - split}`;
    return {
      leftText: left.text,
      rightText,
      leftVal: left.val,
      rightVal: left.val,
      relation: 'equal',
    };
  }

  let right = makeExpr(tier);
  // Keep values reasonably close so mental estimation is engaging
  let guard = 0;
  while (Math.abs(left.val - right.val) > 16 && guard < 12) {
    right = makeExpr(tier);
    guard += 1;
  }

  const relation: BalancePair['relation'] =
    left.val > right.val ? 'left' : left.val < right.val ? 'right' : 'equal';
  return {
    leftText: left.text,
    rightText: right.text,
    leftVal: left.val,
    rightVal: right.val,
    relation,
  };
}

export function NumberBalanceGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalSec = 45;
  const finishedRef = useRef(false);
  const baseTier = difficulty === 'intense' ? 3 : difficulty === 'casual' ? 1 : 2;

  const [timeLeft, setTimeLeft] = useState(totalSec);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');
  const [pair, setPair] = useState<BalancePair>(() => generatePair(baseTier));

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
              (stats.score / 2200) * 900 * difficultyMultiplier(difficulty) + accuracy * 1.1,
            );
            onComplete({
              rawScore: stats.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: stats.bestStreak,
              roundsCompleted: stats.correct,
              summaryStatLabel: 'Judged',
              summaryStatValue: `${stats.correct} pairs`,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [difficulty, onComplete]);

  const handlePick = (choice: BalancePair['relation']) => {
    if (finishedRef.current) return;
    setAttempts((a) => a + 1);

    if (choice === pair.relation) {
      const nextStreak = streak + 1;
      const nextCorrect = correct + 1;
      setCorrect(nextCorrect);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setScore((s) => s + 55 + Math.min(nextStreak, 12) * 8);
      setFeedback('good');
      sound.correct(nextStreak);
      setPair(generatePair(baseTier + Math.floor(nextCorrect / 6)));
    } else {
      setStreak(0);
      setFeedback('bad');
      sound.wrong();
      setPair(generatePair(baseTier + Math.floor(correct / 8)));
    }
    window.setTimeout(() => setFeedback('idle'), 190);
  };

  return (
    <div className="game-stage">
      <div className="game-banner">Which side is larger — or are they equal?</div>
      <div className={`balance-arena prompt-card-${feedback}`}>
        <div className="balance-side">
          <span className="balance-tag">LEFT</span>
          <strong className="balance-expr">{pair.leftText}</strong>
        </div>
        <div className="balance-vs">vs</div>
        <div className="balance-side">
          <span className="balance-tag">RIGHT</span>
          <strong className="balance-expr">{pair.rightText}</strong>
        </div>
      </div>

      <div className="choice-grid-3">
        <button type="button" className="choice-btn" onClick={() => handlePick('left')}>
          <span className="choice-symbol">&gt;</span>
          <span className="choice-sub">Left Bigger</span>
        </button>
        <button type="button" className="choice-btn" onClick={() => handlePick('equal')}>
          <span className="choice-symbol">=</span>
          <span className="choice-sub">Equal</span>
        </button>
        <button type="button" className="choice-btn" onClick={() => handlePick('right')}>
          <span className="choice-symbol">&lt;</span>
          <span className="choice-sub">Right Bigger</span>
        </button>
      </div>
    </div>
  );
}

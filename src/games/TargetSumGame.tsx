import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

interface SumBoard {
  tiles: number[];
  target: number;
}

function generateSumBoard(tier: number): SumBoard {
  const maxVal = Math.min(28, 11 + tier * 3);
  const tiles: number[] = [];
  for (let i = 0; i < 9; i += 1) {
    tiles.push(Math.floor(Math.random() * maxVal) + 2);
  }
  const pickCount = tier >= 3 && Math.random() < 0.55 ? 3 : 2;
  const indices = Array.from({ length: 9 }, (_, i) => i).sort(() => Math.random() - 0.5);
  const chosen = indices.slice(0, pickCount);
  const target = chosen.reduce((sum, idx) => sum + tiles[idx], 0);
  return { tiles, target };
}

export function TargetSumGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalSec = 50;
  const baseTier = difficulty === 'intense' ? 3 : difficulty === 'casual' ? 1 : 2;
  const finishedRef = useRef(false);

  const [timeLeft, setTimeLeft] = useState(totalSec);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [cleared, setCleared] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [selected, setSelected] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');
  const [board, setBoard] = useState<SumBoard>(() => generateSumBoard(baseTier));
  const [nonce, setNonce] = useState(0);

  const latestRef = useRef({ score, cleared, attempts, bestStreak });
  latestRef.current = { score, cleared, attempts, bestStreak };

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
              stats.attempts > 0 ? Math.round((stats.cleared / stats.attempts) * 100) : 0;
            const normalized = clampScore(
              (stats.score / 1850) * 900 * difficultyMultiplier(difficulty) + accuracy * 1.15,
            );
            onComplete({
              rawScore: stats.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: stats.bestStreak,
              roundsCompleted: stats.cleared,
              summaryStatLabel: 'Targets Hit',
              summaryStatValue: `${stats.cleared}`,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [difficulty, onComplete]);

  const currentSum = selected.reduce((s, idx) => s + board.tiles[idx], 0);
  const fillPct = Math.min(100, Math.round((currentSum / Math.max(1, board.target)) * 100));

  const handleTileTap = (idx: number) => {
    if (finishedRef.current || feedback !== 'idle') return;

    if (selected.includes(idx)) {
      sound.tap();
      setSelected((prev) => prev.filter((i) => i !== idx));
      return;
    }

    const nextSelected = [...selected, idx];
    const nextSum = nextSelected.reduce((s, i) => s + board.tiles[i], 0);

    if (nextSum === board.target) {
      const nextStreak = streak + 1;
      const nextCleared = cleared + 1;
      setSelected(nextSelected);
      setAttempts((a) => a + 1);
      setCleared(nextCleared);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setScore((s) => s + 90 + nextSelected.length * 15 + Math.min(nextStreak, 10) * 10);
      setFeedback('good');
      sound.correct(nextStreak);

      window.setTimeout(() => {
        setSelected([]);
        setFeedback('idle');
        setNonce((n) => n + 1);
        setBoard(generateSumBoard(baseTier + Math.floor(nextCleared / 4)));
      }, 260);
    } else if (nextSum > board.target) {
      setSelected(nextSelected);
      setAttempts((a) => a + 1);
      setStreak(0);
      setFeedback('bad');
      sound.wrong();

      window.setTimeout(() => {
        setSelected([]);
        setFeedback('idle');
      }, 300);
    } else {
      sound.tap();
      setSelected(nextSelected);
    }
  };

  return (
    <div className="game-stage">
      <div className="target-sum-banner">
        <span className="target-sum-label">TARGET SUM</span>
        <strong className="target-sum-value mono-num">{board.target}</strong>
        <span className="target-sum-sub mono-num">Current: {currentSum}</span>
      </div>

      <div className="matrix-meta-bar">
        <div className="matrix-preview-track" aria-hidden="true">
          <div
            className="sum-meter-fill"
            style={{
              width: `${fillPct}%`,
              backgroundColor: feedback === 'bad' ? 'var(--danger)' : '#D97706',
            }}
          />
        </div>
      </div>

      <div className={`matrix-board-frame prompt-card-${feedback}`}>
        <div
          key={nonce}
          className="matrix-grid card-deal-in"
          style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', maxWidth: '290px' }}
        >
          {board.tiles.map((val, idx) => {
            const isPicked = selected.includes(idx);
            return (
              <button
                key={idx}
                type="button"
                className={`matrix-tile sum-tile mono-num ${isPicked ? 'sum-tile-picked' : ''}`}
                onClick={() => handleTileTap(idx)}
                aria-pressed={isPicked}
              >
                {val}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

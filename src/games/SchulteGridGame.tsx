import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

function createShuffledGrid(size: number): number[] {
  const nums = Array.from({ length: size * size }, (_, i) => i + 1);
  for (let i = nums.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [nums[i], nums[j]] = [nums[j], nums[i]];
  }
  return nums;
}

export function SchulteGridGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalTables = 2;
  const gridSize = difficulty === 'intense' ? 5 : difficulty === 'casual' ? 3 : 4;
  const maxNum = gridSize * gridSize;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [tableIdx, setTableIdx] = useState(1);
  const [grid, setGrid] = useState<number[]>(() => createShuffledGrid(gridSize));
  const [nextNum, setNextNum] = useState(1);
  const [wrongNum, setWrongNum] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [hits, setHits] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);

  const totalTargets = maxNum * totalTables;

  useEffect(() => {
    const t = window.setInterval(() => {
      if (!finishedRef.current) {
        setElapsedSec(Math.round((Date.now() - startTimeRef.current) / 1000));
      }
    }, 500);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Table ${tableIdx}/${totalTables} · ${elapsedSec}s`,
      progressPercent: (hits / totalTargets) * 100,
    });
  }, [score, streak, tableIdx, elapsedSec, hits, totalTargets, onHudChange]);

  const handleTap = (num: number) => {
    if (finishedRef.current || num < nextNum) return;
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);

    if (num === nextNum) {
      const nextHits = hits + 1;
      const nextStreak = streak + 1;
      const nextBest = Math.max(bestStreak, nextStreak);
      const nextScore = score + 35 + Math.min(nextStreak, 12) * 4;
      setHits(nextHits);
      setStreak(nextStreak);
      setBestStreak(nextBest);
      setScore(nextScore);
      setWrongNum(null);
      sound.correct(nextStreak);

      if (num === maxNum) {
        if (tableIdx >= totalTables) {
          finishedRef.current = true;
          sound.complete();
          const duration = Math.max(5, Math.round((Date.now() - startTimeRef.current) / 1000));
          const accuracy = Math.round((nextHits / nextAttempts) * 100);
          const parSec = gridSize === 5 ? 48 : gridSize === 4 ? 26 : 14;
          const speedScore = Math.max(220, Math.min(920, Math.round(920 - Math.max(0, duration - parSec) * 14)));
          const normalized = clampScore(
            (speedScore * 0.78 + accuracy * 2.2) * difficultyMultiplier(difficulty),
          );
          onComplete({
            rawScore: nextScore,
            normalizedScore: normalized,
            accuracy,
            durationSec: duration,
            bestStreak: nextBest,
            roundsCompleted: totalTables,
            summaryStatLabel: 'Total Time',
            summaryStatValue: `${duration}s`,
          });
        } else {
          setTableIdx((t) => t + 1);
          setNextNum(1);
          setGrid(createShuffledGrid(gridSize));
        }
      } else {
        setNextNum((n) => n + 1);
      }
    } else {
      setStreak(0);
      setWrongNum(num);
      sound.wrong();
      window.setTimeout(() => setWrongNum(null), 220);
    }
  };

  return (
    <div className="game-stage">
      <div className="rule-pill">
        NEXT NUMBER TO TAP: <span className="mono-num">{nextNum}</span> of {maxNum}
      </div>

      <div className="matrix-board-frame">
        <div
          key={`schulte-${tableIdx}`}
          className="matrix-grid card-deal-in"
          style={{
            gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
            maxWidth: gridSize === 5 ? '348px' : '308px',
          }}
        >
          {grid.map((num) => {
            const cleared = num < nextNum;
            return (
              <button
                key={num}
                type="button"
                className={`matrix-tile schulte-tile mono-num ${
                  cleared ? 'schulte-tile-done' : ''
                } ${wrongNum === num ? 'tile-wrong' : ''}`}
                onClick={() => handleTap(num)}
                disabled={cleared}
                aria-label={`Number ${num}`}
              >
                {num}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

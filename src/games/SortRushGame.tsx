import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

function makeCluster(count: number, maxRange: number): number[] {
  const set = new Set<number>();
  while (set.size < count) {
    set.add(Math.floor(Math.random() * maxRange) + 1);
  }
  return Array.from(set).sort(() => Math.random() - 0.5);
}

export function SortRushGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalSec = 45;
  const count = difficulty === 'intense' ? 7 : difficulty === 'casual' ? 5 : 6;
  const finishedRef = useRef(false);

  const [timeLeft, setTimeLeft] = useState(totalSec);
  const [cluster, setCluster] = useState<number[]>(() => makeCluster(count, 49));
  const [clearedVals, setClearedVals] = useState<number[]>([]);
  const [wrongVal, setWrongVal] = useState<number | null>(null);
  const [boardsCleared, setBoardsCleared] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [hits, setHits] = useState(0);
  const [attempts, setAttempts] = useState(0);

  const latestRef = useRef({ score, hits, attempts, bestStreak, boardsCleared });
  latestRef.current = { score, hits, attempts, bestStreak, boardsCleared };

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
              stats.attempts > 0 ? Math.round((stats.hits / stats.attempts) * 100) : 0;
            const normalized = clampScore(
              (stats.score / 2550) * 900 * difficultyMultiplier(difficulty) + accuracy * 1.15,
            );
            onComplete({
              rawScore: stats.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: stats.bestStreak,
              roundsCompleted: stats.boardsCleared,
              summaryStatLabel: 'Sets Sorted',
              summaryStatValue: `${stats.boardsCleared}`,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [difficulty, onComplete]);

  const sortedAll = [...cluster].sort((a, b) => a - b);
  const expectedNext = sortedAll[clearedVals.length];

  const handleTap = (val: number) => {
    if (finishedRef.current || clearedVals.includes(val)) return;
    setAttempts((a) => a + 1);

    if (val === expectedNext) {
      const nextCleared = [...clearedVals, val];
      const nextStreak = streak + 1;
      setClearedVals(nextCleared);
      setHits((h) => h + 1);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setScore((s) => s + 34 + Math.min(nextStreak, 12) * 4);
      setWrongVal(null);
      sound.correct(nextStreak);

      if (nextCleared.length === cluster.length) {
        const nextBoards = boardsCleared + 1;
        setBoardsCleared(nextBoards);
        setScore((s) => s + 70);
        const maxRange = Math.min(99, 49 + nextBoards * 6);
        window.setTimeout(() => {
          setClearedVals([]);
          setCluster(makeCluster(count, maxRange));
        }, 180);
      }
    } else {
      setStreak(0);
      setWrongVal(val);
      sound.wrong();
      window.setTimeout(() => setWrongVal(null), 220);
    }
  };

  return (
    <div className="game-stage">
      <div className="game-banner">Tap every number in strictly ASCENDING order (smallest → largest)</div>

      <div className="sort-tray" aria-label="Sorted numbers so far">
        {sortedAll.map((_, idx) => {
          const val = clearedVals[idx];
          return (
            <span
              key={idx}
              className={`sort-tray-slot mono-num ${val !== undefined ? 'sort-tray-filled glyph-pop' : ''}`}
            >
              {val !== undefined ? val : '·'}
            </span>
          );
        })}
      </div>

      <div
        key={`sort-${boardsCleared}`}
        className="sort-cluster-grid card-deal-in"
      >
        {cluster.map((val) => {
          const done = clearedVals.includes(val);
          return (
            <button
              key={val}
              type="button"
              className={`choice-btn sort-tile mono-num ${done ? 'sort-tile-done' : ''} ${wrongVal === val ? 'tile-wrong' : ''}`}
              onClick={() => handleTap(val)}
              disabled={done}
            >
              {val}
            </button>
          );
        })}
      </div>
    </div>
  );
}

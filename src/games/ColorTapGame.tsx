import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

interface TapBoard {
  targetIdx: number;
  decoyIdx: number | null;
}

function nextBoard(totalCells: number, prevTarget: number, decoyChance: number): TapBoard {
  let targetIdx = Math.floor(Math.random() * totalCells);
  if (targetIdx === prevTarget) targetIdx = (targetIdx + 1 + Math.floor(Math.random() * (totalCells - 1))) % totalCells;
  let decoyIdx: number | null = null;
  if (Math.random() < decoyChance) {
    decoyIdx = Math.floor(Math.random() * totalCells);
    if (decoyIdx === targetIdx) decoyIdx = (decoyIdx + 1) % totalCells;
  }
  return { targetIdx, decoyIdx };
}

export function ColorTapGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalSec = 40;
  const cols = difficulty === 'intense' ? 4 : 3;
  const rows = 3;
  const totalCells = cols * rows;
  const decoyChance = difficulty === 'intense' ? 0.6 : difficulty === 'casual' ? 0.25 : 0.42;

  const finishedRef = useRef(false);
  const spawnTimeRef = useRef(performance.now());

  const [timeLeft, setTimeLeft] = useState(totalSec);
  const [board, setBoard] = useState<TapBoard>(() => nextBoard(totalCells, -1, decoyChance));
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [hits, setHits] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [totalRtMs, setTotalRtMs] = useState(0);
  const [wrongIdx, setWrongIdx] = useState<number | null>(null);

  const latestRef = useRef({ score, hits, attempts, bestStreak, totalRtMs });
  latestRef.current = { score, hits, attempts, bestStreak, totalRtMs };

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
            const avgMs = stats.hits > 0 ? Math.round(stats.totalRtMs / stats.hits) : 0;
            const normalized = clampScore(
              (stats.score / 3200) * 900 * difficultyMultiplier(difficulty) + accuracy * 1.15,
            );
            onComplete({
              rawScore: stats.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: stats.bestStreak,
              roundsCompleted: stats.hits,
              summaryStatLabel: 'Avg Hit',
              summaryStatValue: avgMs > 0 ? `${avgMs} ms` : `${stats.hits} hits`,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [difficulty, onComplete]);

  const handlePodTap = (idx: number) => {
    if (finishedRef.current) return;
    setAttempts((a) => a + 1);

    if (idx === board.targetIdx) {
      const rt = Math.max(120, Math.round(performance.now() - spawnTimeRef.current));
      const speedBonus = Math.max(0, Math.round((750 - rt) * 0.05));
      const nextStreak = streak + 1;
      setHits((h) => h + 1);
      setTotalRtMs((t) => t + rt);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setScore((s) => s + 42 + speedBonus + Math.min(nextStreak, 14) * 5);
      setWrongIdx(null);
      sound.correct(nextStreak);
      spawnTimeRef.current = performance.now();
      setBoard(nextBoard(totalCells, idx, decoyChance));
    } else {
      setStreak(0);
      setWrongIdx(idx);
      sound.wrong();
      window.setTimeout(() => setWrongIdx(null), 220);
    }
  };

  return (
    <div className="game-stage">
      <div className="game-banner">Strike the emerald lightning pod instantly — avoid red X decoys!</div>

      <div className="matrix-board-frame">
        <div
          className="matrix-grid"
          style={{
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            maxWidth: cols === 4 ? '348px' : '296px',
          }}
        >
          {Array.from({ length: totalCells }, (_, idx) => {
            const isTarget = idx === board.targetIdx;
            const isDecoy = idx === board.decoyIdx;
            const isWrong = idx === wrongIdx;
            return (
              <button
                key={idx}
                type="button"
                className={`matrix-tile tap-pod ${
                  isWrong
                    ? 'tile-wrong'
                    : isTarget
                      ? 'tap-pod-target'
                      : isDecoy
                        ? 'tap-pod-decoy'
                        : ''
                }`}
                onPointerDown={() => handlePodTap(idx)}
                aria-label={isTarget ? 'Active target pod' : isDecoy ? 'Hazard decoy pod' : `Empty pod ${idx + 1}`}
              >
                {isTarget && (
                  <svg viewBox="0 0 36 36" className="matrix-glyph-svg glyph-pop" aria-hidden="true">
                    <path d="M20 5L10 20H18L16 31L26 16H18L20 5Z" fill="#FFFFFF" />
                  </svg>
                )}
                {isDecoy && (
                  <svg viewBox="0 0 36 36" className="matrix-glyph-svg" aria-hidden="true">
                    <path d="M12 12L24 24M24 12L12 24" stroke="#DC2626" strokeWidth="3.5" strokeLinecap="round" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

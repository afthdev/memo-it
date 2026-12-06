import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

interface OddBoard {
  gridSize: number;
  oddIndex: number;
  baseSymbol: string;
  oddSymbol: string;
  baseHue: number;
  oddHue: number;
  oddRotation: number;
  modeLabel: string;
}

const SYMBOL_PAIRS: [string, string][] = [
  ['▲', '▼'],
  ['◆', '❖'],
  ['●', '◉'],
  ['■', '▣'],
  ['★', '✦'],
  ['⬢', '⬡'],
  ['⬟', '⬠'],
  ['◐', '◑'],
];

function generateBoard(round: number, difficulty: ActiveGameProps['difficulty']): OddBoard {
  const boost = difficulty === 'intense' ? 1 : difficulty === 'casual' ? -1 : 0;
  const effective = Math.max(0, round + boost);
  const gridSize = effective < 2 ? 3 : effective < 6 ? 4 : effective < 11 ? 5 : 6;
  const total = gridSize * gridSize;
  const oddIndex = Math.floor(Math.random() * total);
  const baseHue = Math.floor(Math.random() * 360);
  const modeRoll = Math.random();

  if (modeRoll < 0.42) {
    const pair = SYMBOL_PAIRS[Math.floor(Math.random() * SYMBOL_PAIRS.length)];
    return {
      gridSize,
      oddIndex,
      baseSymbol: pair[0],
      oddSymbol: pair[1],
      baseHue,
      oddHue: baseHue,
      oddRotation: 0,
      modeLabel: 'Spot the different symbol',
    };
  }

  if (modeRoll < 0.72) {
    const shift = Math.max(18, 56 - effective * 3);
    const pair = SYMBOL_PAIRS[Math.floor(Math.random() * SYMBOL_PAIRS.length)];
    return {
      gridSize,
      oddIndex,
      baseSymbol: pair[0],
      oddSymbol: pair[0],
      baseHue,
      oddHue: (baseHue + shift) % 360,
      oddRotation: 0,
      modeLabel: 'Spot the different color shade',
    };
  }

  return {
    gridSize,
    oddIndex,
    baseSymbol: '➤',
    oddSymbol: '➤',
    baseHue,
    oddHue: baseHue,
    oddRotation: 90,
    modeLabel: 'Spot the rotated arrow',
  };
}

export function OddSignalGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalSec = 45;
  const finishedRef = useRef(false);

  const [timeLeft, setTimeLeft] = useState(totalSec);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [found, setFound] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [wrongIdx, setWrongIdx] = useState<number | null>(null);
  const [board, setBoard] = useState<OddBoard>(() => generateBoard(0, difficulty));

  const latestRef = useRef({ score, found, attempts, bestStreak });
  latestRef.current = { score, found, attempts, bestStreak };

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
              stats.attempts > 0 ? Math.round((stats.found / stats.attempts) * 100) : 0;
            const normalized = clampScore(
              (stats.score / 2000) * 900 * difficultyMultiplier(difficulty) + accuracy * 1.1,
            );
            onComplete({
              rawScore: stats.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: stats.bestStreak,
              roundsCompleted: stats.found,
              summaryStatLabel: 'Outliers Found',
              summaryStatValue: `${stats.found}`,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [difficulty, onComplete]);

  const handleTileTap = (index: number) => {
    if (finishedRef.current) return;
    setAttempts((a) => a + 1);

    if (index === board.oddIndex) {
      const nextStreak = streak + 1;
      const nextFound = found + 1;
      setFound(nextFound);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setScore((s) => s + 65 + board.gridSize * 10 + Math.min(nextStreak, 10) * 8);
      setWrongIdx(null);
      sound.correct(nextStreak);
      setBoard(generateBoard(nextFound, difficulty));
    } else {
      setStreak(0);
      setWrongIdx(index);
      sound.wrong();
      window.setTimeout(() => setWrongIdx(null), 260);
    }
  };

  const totalCells = board.gridSize * board.gridSize;

  return (
    <div className="game-stage">
      <div className="game-banner">{board.modeLabel}</div>

      <div
        className="odd-grid"
        style={{
          gridTemplateColumns: `repeat(${board.gridSize}, minmax(0, 1fr))`,
          maxWidth: board.gridSize >= 6 ? '356px' : '326px',
        }}
      >
        {Array.from({ length: totalCells }, (_, idx) => {
          const isOdd = idx === board.oddIndex;
          const hue = isOdd ? board.oddHue : board.baseHue;
          const symbol = isOdd ? board.oddSymbol : board.baseSymbol;
          const rot = isOdd ? board.oddRotation : 0;

          return (
            <button
              key={`${found}-${idx}`}
              type="button"
              className={`odd-tile ${wrongIdx === idx ? 'tile-wrong' : ''}`}
              style={{
                backgroundColor: `hsl(${hue}, 66%, 50%, 0.16)`,
                borderColor: `hsl(${hue}, 68%, 55%, 0.45)`,
                color: `hsl(${hue}, 78%, 62%)`,
              }}
              onClick={() => handleTileTap(idx)}
              aria-label={`Signal tile ${idx + 1}`}
            >
              <span style={{ transform: `rotate(${rot}deg)`, display: 'inline-block' }}>
                {symbol}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

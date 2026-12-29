import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

type GlyphShape = 'circle' | 'triangle' | 'square' | 'diamond';
type GlyphColor = { id: string; name: string; hex: string };

const SHAPES: GlyphShape[] = ['circle', 'triangle', 'square', 'diamond'];
const GLYPH_COLORS: GlyphColor[] = [
  { id: 'emerald', name: 'Green', hex: '#15803D' },
  { id: 'crimson', name: 'Red', hex: '#DC2626' },
  { id: 'cobalt', name: 'Blue', hex: '#2563EB' },
  { id: 'amber', name: 'Gold', hex: '#D97706' },
];

interface SearchCell {
  shape: GlyphShape;
  color: GlyphColor;
  isTarget: boolean;
}

interface SearchBoard {
  gridSize: number;
  targetShape: GlyphShape;
  targetColor: GlyphColor;
  targetCount: number;
  cells: SearchCell[];
}

function generateSearchBoard(round: number, difficulty: ActiveGameProps['difficulty']): SearchBoard {
  const boost = difficulty === 'intense' ? 1 : difficulty === 'casual' ? -1 : 0;
  const gridSize = round + boost >= 3 ? 5 : 4;
  const total = gridSize * gridSize;
  const targetShape = SHAPES[Math.floor(Math.random() * SHAPES.length)];
  const targetColor = GLYPH_COLORS[Math.floor(Math.random() * GLYPH_COLORS.length)];
  const targetCount = gridSize === 5 ? 4 : 3;

  const altShapes = SHAPES.filter((s) => s !== targetShape);
  const altColors = GLYPH_COLORS.filter((c) => c.id !== targetColor.id);

  const cells: SearchCell[] = [];
  for (let i = 0; i < targetCount; i += 1) {
    cells.push({ shape: targetShape, color: targetColor, isTarget: true });
  }
  while (cells.length < total) {
    // Mix tricky single-feature conjunction distractors (same color OR same shape)
    const r = Math.random();
    if (r < 0.45) {
      cells.push({
        shape: altShapes[Math.floor(Math.random() * altShapes.length)],
        color: targetColor,
        isTarget: false,
      });
    } else if (r < 0.9) {
      cells.push({
        shape: targetShape,
        color: altColors[Math.floor(Math.random() * altColors.length)],
        isTarget: false,
      });
    } else {
      cells.push({
        shape: altShapes[Math.floor(Math.random() * altShapes.length)],
        color: altColors[Math.floor(Math.random() * altColors.length)],
        isTarget: false,
      });
    }
  }
  for (let i = cells.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  return { gridSize, targetShape, targetColor, targetCount, cells };
}

function SearchGlyphSvg({ shape, color, size = 28 }: { shape: GlyphShape; color: string; size?: number }) {
  return (
    <svg viewBox="0 0 36 36" width={size} height={size} aria-hidden="true">
      {shape === 'circle' && <circle cx="18" cy="18" r="11" fill={color} />}
      {shape === 'triangle' && <polygon points="18,6 30,29 6,29" fill={color} />}
      {shape === 'square' && <rect x="7" y="7" width="22" height="22" rx="4" fill={color} />}
      {shape === 'diamond' && <polygon points="18,5 31,18 18,31 5,18" fill={color} />}
    </svg>
  );
}

export function VisualSearchGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalSec = 45;
  const finishedRef = useRef(false);

  const [timeLeft, setTimeLeft] = useState(totalSec);
  const [board, setBoard] = useState<SearchBoard>(() => generateSearchBoard(0, difficulty));
  const [foundIndices, setFoundIndices] = useState<number[]>([]);
  const [wrongIdx, setWrongIdx] = useState<number | null>(null);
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
              (stats.score / 2100) * 900 * difficultyMultiplier(difficulty) + accuracy * 1.15,
            );
            onComplete({
              rawScore: stats.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: stats.bestStreak,
              roundsCompleted: stats.boardsCleared,
              summaryStatLabel: 'Boards Swept',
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

  const handleCellTap = (idx: number) => {
    if (finishedRef.current || foundIndices.includes(idx)) return;
    setAttempts((a) => a + 1);
    const cell = board.cells[idx];

    if (cell.isTarget) {
      const nextFound = [...foundIndices, idx];
      const nextStreak = streak + 1;
      setFoundIndices(nextFound);
      setHits((h) => h + 1);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setScore((s) => s + 50 + Math.min(nextStreak, 10) * 6);
      sound.correct(nextStreak);

      if (nextFound.length === board.targetCount) {
        const nextBoards = boardsCleared + 1;
        setBoardsCleared(nextBoards);
        setScore((s) => s + 75);
        window.setTimeout(() => {
          setFoundIndices([]);
          setWrongIdx(null);
          setBoard(generateSearchBoard(nextBoards, difficulty));
        }, 220);
      }
    } else {
      setStreak(0);
      setWrongIdx(idx);
      sound.wrong();
      window.setTimeout(() => setWrongIdx(null), 240);
    }
  };

  return (
    <div className="game-stage">
      <div className="search-target-pill">
        <span>FIND ALL {board.targetCount}:</span>
        <SearchGlyphSvg shape={board.targetShape} color={board.targetColor.hex} size={22} />
        <strong>
          {board.targetColor.name} {board.targetShape}s
        </strong>
        <span className="mono-num search-target-count">
          ({foundIndices.length}/{board.targetCount})
        </span>
      </div>

      <div
        key={`search-${boardsCleared}`}
        className="odd-grid card-deal-in"
        style={{
          gridTemplateColumns: `repeat(${board.gridSize}, minmax(0, 1fr))`,
          maxWidth: board.gridSize === 5 ? '348px' : '312px',
        }}
      >
        {board.cells.map((cell, idx) => {
          const isFound = foundIndices.includes(idx);
          return (
            <button
              key={idx}
              type="button"
              className={`search-cell ${isFound ? 'search-cell-found' : ''} ${wrongIdx === idx ? 'tile-wrong' : ''}`}
              onClick={() => handleCellTap(idx)}
              disabled={isFound}
              aria-label={`${cell.color.name} ${cell.shape}`}
            >
              <SearchGlyphSvg shape={cell.shape} color={cell.color.hex} size={board.gridSize === 5 ? 24 : 30} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

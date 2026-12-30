import { useEffect, useMemo, useRef, useState } from 'react';
import { Lightbulb, RotateCcw } from 'lucide-react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

type CellState = 0 | 1 | 2; // 0 unknown, 1 shaded, 2 crossed-out (safe white)

interface MosaicBoard {
  size: number;
  solution: number[][];
  clueMask: boolean[][];
}

const PATTERNS: number[][][] = [
  [
    [0, 0, 1, 0, 0],
    [0, 1, 1, 1, 0],
    [1, 1, 0, 1, 1],
    [0, 1, 1, 1, 0],
    [0, 0, 1, 0, 0],
  ],
  [
    [1, 0, 1, 0, 1],
    [1, 1, 1, 1, 1],
    [0, 1, 0, 1, 0],
    [0, 1, 1, 1, 0],
    [1, 1, 0, 1, 1],
  ],
  [
    [1, 1, 0, 1, 1],
    [1, 0, 1, 0, 1],
    [0, 1, 1, 1, 0],
    [1, 0, 1, 0, 1],
    [1, 1, 0, 1, 1],
  ],
];

function count3x3(grid: number[][], r: number, c: number): number {
  const n = grid.length;
  let sum = 0;
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < n && nc >= 0 && nc < n && grid[nr][nc] === 1) {
        sum += 1;
      }
    }
  }
  return sum;
}

function buildMosaic(idx: number, difficulty: ActiveGameProps['difficulty']): MosaicBoard {
  const sol = PATTERNS[idx % PATTERNS.length];
  const n = sol.length;
  const keepRatio = difficulty === 'casual' ? 0.85 : difficulty === 'intense' ? 0.68 : 0.76;
  const clueMask = sol.map((row, r) =>
    row.map((_, c) => ((r * 3 + c * 5 + idx) % 10) / 10 < keepRatio),
  );
  return { size: n, solution: sol, clueMask };
}

export function AlmanacMosaicGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalBoards = 3;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [boardNum, setBoardNum] = useState(1);
  const [board, setBoard] = useState<MosaicBoard>(() => buildMosaic(0, difficulty));
  const [cells, setCells] = useState<CellState[][]>(() =>
    Array.from({ length: 5 }, () => Array<CellState>(5).fill(0)),
  );
  const [score, setScore] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [solvedBanner, setSolvedBanner] = useState(false);

  const clues = useMemo(
    () =>
      board.solution.map((row, r) =>
        row.map((_, c) => (board.clueMask[r][c] ? count3x3(board.solution, r, c) : null)),
      ),
    [board],
  );

  const stats = useMemo(() => {
    const shadedBin = cells.map((row) => row.map((v) => (v === 1 ? 1 : 0)));
    let totalClues = 0;
    let satisfiedClues = 0;
    const clueState: ('ok' | 'over' | 'pending')[][] = clues.map((row, r) =>
      row.map((clue, c) => {
        if (clue === null) return 'pending';
        totalClues += 1;
        const cur = count3x3(shadedBin, r, c);
        if (cur === clue) {
          satisfiedClues += 1;
          return 'ok';
        }
        return cur > clue ? 'over' : 'pending';
      }),
    );
    return { totalClues, satisfiedClues, clueState };
  }, [cells, clues]);

  useEffect(() => {
    onHudChange({
      score,
      streak: boardNum - 1,
      progressLabel: `Mosaic ${boardNum}/${totalBoards} · ${stats.satisfiedClues}/${stats.totalClues}`,
      progressPercent:
        ((boardNum - 1 + stats.satisfiedClues / Math.max(1, stats.totalClues)) / totalBoards) *
        100,
    });
  }, [score, boardNum, totalBoards, stats.satisfiedClues, stats.totalClues, onHudChange]);

  const checkAdvance = (nextCells: CellState[][]) => {
    const shadedBin = nextCells.map((row) => row.map((v) => (v === 1 ? 1 : 0)));
    for (let r = 0; r < board.size; r += 1) {
      for (let c = 0; c < board.size; c += 1) {
        const clue = clues[r][c];
        if (clue !== null && count3x3(shadedBin, r, c) !== clue) return;
      }
    }

    setSolvedBanner(true);
    const nextScore = score + Math.max(180, 360 - hintsUsed * 35);
    setScore(nextScore);
    sound.correct(boardNum + 2);

    window.setTimeout(() => {
      if (boardNum >= totalBoards) {
        if (finishedRef.current) return;
        finishedRef.current = true;
        sound.complete();
        const accuracy = Math.max(60, 100 - hintsUsed * 8);
        const normalized = clampScore(
          (nextScore / (totalBoards * 360)) * 860 * difficultyMultiplier(difficulty) + accuracy * 1.4,
        );
        onComplete({
          rawScore: nextScore,
          normalizedScore: normalized,
          accuracy,
          durationSec: Math.max(10, Math.round((Date.now() - startTimeRef.current) / 1000)),
          bestStreak: totalBoards,
          roundsCompleted: totalBoards,
          summaryStatLabel: 'Mosaics Revealed',
          summaryStatValue: `${totalBoards}/${totalBoards}`,
        });
      } else {
        const nextB = buildMosaic(boardNum, difficulty);
        setBoardNum(boardNum + 1);
        setBoard(nextB);
        setCells(Array.from({ length: nextB.size }, () => Array<CellState>(nextB.size).fill(0)));
        setSolvedBanner(false);
      }
    }, 650);
  };

  const toggleCell = (r: number, c: number) => {
    if (finishedRef.current || solvedBanner) return;
    const next = cells.map((row) => [...row]);
    next[r][c] = ((next[r][c] + 1) % 3) as CellState;
    setCells(next);
    sound.tap();
    checkAdvance(next);
  };

  const handleHint = () => {
    if (finishedRef.current || solvedBanner) return;
    for (let r = 0; r < board.size; r += 1) {
      for (let c = 0; c < board.size; c += 1) {
        const want = board.solution[r][c] === 1 ? 1 : 2;
        if (cells[r][c] !== want) {
          const next = cells.map((row) => [...row]);
          next[r][c] = want as CellState;
          setHintsUsed((h) => h + 1);
          setCells(next);
          sound.pad(1);
          checkAdvance(next);
          return;
        }
      }
    }
  };

  return (
    <div className="game-stage">
      <div className="game-banner">
        {solvedBanner ? (
          <strong style={{ color: '#15803D' }}>Mosaic Revealed! Every 3×3 clue matches.</strong>
        ) : (
          <>Each number counts shaded tiles in its 3×3 area · Tap: Empty → Shaded → Safe (·)</>
        )}
      </div>

      <div className="almanac-board-card">
        <div
          className="almanac-grid"
          style={{ gridTemplateColumns: `repeat(${board.size}, minmax(0, 1fr))`, maxWidth: '295px' }}
        >
          {cells.map((row, r) =>
            row.map((st, c) => {
              const clue = clues[r][c];
              const cState = stats.clueState[r][c];
              return (
                <button
                  key={`${boardNum}-${r}-${c}`}
                  type="button"
                  className={`almanac-cell mosaic-cell ${st === 1 ? 'mosaic-shaded' : st === 2 ? 'mosaic-safe' : ''}`}
                  onClick={() => toggleCell(r, c)}
                  aria-label={`Row ${r + 1} Col ${c + 1}${clue !== null ? `, clue ${clue}` : ''}`}
                >
                  {clue !== null ? (
                    <strong
                      className={`mono-num mosaic-clue mosaic-clue-${cState}`}
                      style={st === 1 && cState === 'pending' ? { color: '#FFFFFF' } : undefined}
                    >
                      {clue}
                    </strong>
                  ) : st === 2 ? (
                    <span className="almanac-x-mark" aria-hidden="true">
                      ·
                    </span>
                  ) : null}
                </button>
              );
            }),
          )}
        </div>
      </div>

      <div className="almanac-toolbar">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => {
            sound.tap();
            setCells(Array.from({ length: board.size }, () => Array<CellState>(board.size).fill(0)));
          }}
        >
          <RotateCcw size={14} aria-hidden="true" /> Clear
        </button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={handleHint}>
          <Lightbulb size={14} aria-hidden="true" /> Hint ({hintsUsed})
        </button>
      </div>
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import { Lightbulb, RotateCcw } from 'lucide-react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

interface PlateCore {
  id: number;
  /** Doubled grid coordinates (cell (r,c) center is (2r, 2c)). */
  dr: number;
  dc: number;
  color: string;
  tint: string;
}

interface PlatesPuzzle {
  size: number;
  cores: PlateCore[];
  solution: number[][];
}

const PLATE_PALETTE = [
  { color: '#3F51B5', tint: 'rgba(63, 81, 181, 0.28)' },
  { color: '#D97706', tint: 'rgba(217, 119, 6, 0.28)' },
  { color: '#15803D', tint: 'rgba(21, 128, 61, 0.28)' },
  { color: '#DB2777', tint: 'rgba(219, 39, 119, 0.28)' },
  { color: '#0369A1', tint: 'rgba(3, 105, 161, 0.28)' },
  { color: '#7E22CE', tint: 'rgba(126, 34, 206, 0.28)' },
  { color: '#0F766E', tint: 'rgba(15, 118, 110, 0.28)' },
  { color: '#DC2626', tint: 'rgba(220, 38, 38, 0.26)' },
  { color: '#475569', tint: 'rgba(71, 85, 105, 0.28)' },
];

function makeCore(id: number, dr: number, dc: number): PlateCore {
  const pal = PLATE_PALETTE[id % PLATE_PALETTE.length];
  return { id, dr, dc, color: pal.color, tint: pal.tint };
}

const PUZZLES: PlatesPuzzle[] = [
  {
    size: 5,
    cores: [
      makeCore(0, 1, 1),
      makeCore(1, 0, 6),
      makeCore(2, 4, 4),
      makeCore(3, 3, 7),
      makeCore(4, 6, 1),
      makeCore(5, 7, 7),
      makeCore(6, 8, 4),
    ],
    solution: [
      [0, 0, 1, 1, 1],
      [0, 0, 2, 3, 3],
      [4, 4, 2, 3, 3],
      [4, 4, 2, 5, 5],
      [4, 4, 6, 5, 5],
    ],
  },
  {
    size: 5,
    cores: [
      makeCore(0, 1, 2),
      makeCore(1, 0, 6),
      makeCore(2, 4, 0),
      makeCore(3, 4, 4),
      makeCore(4, 2, 7),
      makeCore(5, 6, 8),
      makeCore(6, 7, 2),
      makeCore(7, 6, 6),
      makeCore(8, 8, 5),
    ],
    solution: [
      [0, 0, 1, 1, 1],
      [2, 0, 0, 4, 4],
      [2, 3, 3, 3, 5],
      [2, 6, 6, 7, 5],
      [6, 6, 8, 8, 5],
    ],
  },
  {
    size: 5,
    cores: [
      makeCore(0, 4, 4),
      makeCore(1, 1, 1),
      makeCore(2, 1, 7),
      makeCore(3, 7, 1),
      makeCore(4, 7, 7),
    ],
    solution: [
      [1, 1, 0, 2, 2],
      [1, 1, 0, 2, 2],
      [0, 0, 0, 0, 0],
      [3, 3, 0, 4, 4],
      [3, 3, 0, 4, 4],
    ],
  },
];

function initialAssignments(puzzle: PlatesPuzzle): (number | null)[][] {
  const n = puzzle.size;
  const grid = Array.from({ length: n }, () => Array<number | null>(n).fill(null));
  // Pre-seed every cell directly touched by a core dot
  for (const core of puzzle.cores) {
    const rMin = Math.floor(core.dr / 2);
    const rMax = Math.ceil(core.dr / 2);
    const cMin = Math.floor(core.dc / 2);
    const cMax = Math.ceil(core.dc / 2);
    for (let r = rMin; r <= rMax; r += 1) {
      for (let c = cMin; c <= cMax; c += 1) {
        if (r >= 0 && r < n && c >= 0 && c < n) {
          grid[r][c] = core.id;
        }
      }
    }
  }
  return grid;
}

function validatePlates(grid: (number | null)[][], puzzle: PlatesPuzzle) {
  const n = puzzle.size;
  let assigned = 0;
  const byCore = new Map<number, [number, number][]>();
  puzzle.cores.forEach((c) => byCore.set(c.id, []));

  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      const val = grid[r][c];
      if (val !== null) {
        assigned += 1;
        byCore.get(val)?.push([r, c]);
      }
    }
  }

  let allSymmetric = true;
  for (const core of puzzle.cores) {
    const cells = byCore.get(core.id) ?? [];
    if (cells.length === 0) {
      allSymmetric = false;
      continue;
    }
    const set = new Set(cells.map(([r, c]) => `${r}-${c}`));
    for (const [r, c] of cells) {
      const mr = core.dr - r;
      const mc = core.dc - c;
      if (!set.has(`${mr}-${mc}`)) allSymmetric = false;
    }
    // Check orthogonal connectivity
    const vis = new Set<string>();
    const q: [number, number][] = [cells[0]];
    vis.add(`${cells[0][0]}-${cells[0][1]}`);
    while (q.length > 0) {
      const [r, c] = q.shift()!;
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const k = `${r + dr}-${c + dc}`;
        if (set.has(k) && !vis.has(k)) {
          vis.add(k);
          q.push([r + dr, c + dc]);
        }
      }
    }
    if (vis.size !== cells.length) allSymmetric = false;
  }

  return { assigned, isSolved: assigned === n * n && allSymmetric };
}

export function AlmanacPlatesGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalBoards = difficulty === 'casual' ? 2 : 3;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [boardNum, setBoardNum] = useState(1);
  const puzzle = PUZZLES[(boardNum - 1) % PUZZLES.length];

  const [grid, setGrid] = useState<(number | null)[][]>(() => initialAssignments(puzzle));
  const [activeCore, setActiveCore] = useState<number>(0);
  const [score, setScore] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [solvedBanner, setSolvedBanner] = useState(false);

  const lockedCells = useMemo(() => {
    const locked = new Set<string>();
    const init = initialAssignments(puzzle);
    init.forEach((row, r) =>
      row.forEach((v, c) => {
        if (v !== null) locked.add(`${r}-${c}`);
      }),
    );
    return locked;
  }, [puzzle]);

  const stats = useMemo(() => validatePlates(grid, puzzle), [grid, puzzle]);

  useEffect(() => {
    onHudChange({
      score,
      streak: boardNum - 1,
      progressLabel: `Plates ${boardNum}/${totalBoards} · ${stats.assigned}/${puzzle.size * puzzle.size}`,
      progressPercent:
        ((boardNum - 1 + stats.assigned / (puzzle.size * puzzle.size)) / totalBoards) * 100,
    });
  }, [score, boardNum, totalBoards, stats.assigned, puzzle.size, onHudChange]);

  const checkSolved = (nextGrid: (number | null)[][]) => {
    const res = validatePlates(nextGrid, puzzle);
    if (!res.isSolved) return;

    setSolvedBanner(true);
    const nextScore = score + Math.max(200, 380 - hintsUsed * 40);
    setScore(nextScore);
    sound.correct(boardNum + 2);

    window.setTimeout(() => {
      if (boardNum >= totalBoards) {
        if (finishedRef.current) return;
        finishedRef.current = true;
        sound.complete();
        const accuracy = Math.max(60, 100 - hintsUsed * 10);
        const normalized = clampScore(
          (nextScore / (totalBoards * 380)) * 860 * difficultyMultiplier(difficulty) + accuracy * 1.4,
        );
        onComplete({
          rawScore: nextScore,
          normalizedScore: normalized,
          accuracy,
          durationSec: Math.max(10, Math.round((Date.now() - startTimeRef.current) / 1000)),
          bestStreak: totalBoards,
          roundsCompleted: totalBoards,
          summaryStatLabel: 'Galaxy Boards',
          summaryStatValue: `${totalBoards}/${totalBoards}`,
        });
      } else {
        const nextP = PUZZLES[boardNum % PUZZLES.length];
        setBoardNum(boardNum + 1);
        setGrid(initialAssignments(nextP));
        setActiveCore(0);
        setSolvedBanner(false);
      }
    }, 650);
  };

  const handleCellTap = (r: number, c: number) => {
    if (finishedRef.current || solvedBanner) return;
    if (lockedCells.has(`${r}-${c}`)) {
      const cid = grid[r][c];
      if (cid !== null) {
        sound.tap();
        setActiveCore(cid);
      }
      return;
    }

    const core = puzzle.cores[activeCore];
    const next = grid.map((row) => [...row]);
    if (next[r][c] === activeCore) {
      next[r][c] = null;
    } else {
      next[r][c] = activeCore;
      // Auto-paint its 180-degree symmetric twin if empty & unlocked for tactile Almanac flow!
      const mr = core.dr - r;
      const mc = core.dc - c;
      if (
        mr >= 0 &&
        mr < puzzle.size &&
        mc >= 0 &&
        mc < puzzle.size &&
        !lockedCells.has(`${mr}-${mc}`) &&
        next[mr][mc] === null
      ) {
        next[mr][mc] = activeCore;
      }
    }
    setGrid(next);
    sound.tap();
    checkSolved(next);
  };

  const handleHint = () => {
    if (finishedRef.current || solvedBanner) return;
    for (let r = 0; r < puzzle.size; r += 1) {
      for (let c = 0; c < puzzle.size; c += 1) {
        if (grid[r][c] !== puzzle.solution[r][c]) {
          const cid = puzzle.solution[r][c];
          const core = puzzle.cores[cid];
          const next = grid.map((row) => [...row]);
          next[r][c] = cid;
          const mr = core.dr - r;
          const mc = core.dc - c;
          if (mr >= 0 && mr < puzzle.size && mc >= 0 && mc < puzzle.size) {
            next[mr][mc] = cid;
          }
          setHintsUsed((h) => h + 1);
          setActiveCore(cid);
          setGrid(next);
          sound.pad(2);
          checkSolved(next);
          return;
        }
      }
    }
  };

  return (
    <div className="game-stage">
      <div className="game-banner">
        {solvedBanner ? (
          <strong style={{ color: '#15803D' }}>Every Plate is 180°-symmetric around its core!</strong>
        ) : (
          <>Pick a core color below, then tap cells to grow symmetric 180° plates around each dot</>
        )}
      </div>

      <div className="almanac-board-card">
        <div className="plates-board-wrap">
          <div
            className="almanac-grid"
            style={{ gridTemplateColumns: `repeat(${puzzle.size}, minmax(0, 1fr))` }}
          >
            {grid.map((row, r) =>
              row.map((owner, c) => {
                const core = owner !== null ? puzzle.cores[owner] : null;
                return (
                  <button
                    key={`${boardNum}-${r}-${c}`}
                    type="button"
                    className="almanac-cell"
                    style={{
                      backgroundColor: core ? core.tint : 'var(--bg-card)',
                      borderColor: core ? core.color : 'var(--border-subtle)',
                    }}
                    onClick={() => handleCellTap(r, c)}
                    aria-label={`Row ${r + 1} Col ${c + 1}`}
                  />
                );
              }),
            )}
          </div>

          {/* Overlay core dots at exact cell/edge/corner symmetry centers */}
          {puzzle.cores.map((core) => {
            const topPct = ((core.dr + 1) / (puzzle.size * 2)) * 100;
            const leftPct = ((core.dc + 1) / (puzzle.size * 2)) * 100;
            const isActive = activeCore === core.id;
            return (
              <button
                key={core.id}
                type="button"
                className={`plates-core-dot ${isActive ? 'plates-core-dot-active' : ''}`}
                style={{
                  top: `${topPct}%`,
                  left: `${leftPct}%`,
                  backgroundColor: core.color,
                }}
                onClick={() => {
                  sound.tap();
                  setActiveCore(core.id);
                }}
                aria-label={`Select plate core ${core.id + 1}`}
              />
            );
          })}
        </div>
      </div>

      <div className="almanac-toolbar">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => {
            sound.tap();
            setGrid(initialAssignments(puzzle));
          }}
        >
          <RotateCcw size={14} aria-hidden="true" /> Reset
        </button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={handleHint}>
          <Lightbulb size={14} aria-hidden="true" /> Hint ({hintsUsed})
        </button>
      </div>
    </div>
  );
}

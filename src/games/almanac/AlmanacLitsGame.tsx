import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Lightbulb, RotateCcw, X } from 'lucide-react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

interface LitsBoard {
  regions: number[][];
  solution: [number, number][];
}

const REGION_TINTS = [
  'rgba(63, 81, 181, 0.16)',
  'rgba(217, 119, 6, 0.16)',
  'rgba(21, 128, 61, 0.16)',
  'rgba(219, 39, 119, 0.16)',
];

const BOARDS: LitsBoard[] = [
  {
    regions: [
      [0, 0, 0, 1, 1, 1],
      [0, 0, 0, 1, 1, 1],
      [0, 0, 0, 1, 1, 1],
      [2, 2, 2, 1, 1, 3],
      [2, 2, 2, 3, 3, 3],
      [2, 2, 3, 3, 3, 3],
    ],
    solution: [
      // R0: L
      [0, 1], [1, 1], [2, 1], [2, 2],
      // R1: T
      [1, 3], [2, 3], [2, 4], [3, 3],
      // R2: S
      [3, 0], [3, 1], [4, 1], [4, 2],
      // R3: I
      [5, 2], [5, 3], [5, 4], [5, 5],
    ],
  },
  {
    regions: [
      [0, 0, 1, 1, 1, 1],
      [0, 0, 1, 1, 1, 1],
      [0, 0, 2, 3, 3, 3],
      [0, 0, 2, 3, 3, 3],
      [2, 2, 2, 2, 3, 3],
      [2, 2, 2, 2, 3, 3],
    ],
    solution: [
      // R0: I
      [0, 1], [1, 1], [2, 1], [3, 1],
      // R1: L
      [0, 4], [1, 2], [1, 3], [1, 4],
      // R2: T
      [3, 2], [4, 2], [5, 2], [4, 3],
      // R3: S
      [2, 4], [3, 4], [3, 5], [4, 5],
    ],
  },
];

type TetrominoKind = 'L' | 'I' | 'T' | 'S' | 'O' | null;

function classifyTetromino(coords: [number, number][]): TetrominoKind {
  if (coords.length !== 4) return null;
  // Check orthogonal connectivity
  const keySet = new Set(coords.map(([r, c]) => `${r}-${c}`));
  const visited = new Set<string>();
  const queue: [number, number][] = [coords[0]];
  visited.add(`${coords[0][0]}-${coords[0][1]}`);
  while (queue.length > 0) {
    const [r, c] = queue.shift()!;
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const k = `${r + dr}-${c + dc}`;
      if (keySet.has(k) && !visited.has(k)) {
        visited.add(k);
        queue.push([r + dr, c + dc]);
      }
    }
  }
  if (visited.size !== 4) return null;

  const minR = Math.min(...coords.map(([r]) => r));
  const maxR = Math.max(...coords.map(([r]) => r));
  const minC = Math.min(...coords.map(([, c]) => c));
  const maxC = Math.max(...coords.map(([, c]) => c));
  const h = maxR - minR + 1;
  const w = maxC - minC + 1;

  if (h === 2 && w === 2) return 'O';
  if (h === 4 || w === 4) return 'I';

  // Degree signature distinguishes L (1,1,2,2), T (1,1,1,3), S (1,1,2,2 with bending)
  const degrees = coords.map(([r, c]) =>
    [[-1, 0], [1, 0], [0, -1], [0, 1]].filter(([dr, dc]) => keySet.has(`${r + dr}-${c + dc}`)).length,
  );
  if (degrees.includes(3)) return 'T';

  // Both L and S have degrees [1,1,2,2] inside a 2x3 or 3x2 box.
  // In an L, one row or column has 3 cells; in an S, every row & column has at most 2 cells.
  const rowCounts = new Map<number, number>();
  const colCounts = new Map<number, number>();
  for (const [r, c] of coords) {
    rowCounts.set(r, (rowCounts.get(r) ?? 0) + 1);
    colCounts.set(c, (colCounts.get(c) ?? 0) + 1);
  }
  const hasLineOf3 =
    Array.from(rowCounts.values()).includes(3) || Array.from(colCounts.values()).includes(3);
  return hasLineOf3 ? 'L' : 'S';
}

function evaluateLits(shaded: boolean[][], regions: number[][]) {
  const byRegion = new Map<number, [number, number][]>();
  const allShaded: [number, number][] = [];

  for (let r = 0; r < 6; r += 1) {
    for (let c = 0; c < 6; c += 1) {
      const reg = regions[r][c];
      if (!byRegion.has(reg)) byRegion.set(reg, []);
      if (shaded[r][c]) {
        byRegion.get(reg)!.push([r, c]);
        allShaded.push([r, c]);
      }
    }
  }

  const shapes = new Map<number, TetrominoKind>();
  let regionsValid = true;
  for (const [reg, list] of byRegion.entries()) {
    const kind = classifyTetromino(list);
    shapes.set(reg, kind);
    if (!kind || kind === 'O') regionsValid = false;
  }

  // No 2x2 shaded block
  let no2x2 = true;
  for (let r = 0; r < 5; r += 1) {
    for (let c = 0; c < 5; c += 1) {
      if (shaded[r][c] && shaded[r + 1][c] && shaded[r][c + 1] && shaded[r + 1][c + 1]) {
        no2x2 = false;
      }
    }
  }

  // All shaded cells form one connected component
  let connected = allShaded.length > 0;
  if (allShaded.length > 0) {
    const vis = new Set<string>();
    const q: [number, number][] = [allShaded[0]];
    vis.add(`${allShaded[0][0]}-${allShaded[0][1]}`);
    while (q.length > 0) {
      const [r, c] = q.shift()!;
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < 6 && nc >= 0 && nc < 6 && shaded[nr][nc]) {
          const k = `${nr}-${nc}`;
          if (!vis.has(k)) {
            vis.add(k);
            q.push([nr, nc]);
          }
        }
      }
    }
    connected = vis.size === allShaded.length;
  }

  // Touching tetrominoes across different regions cannot have the same letter
  let noSameTouch = true;
  for (const [r, c] of allShaded) {
    const regA = regions[r][c];
    const kindA = shapes.get(regA);
    if (!kindA || kindA === 'O') continue;
    for (const [dr, dc] of [[0, 1], [1, 0]]) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 6 && nc < 6 && shaded[nr][nc]) {
        const regB = regions[nr][nc];
        if (regA !== regB && shapes.get(regB) === kindA) {
          noSameTouch = false;
        }
      }
    }
  }

  const isSolved = regionsValid && no2x2 && connected && noSameTouch;
  return { regionsValid, no2x2, connected, noSameTouch, shapes, shadedCount: allShaded.length, isSolved };
}

export function AlmanacLitsGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalBoards = 2;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [boardNum, setBoardNum] = useState(1);
  const [shaded, setShaded] = useState<boolean[][]>(() =>
    Array.from({ length: 6 }, () => Array<boolean>(6).fill(false)),
  );
  const [score, setScore] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [solvedBanner, setSolvedBanner] = useState(false);

  const board = BOARDS[(boardNum - 1) % BOARDS.length];
  const status = useMemo(() => evaluateLits(shaded, board.regions), [shaded, board.regions]);

  useEffect(() => {
    onHudChange({
      score,
      streak: boardNum - 1,
      progressLabel: `LITS ${boardNum}/${totalBoards} · ${status.shadedCount}/16`,
      progressPercent: ((boardNum - 1 + Math.min(1, status.shadedCount / 16)) / totalBoards) * 100,
    });
  }, [score, boardNum, totalBoards, status.shadedCount, onHudChange]);

  const checkSolved = (nextGrid: boolean[][]) => {
    const res = evaluateLits(nextGrid, board.regions);
    if (!res.isSolved) return;

    setSolvedBanner(true);
    const nextScore = score + Math.max(220, 480 - hintsUsed * 50);
    setScore(nextScore);
    sound.correct(boardNum + 2);

    window.setTimeout(() => {
      if (boardNum >= totalBoards) {
        if (finishedRef.current) return;
        finishedRef.current = true;
        sound.complete();
        const accuracy = Math.max(60, 100 - hintsUsed * 10);
        const normalized = clampScore(
          (nextScore / (totalBoards * 480)) * 860 * difficultyMultiplier(difficulty) + accuracy * 1.4,
        );
        onComplete({
          rawScore: nextScore,
          normalizedScore: normalized,
          accuracy,
          durationSec: Math.max(10, Math.round((Date.now() - startTimeRef.current) / 1000)),
          bestStreak: totalBoards,
          roundsCompleted: totalBoards,
          summaryStatLabel: 'LITS Boards',
          summaryStatValue: `${totalBoards}/${totalBoards}`,
        });
      } else {
        setBoardNum(boardNum + 1);
        setShaded(Array.from({ length: 6 }, () => Array<boolean>(6).fill(false)));
        setSolvedBanner(false);
      }
    }, 650);
  };

  const toggleCell = (r: number, c: number) => {
    if (finishedRef.current || solvedBanner) return;
    const next = shaded.map((row) => [...row]);
    next[r][c] = !next[r][c];
    setShaded(next);
    sound.tap();
    checkSolved(next);
  };

  const handleHint = () => {
    if (finishedRef.current || solvedBanner) return;
    // Complete one unsolved region from the verified solution
    const regionsList = [0, 1, 2, 3];
    const targetReg = regionsList.find((reg) => {
      const solCells = board.solution.filter(([r, c]) => board.regions[r][c] === reg);
      return solCells.some(([r, c]) => !shaded[r][c]);
    });
    if (targetReg === undefined) return;
    const next = shaded.map((row) => [...row]);
    for (let r = 0; r < 6; r += 1) {
      for (let c = 0; c < 6; c += 1) {
        if (board.regions[r][c] === targetReg) next[r][c] = false;
      }
    }
    board.solution
      .filter(([r, c]) => board.regions[r][c] === targetReg)
      .forEach(([r, c]) => {
        next[r][c] = true;
      });
    setHintsUsed((h) => h + 1);
    setShaded(next);
    sound.pad(2);
    checkSolved(next);
  };

  return (
    <div className="game-stage">
      <div className="almanac-rule-pills">
        <span className={`rule-pill ${status.regionsValid ? 'rule-pill-ok' : ''}`}>
          {status.regionsValid ? <Check size={12} /> : <X size={12} />} L/I/T/S per region
        </span>
        <span className={`rule-pill ${status.connected ? 'rule-pill-ok' : ''}`}>
          {status.connected ? <Check size={12} /> : <X size={12} />} Connected
        </span>
        <span className={`rule-pill ${status.no2x2 ? 'rule-pill-ok' : ''}`}>
          {status.no2x2 ? <Check size={12} /> : <X size={12} />} No 2×2
        </span>
        <span className={`rule-pill ${status.noSameTouch ? 'rule-pill-ok' : ''}`}>
          {status.noSameTouch ? <Check size={12} /> : <X size={12} />} No same touch
        </span>
      </div>

      <div className="almanac-board-card">
        <div
          className="almanac-grid"
          style={{ gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', maxWidth: '316px' }}
        >
          {shaded.map((row, r) =>
            row.map((lit, c) => {
              const reg = board.regions[r][c];
              const topEdge = r === 0 || board.regions[r - 1][c] !== reg;
              const leftEdge = c === 0 || board.regions[r][c - 1] !== reg;
              const rightEdge = c === 5 || board.regions[r][c + 1] !== reg;
              const bottomEdge = r === 5 || board.regions[r + 1][c] !== reg;
              const kind = status.shapes.get(reg);

              return (
                <button
                  key={`${boardNum}-${r}-${c}`}
                  type="button"
                  className={`almanac-cell ${lit ? 'lits-cell-shaded' : ''}`}
                  style={{
                    backgroundColor: lit ? '#0369A1' : REGION_TINTS[reg % REGION_TINTS.length],
                    borderTopWidth: topEdge ? '2.5px' : '1px',
                    borderLeftWidth: leftEdge ? '2.5px' : '1px',
                    borderRightWidth: rightEdge ? '2.5px' : '1px',
                    borderBottomWidth: bottomEdge ? '2.5px' : '1px',
                    borderTopColor: topEdge ? 'var(--text-primary)' : 'var(--border-subtle)',
                    borderLeftColor: leftEdge ? 'var(--text-primary)' : 'var(--border-subtle)',
                    borderRightColor: rightEdge ? 'var(--text-primary)' : 'var(--border-subtle)',
                    borderBottomColor: bottomEdge ? 'var(--text-primary)' : 'var(--border-subtle)',
                  }}
                  onClick={() => toggleCell(r, c)}
                  aria-pressed={lit}
                  aria-label={`Row ${r + 1} Col ${c + 1} region ${reg + 1}`}
                >
                  {lit && kind && kind !== 'O' && (
                    <span className="lits-letter" aria-hidden="true">
                      {kind}
                    </span>
                  )}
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
            setShaded(Array.from({ length: 6 }, () => Array<boolean>(6).fill(false)));
          }}
        >
          <RotateCcw size={14} aria-hidden="true" /> Clear
        </button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={handleHint}>
          <Lightbulb size={14} aria-hidden="true" /> Hint Region ({hintsUsed})
        </button>
      </div>
    </div>
  );
}

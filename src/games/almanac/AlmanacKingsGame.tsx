import { useEffect, useMemo, useRef, useState } from 'react';
import { Lightbulb, RotateCcw } from 'lucide-react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

interface KingsTemplate {
  size: number;
  regions: number[][];
  solution: [number, number][];
}

const REGION_PALETTE = [
  'rgba(63, 81, 181, 0.22)',
  'rgba(217, 119, 6, 0.22)',
  'rgba(21, 128, 61, 0.22)',
  'rgba(219, 39, 119, 0.22)',
  'rgba(3, 105, 161, 0.22)',
  'rgba(126, 34, 206, 0.22)',
  'rgba(15, 118, 110, 0.24)',
];

const TEMPLATES: KingsTemplate[] = [
  {
    size: 5,
    regions: [
      [0, 0, 1, 1, 1],
      [0, 0, 1, 1, 4],
      [2, 2, 2, 3, 4],
      [2, 3, 3, 3, 4],
      [2, 3, 4, 4, 4],
    ],
    solution: [
      [0, 1],
      [1, 3],
      [2, 0],
      [3, 2],
      [4, 4],
    ],
  },
  {
    size: 6,
    regions: [
      [0, 0, 0, 1, 1, 2],
      [0, 3, 1, 1, 1, 2],
      [3, 3, 3, 1, 2, 2],
      [3, 4, 4, 4, 2, 5],
      [3, 4, 4, 5, 5, 5],
      [4, 4, 5, 5, 5, 5],
    ],
    solution: [
      [0, 1],
      [1, 3],
      [2, 5],
      [3, 0],
      [4, 2],
      [5, 4],
    ],
  },
  {
    size: 6,
    regions: [
      [1, 0, 0, 0, 2, 2],
      [1, 1, 0, 2, 2, 2],
      [1, 3, 0, 2, 2, 4],
      [3, 3, 3, 5, 4, 4],
      [3, 5, 5, 5, 4, 4],
      [5, 5, 5, 5, 5, 4],
    ],
    solution: [
      [0, 2],
      [1, 0],
      [2, 4],
      [3, 1],
      [4, 5],
      [5, 3],
    ],
  },
];

function transformBoard(tpl: KingsTemplate, rot: number, flip: boolean): KingsTemplate {
  const n = tpl.size;
  const mapCoord = (r: number, c: number): [number, number] => {
    let nr = r;
    let nc = flip ? n - 1 - c : c;
    for (let k = 0; k < rot; k += 1) {
      const tr = nc;
      const tc = n - 1 - nr;
      nr = tr;
      nc = tc;
    }
    return [nr, nc];
  };

  const regions = Array.from({ length: n }, () => Array<number>(n).fill(0));
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      const [nr, nc] = mapCoord(r, c);
      regions[nr][nc] = tpl.regions[r][c];
    }
  }
  const solution = tpl.solution.map(([r, c]) => mapCoord(r, c));
  return { size: n, regions, solution };
}

type CellMark = 0 | 1 | 2; // 0 empty, 1 X mark, 2 King

function buildBoard(roundIdx: number): KingsTemplate {
  const tpl = TEMPLATES[roundIdx % TEMPLATES.length];
  const rot = Math.floor(Math.random() * 4);
  const flip = Math.random() < 0.5;
  return transformBoard(tpl, rot, flip);
}

export function AlmanacKingsGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalBoards = difficulty === 'casual' ? 2 : 3;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [boardNum, setBoardNum] = useState(1);
  const [puzzle, setPuzzle] = useState<KingsTemplate>(() => buildBoard(0));
  const [cells, setCells] = useState<CellMark[]>(() => Array(25).fill(0));
  const [score, setScore] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [solvedBanner, setSolvedBanner] = useState(false);

  useEffect(() => {
    setCells(Array(puzzle.size * puzzle.size).fill(0));
    setSolvedBanner(false);
  }, [puzzle]);

  const analysis = useMemo(() => {
    const n = puzzle.size;
    const kings: [number, number][] = [];
    cells.forEach((val, idx) => {
      if (val === 2) kings.push([Math.floor(idx / n), idx % n]);
    });

    const conflicts = new Set<number>();
    const rowCounts = new Map<number, number[]>();
    const colCounts = new Map<number, number[]>();
    const regCounts = new Map<number, number[]>();

    for (const [r, c] of kings) {
      const idx = r * n + c;
      const reg = puzzle.regions[r][c];
      rowCounts.set(r, [...(rowCounts.get(r) ?? []), idx]);
      colCounts.set(c, [...(colCounts.get(c) ?? []), idx]);
      regCounts.set(reg, [...(regCounts.get(reg) ?? []), idx]);
    }

    for (const map of [rowCounts, colCounts, regCounts]) {
      for (const list of map.values()) {
        if (list.length > 1) list.forEach((i) => conflicts.add(i));
      }
    }

    for (let i = 0; i < kings.length; i += 1) {
      for (let j = i + 1; j < kings.length; j += 1) {
        const [r1, c1] = kings[i];
        const [r2, c2] = kings[j];
        if (Math.abs(r1 - r2) <= 1 && Math.abs(c1 - c2) <= 1) {
          conflicts.add(r1 * n + c1);
          conflicts.add(r2 * n + c2);
        }
      }
    }

    const isSolved = kings.length === n && conflicts.size === 0;
    return { kingsCount: kings.length, conflicts, isSolved };
  }, [cells, puzzle]);

  useEffect(() => {
    onHudChange({
      score,
      streak: boardNum - 1,
      progressLabel: `Board ${boardNum}/${totalBoards} · ${analysis.kingsCount}/${puzzle.size} ♛`,
      progressPercent:
        ((boardNum - 1 + Math.min(1, analysis.kingsCount / puzzle.size)) / totalBoards) * 100,
    });
  }, [score, boardNum, totalBoards, analysis.kingsCount, puzzle.size, onHudChange]);

  const checkAdvance = (nextCells: CellMark[]) => {
    const n = puzzle.size;
    const kings: [number, number][] = [];
    nextCells.forEach((v, idx) => {
      if (v === 2) kings.push([Math.floor(idx / n), idx % n]);
    });
    if (kings.length !== n) return;

    const rows = new Set(kings.map(([r]) => r));
    const cols = new Set(kings.map(([, c]) => c));
    const regs = new Set(kings.map(([r, c]) => puzzle.regions[r][c]));
    if (rows.size !== n || cols.size !== n || regs.size !== n) return;

    for (let i = 0; i < kings.length; i += 1) {
      for (let j = i + 1; j < kings.length; j += 1) {
        if (
          Math.abs(kings[i][0] - kings[j][0]) <= 1 &&
          Math.abs(kings[i][1] - kings[j][1]) <= 1
        ) {
          return;
        }
      }
    }

    // Valid Star Battle solve!
    setSolvedBanner(true);
    const boardPts = Math.max(180, 360 - hintsUsed * 45 - mistakes * 12);
    const nextScore = score + boardPts;
    setScore(nextScore);
    sound.correct(boardNum + 2);

    window.setTimeout(() => {
      if (boardNum >= totalBoards) {
        if (finishedRef.current) return;
        finishedRef.current = true;
        sound.complete();
        const accuracy = Math.max(55, Math.min(100, 100 - mistakes * 4 - hintsUsed * 10));
        const normalized = clampScore(
          (nextScore / (totalBoards * 360)) * 860 * difficultyMultiplier(difficulty) +
            accuracy * 1.4,
        );
        onComplete({
          rawScore: nextScore,
          normalizedScore: normalized,
          accuracy,
          durationSec: Math.max(10, Math.round((Date.now() - startTimeRef.current) / 1000)),
          bestStreak: totalBoards,
          roundsCompleted: totalBoards,
          summaryStatLabel: 'Boards Cleared',
          summaryStatValue: `${totalBoards}/${totalBoards}`,
        });
      } else {
        const nextIdx = boardNum;
        setBoardNum(boardNum + 1);
        setPuzzle(buildBoard(nextIdx));
      }
    }, 650);
  };

  const handleCellTap = (idx: number) => {
    if (finishedRef.current || solvedBanner) return;
    const next = [...cells];
    next[idx] = ((next[idx] + 1) % 3) as CellMark;
    setCells(next);

    if (next[idx] === 2) {
      const n = puzzle.size;
      const r = Math.floor(idx / n);
      const c = idx % n;
      const reg = puzzle.regions[r][c];
      let hasClash = false;
      next.forEach((v, i) => {
        if (v !== 2 || i === idx) return;
        const r2 = Math.floor(i / n);
        const c2 = i % n;
        if (
          r2 === r ||
          c2 === c ||
          puzzle.regions[r2][c2] === reg ||
          (Math.abs(r - r2) <= 1 && Math.abs(c - c2) <= 1)
        ) {
          hasClash = true;
        }
      });
      if (hasClash) {
        setMistakes((m) => m + 1);
        sound.wrong();
      } else {
        sound.tap();
      }
    } else {
      sound.tap();
    }

    checkAdvance(next);
  };

  const handleHint = () => {
    if (finishedRef.current || solvedBanner) return;
    const n = puzzle.size;
    const missing = puzzle.solution.find(([r, c]) => cells[r * n + c] !== 2);
    if (!missing) return;
    const next = [...cells];
    const [hr, hc] = missing;
    // Clear any wrong king in same row/col/region
    const targetReg = puzzle.regions[hr][hc];
    next.forEach((v, idx) => {
      if (v === 2) {
        const r = Math.floor(idx / n);
        const c = idx % n;
        if (r === hr || c === hc || puzzle.regions[r][c] === targetReg) {
          next[idx] = 0;
        }
      }
    });
    next[hr * n + hc] = 2;
    setHintsUsed((h) => h + 1);
    setCells(next);
    sound.pad(1);
    checkAdvance(next);
  };

  const n = puzzle.size;

  return (
    <div className="game-stage">
      <div className="game-banner">
        {solvedBanner ? (
          <strong style={{ color: '#15803D' }}>Board Solved! All Kings reign safely.</strong>
        ) : (
          <>
            Tap: Empty → × → ♛ · 1 King per row, col &amp; color · never touching
          </>
        )}
      </div>

      <div className="almanac-board-card">
        <div
          className="almanac-grid"
          style={{
            gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`,
            maxWidth: n >= 6 ? '316px' : '290px',
          }}
        >
          {cells.map((mark, idx) => {
            const r = Math.floor(idx / n);
            const c = idx % n;
            const reg = puzzle.regions[r][c];
            const topEdge = r === 0 || puzzle.regions[r - 1][c] !== reg;
            const leftEdge = c === 0 || puzzle.regions[r][c - 1] !== reg;
            const rightEdge = c === n - 1 || puzzle.regions[r][c + 1] !== reg;
            const bottomEdge = r === n - 1 || puzzle.regions[r + 1][c] !== reg;
            const clash = analysis.conflicts.has(idx);

            return (
              <button
                key={`${boardNum}-${idx}`}
                type="button"
                className={`almanac-cell ${clash ? 'almanac-cell-clash' : ''}`}
                style={{
                  backgroundColor: REGION_PALETTE[reg % REGION_PALETTE.length],
                  borderTopWidth: topEdge ? '2.5px' : '1px',
                  borderLeftWidth: leftEdge ? '2.5px' : '1px',
                  borderRightWidth: rightEdge ? '2.5px' : '1px',
                  borderBottomWidth: bottomEdge ? '2.5px' : '1px',
                  borderTopColor: topEdge ? 'var(--text-primary)' : 'var(--border-subtle)',
                  borderLeftColor: leftEdge ? 'var(--text-primary)' : 'var(--border-subtle)',
                  borderRightColor: rightEdge ? 'var(--text-primary)' : 'var(--border-subtle)',
                  borderBottomColor: bottomEdge ? 'var(--text-primary)' : 'var(--border-subtle)',
                }}
                onClick={() => handleCellTap(idx)}
                aria-label={`Row ${r + 1} Col ${c + 1}, ${mark === 2 ? 'King' : mark === 1 ? 'marked empty' : 'blank'}`}
              >
                {mark === 2 ? (
                  <span className="almanac-king-glyph" aria-hidden="true">
                    ♛
                  </span>
                ) : mark === 1 ? (
                  <span className="almanac-x-mark" aria-hidden="true">
                    ×
                  </span>
                ) : null}
              </button>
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
            setCells(Array(n * n).fill(0));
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

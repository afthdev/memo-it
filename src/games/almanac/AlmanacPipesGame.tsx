import { useEffect, useMemo, useRef, useState } from 'react';
import { Lightbulb, RotateCcw } from 'lucide-react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

const PIPE_COLORS = ['#3F51B5', '#DB2777', '#15803D', '#D97706', '#0369A1'];
const PIPE_LABELS = ['A', 'B', 'C', 'D', 'E'];

interface PipeLevel {
  size: number;
  solutionPaths: [number, number][][];
}

const LEVELS: PipeLevel[] = [
  {
    size: 5,
    solutionPaths: [
      [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [1, 4]],
      [[1, 0], [2, 0], [3, 0], [4, 0], [4, 1], [4, 2]],
      [[1, 1], [1, 2], [1, 3], [2, 3], [2, 2], [2, 1], [3, 1]],
      [[2, 4], [3, 4], [4, 4], [4, 3], [3, 3], [3, 2]],
    ],
  },
  {
    size: 5,
    solutionPaths: [
      [[0, 0], [1, 0], [2, 0], [2, 1], [1, 1]],
      [[0, 1], [0, 2], [0, 3], [1, 3], [1, 2]],
      [[0, 4], [1, 4], [2, 4], [3, 4], [4, 4]],
      [[3, 0], [4, 0], [4, 1], [3, 1], [3, 2], [2, 2]],
      [[2, 3], [3, 3], [4, 3], [4, 2]],
    ],
  },
  {
    size: 6,
    solutionPaths: [
      [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [1, 5]],
      [[1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [5, 1], [5, 2]],
      [[1, 1], [1, 2], [1, 3], [1, 4], [2, 4], [2, 3], [2, 2], [2, 1]],
      [[3, 1], [4, 1], [4, 2], [3, 2], [3, 3], [4, 3], [5, 3]],
      [[2, 5], [3, 5], [4, 5], [5, 5], [5, 4], [4, 4], [3, 4]],
    ],
  },
];

function keyOf(r: number, c: number): string {
  return `${r}-${c}`;
}

function isOrthogonal(a: [number, number], b: [number, number]): boolean {
  return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1;
}

export function AlmanacPipesGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalBoards = difficulty === 'casual' ? 2 : 3;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [boardNum, setBoardNum] = useState(1);
  const [paths, setPaths] = useState<Record<number, [number, number][]>>({});
  const [activeColor, setActiveColor] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const [score, setScore] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [solvedBanner, setSolvedBanner] = useState(false);

  const level = LEVELS[(boardNum - 1) % LEVELS.length];
  const totalCells = level.size * level.size;

  const endpoints = useMemo(() => {
    const map = new Map<string, number>();
    level.solutionPaths.forEach((p, colorIdx) => {
      const start = p[0];
      const end = p[p.length - 1];
      map.set(keyOf(start[0], start[1]), colorIdx);
      map.set(keyOf(end[0], end[1]), colorIdx);
    });
    return map;
  }, [level]);

  const cellOwner = useMemo(() => {
    const map = new Map<string, { colorIdx: number; indexInPath: number }>();
    Object.entries(paths).forEach(([k, pts]) => {
      const colorIdx = Number(k);
      pts.forEach(([r, c], idx) => {
        map.set(keyOf(r, c), { colorIdx, indexInPath: idx });
      });
    });
    return map;
  }, [paths]);

  const isColorComplete = (colorIdx: number, pathMap: Record<number, [number, number][]>) => {
    const pts = pathMap[colorIdx];
    if (!pts || pts.length < 2) return false;
    const sol = level.solutionPaths[colorIdx];
    const startKey = keyOf(sol[0][0], sol[0][1]);
    const endKey = keyOf(sol[sol.length - 1][0], sol[sol.length - 1][1]);
    const pFirst = keyOf(pts[0][0], pts[0][1]);
    const pLast = keyOf(pts[pts.length - 1][0], pts[pts.length - 1][1]);
    return (
      (pFirst === startKey && pLast === endKey) || (pFirst === endKey && pLast === startKey)
    );
  };

  const completedPairs = level.solutionPaths.filter((_, idx) => isColorComplete(idx, paths)).length;

  useEffect(() => {
    onHudChange({
      score,
      streak: boardNum - 1,
      progressLabel: `Pipes ${boardNum}/${totalBoards} · ${completedPairs}/${level.solutionPaths.length}`,
      progressPercent:
        ((boardNum - 1 + cellOwner.size / totalCells) / totalBoards) * 100,
    });
  }, [
    score,
    boardNum,
    totalBoards,
    completedPairs,
    level.solutionPaths.length,
    cellOwner.size,
    totalCells,
    onHudChange,
  ]);

  const checkSolved = (nextPaths: Record<number, [number, number][]>) => {
    const allPaired = level.solutionPaths.every((_, idx) => isColorComplete(idx, nextPaths));
    let count = 0;
    Object.values(nextPaths).forEach((pts) => {
      count += pts.length;
    });
    if (!allPaired || count !== totalCells) return;

    setSolvedBanner(true);
    setDragging(false);
    setActiveColor(null);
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
          summaryStatLabel: 'Pipe Grids',
          summaryStatValue: `${totalBoards}/${totalBoards}`,
        });
      } else {
        setBoardNum(boardNum + 1);
        setPaths({});
        setActiveColor(null);
        setSolvedBanner(false);
      }
    }, 650);
  };

  const stepToCell = (r: number, c: number, startNew: boolean) => {
    if (finishedRef.current || solvedBanner) return;
    const k = keyOf(r, c);
    const ep = endpoints.get(k);

    if (startNew) {
      if (ep !== undefined) {
        sound.tap();
        const next = { ...paths, [ep]: [[r, c]] as [number, number][] };
        setPaths(next);
        setActiveColor(ep);
        setDragging(true);
        return;
      }
      const existing = cellOwner.get(k);
      if (existing) {
        sound.tap();
        const sliced = (paths[existing.colorIdx] ?? []).slice(0, existing.indexInPath + 1);
        setPaths({ ...paths, [existing.colorIdx]: sliced });
        setActiveColor(existing.colorIdx);
        setDragging(true);
        return;
      }
    }

    if (activeColor === null) return;
    const curPath = paths[activeColor] ?? [];
    if (curPath.length === 0) return;

    // Prevent entering another color's endpoint
    if (ep !== undefined && ep !== activeColor) return;

    // Backtrack if stepping on an earlier point of the same path
    const selfIdx = curPath.findIndex(([pr, pc]) => pr === r && pc === c);
    if (selfIdx !== -1) {
      if (selfIdx < curPath.length - 1) {
        sound.tap();
        setPaths({ ...paths, [activeColor]: curPath.slice(0, selfIdx + 1) });
      }
      return;
    }

    // Don't extend past completed endpoint
    if (isColorComplete(activeColor, paths)) return;

    const head = curPath[curPath.length - 1];
    if (!isOrthogonal(head, [r, c])) return;

    // Trim any rival path if crossing into its non-endpoint cell
    const nextPaths: Record<number, [number, number][]> = { ...paths };
    const occupant = cellOwner.get(k);
    if (occupant && occupant.colorIdx !== activeColor) {
      nextPaths[occupant.colorIdx] = (nextPaths[occupant.colorIdx] ?? []).slice(
        0,
        occupant.indexInPath,
      );
    }

    nextPaths[activeColor] = [...curPath, [r, c]];
    setPaths(nextPaths);
    if (ep === activeColor) {
      sound.correct(2);
      setDragging(false);
      setActiveColor(null);
    } else {
      sound.tap();
    }
    checkSolved(nextPaths);
  };

  const handleHint = () => {
    if (finishedRef.current || solvedBanner) return;
    const missingIdx = level.solutionPaths.findIndex((_, idx) => !isColorComplete(idx, paths));
    if (missingIdx === -1) return;
    const solPath = level.solutionPaths[missingIdx];
    const solKeys = new Set(solPath.map(([r, c]) => keyOf(r, c)));
    const nextPaths: Record<number, [number, number][]> = {};
    Object.entries(paths).forEach(([k, pts]) => {
      const ci = Number(k);
      if (ci === missingIdx) return;
      if (!pts.some(([r, c]) => solKeys.has(keyOf(r, c)))) {
        nextPaths[ci] = pts;
      }
    });
    nextPaths[missingIdx] = solPath.map(([r, c]) => [r, c]);
    setHintsUsed((h) => h + 1);
    setPaths(nextPaths);
    setActiveColor(null);
    sound.pad(2);
    checkSolved(nextPaths);
  };

  return (
    <div
      className="game-stage"
      onPointerUp={() => setDragging(false)}
      onPointerLeave={() => setDragging(false)}
    >
      <div className="game-banner">
        {solvedBanner ? (
          <strong style={{ color: '#15803D' }}>All pipes connected &amp; grid 100% filled!</strong>
        ) : (
          <>
            Tap or drag from a colored node to its matching pair · Fill every cell ({cellOwner.size}/{totalCells})
          </>
        )}
      </div>

      <div className="almanac-board-card">
        <div
          className="almanac-grid pipes-grid"
          style={{
            gridTemplateColumns: `repeat(${level.size}, minmax(0, 1fr))`,
            maxWidth: level.size >= 6 ? '316px' : '290px',
          }}
        >
          {Array.from({ length: totalCells }, (_, idx) => {
            const r = Math.floor(idx / level.size);
            const c = idx % level.size;
            const k = keyOf(r, c);
            const ep = endpoints.get(k);
            const own = cellOwner.get(k);
            const colorIdx = ep !== undefined ? ep : own?.colorIdx;
            const bgColor =
              own !== undefined ? `${PIPE_COLORS[own.colorIdx]}33` : 'var(--bg-card)';

            return (
              <button
                key={`${boardNum}-${k}`}
                type="button"
                className={`almanac-cell pipe-cell ${activeColor !== null && own?.colorIdx === activeColor ? 'pipe-cell-active' : ''}`}
                style={{
                  backgroundColor: bgColor,
                  borderColor:
                    own !== undefined ? PIPE_COLORS[own.colorIdx] : 'var(--border-subtle)',
                }}
                onPointerDown={(e) => {
                  e.preventDefault();
                  stepToCell(r, c, true);
                }}
                onPointerEnter={() => {
                  if (dragging) stepToCell(r, c, false);
                }}
                onClick={() => {
                  if (!dragging) stepToCell(r, c, ep !== undefined && activeColor !== ep);
                }}
                aria-label={`Row ${r + 1} Col ${c + 1}${ep !== undefined ? `, terminal ${PIPE_LABELS[ep]}` : ''}`}
              >
                {ep !== undefined ? (
                  <span
                    className="pipe-terminal"
                    style={{ backgroundColor: PIPE_COLORS[ep] }}
                  >
                    {PIPE_LABELS[ep]}
                  </span>
                ) : colorIdx !== undefined ? (
                  <span
                    className="pipe-node-dot"
                    style={{ backgroundColor: PIPE_COLORS[colorIdx] }}
                  />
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
            setPaths({});
            setActiveColor(null);
          }}
        >
          <RotateCcw size={14} aria-hidden="true" /> Clear
        </button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={handleHint}>
          <Lightbulb size={14} aria-hidden="true" /> Hint Pipe ({hintsUsed})
        </button>
      </div>
    </div>
  );
}

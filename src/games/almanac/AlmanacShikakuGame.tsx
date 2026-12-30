import { useEffect, useMemo, useRef, useState } from 'react';
import { Lightbulb, RotateCcw, Undo2 } from 'lucide-react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

interface ShikakuRect {
  r1: number;
  c1: number;
  r2: number;
  c2: number;
  clueR: number;
  clueC: number;
  area: number;
}

interface ShikakuPuzzle {
  size: number;
  solution: ShikakuRect[];
}

const RECT_COLORS = [
  'rgba(63, 81, 181, 0.25)',
  'rgba(217, 119, 6, 0.25)',
  'rgba(21, 128, 61, 0.25)',
  'rgba(219, 39, 119, 0.25)',
  'rgba(3, 105, 161, 0.25)',
  'rgba(126, 34, 206, 0.25)',
  'rgba(15, 118, 110, 0.25)',
  'rgba(220, 38, 38, 0.22)',
];

const RECT_BORDERS = [
  '#3F51B5',
  '#D97706',
  '#15803D',
  '#DB2777',
  '#0369A1',
  '#7E22CE',
  '#0F766E',
  '#DC2626',
];

const PUZZLES: ShikakuPuzzle[] = [
  {
    size: 5,
    solution: [
      { r1: 0, c1: 0, r2: 0, c2: 3, clueR: 0, clueC: 1, area: 4 },
      { r1: 0, c1: 4, r2: 2, c2: 4, clueR: 1, clueC: 4, area: 3 },
      { r1: 1, c1: 0, r2: 2, c2: 1, clueR: 1, clueC: 0, area: 4 },
      { r1: 1, c1: 2, r2: 2, c2: 3, clueR: 2, clueC: 2, area: 4 },
      { r1: 3, c1: 0, r2: 4, c2: 1, clueR: 4, clueC: 0, area: 4 },
      { r1: 3, c1: 2, r2: 3, c2: 4, clueR: 3, clueC: 3, area: 3 },
      { r1: 4, c1: 2, r2: 4, c2: 4, clueR: 4, clueC: 4, area: 3 },
    ],
  },
  {
    size: 5,
    solution: [
      { r1: 0, c1: 0, r2: 1, c2: 0, clueR: 0, clueC: 0, area: 2 },
      { r1: 0, c1: 1, r2: 1, c2: 3, clueR: 0, clueC: 2, area: 6 },
      { r1: 0, c1: 4, r2: 3, c2: 4, clueR: 2, clueC: 4, area: 4 },
      { r1: 2, c1: 0, r2: 4, c2: 0, clueR: 3, clueC: 0, area: 3 },
      { r1: 2, c1: 1, r2: 2, c2: 3, clueR: 2, clueC: 2, area: 3 },
      { r1: 3, c1: 1, r2: 4, c2: 2, clueR: 4, clueC: 1, area: 4 },
      { r1: 3, c1: 3, r2: 4, c2: 3, clueR: 3, clueC: 3, area: 2 },
      { r1: 4, c1: 4, r2: 4, c2: 4, clueR: 4, clueC: 4, area: 1 },
    ],
  },
  {
    size: 6,
    solution: [
      { r1: 0, c1: 0, r2: 0, c2: 3, clueR: 0, clueC: 2, area: 4 },
      { r1: 0, c1: 4, r2: 2, c2: 5, clueR: 1, clueC: 5, area: 6 },
      { r1: 1, c1: 0, r2: 2, c2: 1, clueR: 2, clueC: 0, area: 4 },
      { r1: 1, c1: 2, r2: 3, c2: 3, clueR: 2, clueC: 3, area: 6 },
      { r1: 3, c1: 0, r2: 5, c2: 1, clueR: 4, clueC: 1, area: 6 },
      { r1: 3, c1: 4, r2: 4, c2: 5, clueR: 3, clueC: 4, area: 4 },
      { r1: 4, c1: 2, r2: 5, c2: 3, clueR: 5, clueC: 2, area: 4 },
      { r1: 5, c1: 4, r2: 5, c2: 5, clueR: 5, clueC: 5, area: 2 },
    ],
  },
];

interface PlacedRect {
  id: number;
  r1: number;
  c1: number;
  r2: number;
  c2: number;
  colorIdx: number;
}

export function AlmanacShikakuGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalBoards = difficulty === 'casual' ? 2 : 3;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);
  const nextIdRef = useRef(1);

  const [boardNum, setBoardNum] = useState(1);
  const [puzzle, setPuzzle] = useState<ShikakuPuzzle>(() => PUZZLES[0]);
  const [rects, setRects] = useState<PlacedRect[]>([]);
  const [anchor, setAnchor] = useState<[number, number] | null>(null);
  const [score, setScore] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [feedback, setFeedback] = useState<string>('Tap two opposite corners to carve a room matching its clue area.');

  const clueMap = useMemo(() => {
    const map = new Map<string, number>();
    puzzle.solution.forEach((s) => map.set(`${s.clueR}-${s.clueC}`, s.area));
    return map;
  }, [puzzle]);

  const ownerMap = useMemo(() => {
    const map = new Map<string, PlacedRect>();
    for (const rect of rects) {
      for (let r = rect.r1; r <= rect.r2; r += 1) {
        for (let c = rect.c1; c <= rect.c2; c += 1) {
          map.set(`${r}-${c}`, rect);
        }
      }
    }
    return map;
  }, [rects]);

  const coveredCells = ownerMap.size;
  const totalCells = puzzle.size * puzzle.size;

  useEffect(() => {
    onHudChange({
      score,
      streak: boardNum - 1,
      progressLabel: `Board ${boardNum}/${totalBoards} · ${coveredCells}/${totalCells}`,
      progressPercent: ((boardNum - 1 + coveredCells / totalCells) / totalBoards) * 100,
    });
  }, [score, boardNum, totalBoards, coveredCells, totalCells, onHudChange]);

  const checkSolved = (nextRects: PlacedRect[]) => {
    let areaSum = 0;
    for (const rect of nextRects) {
      areaSum += (rect.r2 - rect.r1 + 1) * (rect.c2 - rect.c1 + 1);
    }
    if (areaSum !== totalCells) return;

    const nextScore = score + Math.max(200, 380 - hintsUsed * 40);
    setScore(nextScore);
    setFeedback('Perfect partition! Every room matches its exact area.');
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
          summaryStatLabel: 'Boards Partitioned',
          summaryStatValue: `${totalBoards}/${totalBoards}`,
        });
      } else {
        const nextIdx = boardNum;
        setBoardNum(boardNum + 1);
        setPuzzle(PUZZLES[nextIdx % PUZZLES.length]);
        setRects([]);
        setAnchor(null);
        setFeedback('Tap two opposite corners to carve each exact area room.');
      }
    }, 650);
  };

  const handleCellTap = (r: number, c: number) => {
    if (finishedRef.current) return;
    const existing = ownerMap.get(`${r}-${c}`);
    if (existing && !anchor) {
      sound.tap();
      setRects((prev) => prev.filter((item) => item.id !== existing.id));
      setFeedback('Room cleared. Tap two corners to draw a new rectangle.');
      return;
    }

    if (!anchor) {
      sound.tap();
      setAnchor([r, c]);
      setFeedback(`Corner 1 locked (${r + 1},${c + 1}) — tap opposite corner (or same cell for 1×1).`);
      return;
    }

    const r1 = Math.min(anchor[0], r);
    const r2 = Math.max(anchor[0], r);
    const c1 = Math.min(anchor[1], c);
    const c2 = Math.max(anchor[1], c);
    const area = (r2 - r1 + 1) * (c2 - c1 + 1);

    // Check overlap
    for (let rr = r1; rr <= r2; rr += 1) {
      for (let cc = c1; cc <= c2; cc += 1) {
        if (ownerMap.has(`${rr}-${cc}`)) {
          sound.wrong();
          setAnchor(null);
          setFeedback('Overlap detected — tap an existing room first to remove it.');
          return;
        }
      }
    }

    // Check clues inside rectangle
    const cluesInside: number[] = [];
    for (let rr = r1; rr <= r2; rr += 1) {
      for (let cc = c1; cc <= c2; cc += 1) {
        const val = clueMap.get(`${rr}-${cc}`);
        if (val !== undefined) cluesInside.push(val);
      }
    }

    if (cluesInside.length !== 1 || cluesInside[0] !== area) {
      sound.wrong();
      setAnchor(null);
      setFeedback(
        cluesInside.length === 0
          ? 'Each rectangle must enclose one clue number.'
          : cluesInside.length > 1
            ? 'Too many numbers — each rectangle holds exactly ONE clue.'
            : `Area is ${area}, but clue requires ${cluesInside[0]} cells.`,
      );
      return;
    }

    const placed: PlacedRect = {
      id: nextIdRef.current++,
      r1,
      c1,
      r2,
      c2,
      colorIdx: rects.length % RECT_COLORS.length,
    };
    const nextRects = [...rects, placed];
    setRects(nextRects);
    setAnchor(null);
    setFeedback(`Placed ${r2 - r1 + 1}×${c2 - c1 + 1} room (area ${area})!`);
    sound.correct(1);
    checkSolved(nextRects);
  };

  const handleHint = () => {
    if (finishedRef.current) return;
    const missing = puzzle.solution.find((sol) => !ownerMap.has(`${sol.clueR}-${sol.clueC}`));
    if (!missing) return;
    // Remove any rect overlapping this solution rect
    const filtered = rects.filter(
      (rect) =>
        rect.r2 < missing.r1 ||
        rect.r1 > missing.r2 ||
        rect.c2 < missing.c1 ||
        rect.c1 > missing.c2,
    );
    const added: PlacedRect = {
      id: nextIdRef.current++,
      r1: missing.r1,
      c1: missing.c1,
      r2: missing.r2,
      c2: missing.c2,
      colorIdx: filtered.length % RECT_COLORS.length,
    };
    const nextRects = [...filtered, added];
    setHintsUsed((h) => h + 1);
    setRects(nextRects);
    setAnchor(null);
    sound.pad(2);
    checkSolved(nextRects);
  };

  return (
    <div className="game-stage">
      <div className="game-banner">{feedback}</div>

      <div className="almanac-board-card">
        <div
          className="almanac-grid"
          style={{
            gridTemplateColumns: `repeat(${puzzle.size}, minmax(0, 1fr))`,
            maxWidth: puzzle.size >= 6 ? '316px' : '290px',
          }}
        >
          {Array.from({ length: totalCells }, (_, idx) => {
            const r = Math.floor(idx / puzzle.size);
            const c = idx % puzzle.size;
            const key = `${r}-${c}`;
            const clue = clueMap.get(key);
            const owner = ownerMap.get(key);
            const isAnchor = anchor?.[0] === r && anchor?.[1] === c;
            const bCol = owner ? RECT_BORDERS[owner.colorIdx] : 'var(--border-subtle)';

            return (
              <button
                key={`${boardNum}-${key}`}
                type="button"
                className={`almanac-cell ${isAnchor ? 'sudoku-selected' : ''}`}
                style={{
                  backgroundColor: owner ? RECT_COLORS[owner.colorIdx] : 'var(--bg-card)',
                  borderTopWidth: owner && r === owner.r1 ? '2.5px' : '1px',
                  borderBottomWidth: owner && r === owner.r2 ? '2.5px' : '1px',
                  borderLeftWidth: owner && c === owner.c1 ? '2.5px' : '1px',
                  borderRightWidth: owner && c === owner.c2 ? '2.5px' : '1px',
                  borderTopColor: owner && r === owner.r1 ? bCol : 'var(--border-subtle)',
                  borderBottomColor: owner && r === owner.r2 ? bCol : 'var(--border-subtle)',
                  borderLeftColor: owner && c === owner.c1 ? bCol : 'var(--border-subtle)',
                  borderRightColor: owner && c === owner.c2 ? bCol : 'var(--border-subtle)',
                }}
                onClick={() => handleCellTap(r, c)}
                aria-label={`Row ${r + 1} Col ${c + 1}${clue ? `, clue ${clue}` : ''}`}
              >
                {clue !== undefined && <strong className="mono-num almanac-clue-num">{clue}</strong>}
              </button>
            );
          })}
        </div>
      </div>

      <div className="almanac-toolbar">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          disabled={rects.length === 0}
          onClick={() => {
            sound.tap();
            setRects((prev) => prev.slice(0, -1));
            setAnchor(null);
          }}
        >
          <Undo2 size={14} aria-hidden="true" /> Undo
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => {
            sound.tap();
            setRects([]);
            setAnchor(null);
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

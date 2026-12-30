import { useEffect, useMemo, useRef, useState } from 'react';
import { Lightbulb, RotateCcw } from 'lucide-react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

type CellVal = null | 0 | 1; // 0 = Sun (Gold), 1 = Moon (Ocean)

interface EdgeClue {
  r1: number;
  c1: number;
  r2: number;
  c2: number;
  type: '=' | '×';
}

interface MamboPuzzle {
  solution: number[][];
  given: boolean[][];
  clues: EdgeClue[];
}

const VALID_SOLUTIONS: number[][][] = [
  [
    [0, 0, 1, 0, 1, 1],
    [1, 1, 0, 1, 0, 0],
    [0, 1, 0, 1, 1, 0],
    [1, 0, 1, 0, 0, 1],
    [0, 1, 1, 0, 1, 0],
    [1, 0, 0, 1, 0, 1],
  ],
  [
    [1, 0, 1, 1, 0, 0],
    [0, 1, 0, 0, 1, 1],
    [1, 0, 0, 1, 0, 1],
    [0, 1, 1, 0, 1, 0],
    [0, 0, 1, 0, 1, 1],
    [1, 1, 0, 1, 0, 0],
  ],
];

function generateMambo(roundIdx: number, difficulty: ActiveGameProps['difficulty']): MamboPuzzle {
  const base = VALID_SOLUTIONS[roundIdx % VALID_SOLUTIONS.length];
  const invert = Math.random() < 0.5;
  const flipH = Math.random() < 0.5;
  const flipV = Math.random() < 0.5;

  const solution = Array.from({ length: 6 }, (_, r) =>
    Array.from({ length: 6 }, (_, c) => {
      const sr = flipV ? 5 - r : r;
      const sc = flipH ? 5 - c : c;
      const val = base[sr][sc];
      return invert ? 1 - val : val;
    }),
  );

  // Reveal balanced givens + rich = and × edge clues
  const givenCount = difficulty === 'casual' ? 14 : difficulty === 'intense' ? 10 : 12;
  const allCoords: [number, number][] = [];
  for (let r = 0; r < 6; r += 1) {
    for (let c = 0; c < 6; c += 1) {
      allCoords.push([r, c]);
    }
  }
  allCoords.sort(() => Math.random() - 0.5);
  const given = Array.from({ length: 6 }, () => Array<boolean>(6).fill(false));
  for (let i = 0; i < givenCount; i += 1) {
    const [r, c] = allCoords[i];
    given[r][c] = true;
  }

  const candidateEdges: EdgeClue[] = [];
  for (let r = 0; r < 6; r += 1) {
    for (let c = 0; c < 6; c += 1) {
      if (c < 5 && (!given[r][c] || !given[r][c + 1])) {
        candidateEdges.push({
          r1: r,
          c1: c,
          r2: r,
          c2: c + 1,
          type: solution[r][c] === solution[r][c + 1] ? '=' : '×',
        });
      }
      if (r < 5 && (!given[r][c] || !given[r + 1][c])) {
        candidateEdges.push({
          r1: r,
          c1: c,
          r2: r + 1,
          c2: c,
          type: solution[r][c] === solution[r + 1][c] ? '=' : '×',
        });
      }
    }
  }
  candidateEdges.sort(() => Math.random() - 0.5);
  const clues = candidateEdges.slice(0, 10);

  return { solution, given, clues };
}

function validateMamboGrid(grid: CellVal[][], clues: EdgeClue[]) {
  const conflicts = new Set<string>();
  let filled = 0;

  for (let r = 0; r < 6; r += 1) {
    let z = 0;
    let o = 0;
    for (let c = 0; c < 6; c += 1) {
      const v = grid[r][c];
      if (v !== null) filled += 1;
      if (v === 0) z += 1;
      if (v === 1) o += 1;
      if (c <= 3 && v !== null && grid[r][c + 1] === v && grid[r][c + 2] === v) {
        conflicts.add(`${r}-${c}`);
        conflicts.add(`${r}-${c + 1}`);
        conflicts.add(`${r}-${c + 2}`);
      }
    }
    if (z > 3 || o > 3) {
      for (let c = 0; c < 6; c += 1) {
        if ((z > 3 && grid[r][c] === 0) || (o > 3 && grid[r][c] === 1)) {
          conflicts.add(`${r}-${c}`);
        }
      }
    }
  }

  for (let c = 0; c < 6; c += 1) {
    let z = 0;
    let o = 0;
    for (let r = 0; r < 6; r += 1) {
      const v = grid[r][c];
      if (v === 0) z += 1;
      if (v === 1) o += 1;
      if (r <= 3 && v !== null && grid[r + 1][c] === v && grid[r + 2][c] === v) {
        conflicts.add(`${r}-${c}`);
        conflicts.add(`${r + 1}-${c}`);
        conflicts.add(`${r + 2}-${c}`);
      }
    }
    if (z > 3 || o > 3) {
      for (let r = 0; r < 6; r += 1) {
        if ((z > 3 && grid[r][c] === 0) || (o > 3 && grid[r][c] === 1)) {
          conflicts.add(`${r}-${c}`);
        }
      }
    }
  }

  const brokenClues = new Set<number>();
  clues.forEach((clue, idx) => {
    const a = grid[clue.r1][clue.c1];
    const b = grid[clue.r2][clue.c2];
    if (a !== null && b !== null) {
      const ok = clue.type === '=' ? a === b : a !== b;
      if (!ok) {
        brokenClues.add(idx);
        conflicts.add(`${clue.r1}-${clue.c1}`);
        conflicts.add(`${clue.r2}-${clue.c2}`);
      }
    }
  });

  const isSolved = filled === 36 && conflicts.size === 0 && brokenClues.size === 0;
  return { filled, conflicts, brokenClues, isSolved };
}

export function AlmanacMamboGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalBoards = 2;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [boardNum, setBoardNum] = useState(1);
  const [puzzle, setPuzzle] = useState<MamboPuzzle>(() => generateMambo(0, difficulty));
  const [grid, setGrid] = useState<CellVal[][]>(() =>
    puzzle.solution.map((row, r) => row.map((v, c) => (puzzle.given[r][c] ? (v as 0 | 1) : null))),
  );
  const [score, setScore] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [solvedBanner, setSolvedBanner] = useState(false);

  const check = useMemo(() => validateMamboGrid(grid, puzzle.clues), [grid, puzzle.clues]);

  const clueByRight = useMemo(() => {
    const map = new Map<string, { clue: EdgeClue; idx: number }>();
    puzzle.clues.forEach((clue, idx) => {
      if (clue.r1 === clue.r2) map.set(`${clue.r1}-${clue.c1}`, { clue, idx });
    });
    return map;
  }, [puzzle.clues]);

  const clueByBottom = useMemo(() => {
    const map = new Map<string, { clue: EdgeClue; idx: number }>();
    puzzle.clues.forEach((clue, idx) => {
      if (clue.c1 === clue.c2) map.set(`${clue.r1}-${clue.c1}`, { clue, idx });
    });
    return map;
  }, [puzzle.clues]);

  useEffect(() => {
    onHudChange({
      score,
      streak: boardNum - 1,
      progressLabel: `Grid ${boardNum}/${totalBoards} · ${check.filled}/36`,
      progressPercent: ((boardNum - 1 + check.filled / 36) / totalBoards) * 100,
    });
  }, [score, boardNum, totalBoards, check.filled, onHudChange]);

  const handleSolveCheck = (nextGrid: CellVal[][]) => {
    const res = validateMamboGrid(nextGrid, puzzle.clues);
    if (!res.isSolved) return;

    setSolvedBanner(true);
    const pts = Math.max(220, 480 - hintsUsed * 45);
    const nextScore = score + pts;
    setScore(nextScore);
    sound.correct(boardNum + 2);

    window.setTimeout(() => {
      if (boardNum >= totalBoards) {
        if (finishedRef.current) return;
        finishedRef.current = true;
        sound.complete();
        const accuracy = Math.max(60, 100 - hintsUsed * 8);
        const normalized = clampScore(
          (nextScore / (totalBoards * 480)) * 860 * difficultyMultiplier(difficulty) +
            accuracy * 1.4,
        );
        onComplete({
          rawScore: nextScore,
          normalizedScore: normalized,
          accuracy,
          durationSec: Math.max(10, Math.round((Date.now() - startTimeRef.current) / 1000)),
          bestStreak: totalBoards,
          roundsCompleted: totalBoards,
          summaryStatLabel: 'Mambo Grids',
          summaryStatValue: `${totalBoards}/${totalBoards}`,
        });
      } else {
        const nextPuzzle = generateMambo(boardNum, difficulty);
        setBoardNum(boardNum + 1);
        setPuzzle(nextPuzzle);
        setGrid(
          nextPuzzle.solution.map((row, r) =>
            row.map((v, c) => (nextPuzzle.given[r][c] ? (v as 0 | 1) : null)),
          ),
        );
        setSolvedBanner(false);
      }
    }, 650);
  };

  const toggleCell = (r: number, c: number) => {
    if (finishedRef.current || solvedBanner || puzzle.given[r][c]) return;
    const next = grid.map((row) => [...row]);
    const cur = next[r][c];
    next[r][c] = cur === null ? 0 : cur === 0 ? 1 : null;
    setGrid(next);
    sound.tap();
    handleSolveCheck(next);
  };

  const handleHint = () => {
    if (finishedRef.current || solvedBanner) return;
    for (let r = 0; r < 6; r += 1) {
      for (let c = 0; c < 6; c += 1) {
        if (!puzzle.given[r][c] && grid[r][c] !== puzzle.solution[r][c]) {
          const next = grid.map((row) => [...row]);
          next[r][c] = puzzle.solution[r][c] as 0 | 1;
          setHintsUsed((h) => h + 1);
          setGrid(next);
          sound.pad(2);
          handleSolveCheck(next);
          return;
        }
      }
    }
  };

  const handleReset = () => {
    sound.tap();
    setGrid(
      puzzle.solution.map((row, r) => row.map((v, c) => (puzzle.given[r][c] ? (v as 0 | 1) : null))),
    );
  };

  return (
    <div className="game-stage">
      <div className="game-banner">
        {solvedBanner ? (
          <strong style={{ color: '#15803D' }}>Balanced! Every row, col &amp; link verified.</strong>
        ) : (
          <>
            3 <strong style={{ color: '#D97706' }}>●</strong> &amp; 3{' '}
            <strong style={{ color: '#0369A1' }}>◐</strong> per line · No 3 in a row · Obey{' '}
            <strong>=</strong> &amp; <strong>×</strong>
          </>
        )}
      </div>

      <div className="almanac-board-card">
        <div
          className="almanac-grid mambo-grid"
          style={{ gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', maxWidth: '324px' }}
        >
          {grid.map((row, r) =>
            row.map((val, c) => {
              const key = `${r}-${c}`;
              const isGiven = puzzle.given[r][c];
              const isClash = check.conflicts.has(key);
              const rightClue = clueByRight.get(key);
              const bottomClue = clueByBottom.get(key);

              return (
                <div key={`${boardNum}-${key}`} className="mambo-cell-wrap">
                  <button
                    type="button"
                    className={`almanac-cell mambo-cell ${isGiven ? 'mambo-cell-given' : ''} ${isClash ? 'almanac-cell-clash' : ''}`}
                    onClick={() => toggleCell(r, c)}
                    disabled={isGiven}
                    aria-label={`Row ${r + 1} Col ${c + 1}: ${val === 0 ? 'Sun' : val === 1 ? 'Moon' : 'empty'}`}
                  >
                    {val === 0 && <span className="mambo-sun" aria-hidden="true" />}
                    {val === 1 && <span className="mambo-moon" aria-hidden="true" />}
                  </button>
                  {rightClue && (
                    <span
                      className={`mambo-edge-clue mambo-edge-right ${check.brokenClues.has(rightClue.idx) ? 'mambo-clue-bad' : ''}`}
                      aria-hidden="true"
                    >
                      {rightClue.clue.type}
                    </span>
                  )}
                  {bottomClue && (
                    <span
                      className={`mambo-edge-clue mambo-edge-bottom ${check.brokenClues.has(bottomClue.idx) ? 'mambo-clue-bad' : ''}`}
                      aria-hidden="true"
                    >
                      {bottomClue.clue.type}
                    </span>
                  )}
                </div>
              );
            }),
          )}
        </div>
      </div>

      <div className="almanac-toolbar">
        <button type="button" className="btn btn-secondary btn-sm" onClick={handleReset}>
          <RotateCcw size={14} aria-hidden="true" /> Reset
        </button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={handleHint}>
          <Lightbulb size={14} aria-hidden="true" /> Hint ({hintsUsed})
        </button>
      </div>
    </div>
  );
}

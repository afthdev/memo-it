import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

interface MazeCell {
  top: boolean;
  right: boolean;
  bottom: boolean;
  left: boolean;
}

interface MazePuzzle {
  size: number;
  cells: MazeCell[][];
  start: [number, number];
  exits: { label: 'A' | 'B' | 'C'; r: number; c: number }[];
  answerLabel: 'A' | 'B' | 'C';
  solutionPath: [number, number][];
}

function bfsPath(
  size: number,
  cells: MazeCell[][],
  start: [number, number],
  goal: [number, number],
): [number, number][] | null {
  const queue: [number, number][] = [start];
  const parent = new Map<string, string | null>([[`${start[0]},${start[1]}`, null]]);

  while (queue.length > 0) {
    const [r, c] = queue.shift()!;
    if (r === goal[0] && c === goal[1]) {
      const path: [number, number][] = [];
      let cur: string | null = `${r},${c}`;
      while (cur) {
        const [pr, pc] = cur.split(',').map(Number);
        path.push([pr, pc]);
        cur = parent.get(cur) ?? null;
      }
      return path.reverse();
    }

    const cell = cells[r][c];
    const moves: [boolean, number, number][] = [
      [!cell.top, r - 1, c],
      [!cell.right, r, c + 1],
      [!cell.bottom, r + 1, c],
      [!cell.left, r, c - 1],
    ];
    for (const [open, nr, nc] of moves) {
      if (!open || nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
      const key = `${nr},${nc}`;
      if (!parent.has(key)) {
        parent.set(key, `${r},${c}`);
        queue.push([nr, nc]);
      }
    }
  }
  return null;
}

function generateMazePuzzle(round: number): MazePuzzle {
  const size = round <= 4 ? 5 : 6;
  const cells: MazeCell[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => ({
      top: true,
      right: true,
      bottom: true,
      left: true,
    })),
  );

  // Randomized DFS spanning tree
  const visited = Array.from({ length: size }, () => Array(size).fill(false));
  const carve = (r: number, c: number) => {
    visited[r][c] = true;
    const dirs: [number, number, keyof MazeCell, keyof MazeCell][] = [
      [-1, 0, 'top', 'bottom'],
      [1, 0, 'bottom', 'top'],
      [0, -1, 'left', 'right'],
      [0, 1, 'right', 'left'],
    ].sort(() => Math.random() - 0.5) as [number, number, keyof MazeCell, keyof MazeCell][];

    for (const [dr, dc, wallA, wallB] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < size && nc >= 0 && nc < size && !visited[nr][nc]) {
        cells[r][c][wallA] = false;
        cells[nr][nc][wallB] = false;
        carve(nr, nc);
      }
    }
  };
  carve(0, 0);

  const start: [number, number] = [0, 0];
  const exits: { label: 'A' | 'B' | 'C'; r: number; c: number }[] = [
    { label: 'A', r: 0, c: size - 1 },
    { label: 'B', r: size - 1, c: size - 1 },
    { label: 'C', r: size - 1, c: 0 },
  ];

  const chosenIdx = Math.floor(Math.random() * 3);
  const answerExit = exits[chosenIdx];
  const solutionPath = bfsPath(size, cells, start, [answerExit.r, answerExit.c]) ?? [start];
  const protectedEdges = new Set<string>();
  for (let i = 0; i < solutionPath.length - 1; i += 1) {
    const [r1, c1] = solutionPath[i];
    const [r2, c2] = solutionPath[i + 1];
    protectedEdges.add(`${r1},${c1}->${r2},${c2}`);
    protectedEdges.add(`${r2},${c2}->${r1},${c1}`);
  }

  // Seal the two decoy exits by placing a single clean wall right along their non-protected approach
  for (const ex of exits) {
    if (ex.label === answerExit.label) continue;
    const p = bfsPath(size, cells, start, [ex.r, ex.c]);
    if (!p || p.length < 2) continue;
    for (let i = p.length - 2; i >= 0; i -= 1) {
      const [r1, c1] = p[i];
      const [r2, c2] = p[i + 1];
      if (!protectedEdges.has(`${r1},${c1}->${r2},${c2}`)) {
        if (r2 === r1 - 1) {
          cells[r1][c1].top = true;
          cells[r2][c2].bottom = true;
        } else if (r2 === r1 + 1) {
          cells[r1][c1].bottom = true;
          cells[r2][c2].top = true;
        } else if (c2 === c1 - 1) {
          cells[r1][c1].left = true;
          cells[r2][c2].right = true;
        } else if (c2 === c1 + 1) {
          cells[r1][c1].right = true;
          cells[r2][c2].left = true;
        }
        break;
      }
    }
  }

  return {
    size,
    cells,
    start,
    exits,
    answerLabel: answerExit.label,
    solutionPath,
  };
}

export function MazeNavigatorGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalRounds = 8;
  const startTimeRef = useRef(Date.now());
  const roundStartRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [round, setRound] = useState(1);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');
  const [puzzle, setPuzzle] = useState<MazePuzzle>(() => generateMazePuzzle(1));

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Maze ${round}/${totalRounds}`,
      progressPercent: ((round - 1) / totalRounds) * 100,
    });
  }, [score, streak, round, onHudChange]);

  const handlePick = (label: 'A' | 'B' | 'C') => {
    if (finishedRef.current || feedback !== 'idle') return;
    const elapsed = (Date.now() - roundStartRef.current) / 1000;
    const isRight = label === puzzle.answerLabel;

    let nextScore = score;
    let nextCorrect = correct;
    let nextStreak = streak;
    let nextBest = bestStreak;

    if (isRight) {
      nextCorrect += 1;
      nextStreak += 1;
      nextBest = Math.max(nextBest, nextStreak);
      nextScore += 110 + Math.max(0, Math.round((10 - elapsed) * 10)) + nextStreak * 9;
      setCorrect(nextCorrect);
      setStreak(nextStreak);
      setBestStreak(nextBest);
      setScore(nextScore);
      setFeedback('good');
      sound.correct(nextStreak);
    } else {
      nextStreak = 0;
      setStreak(0);
      setFeedback('bad');
      sound.wrong();
    }

    window.setTimeout(() => {
      if (round >= totalRounds) {
        if (finishedRef.current) return;
        finishedRef.current = true;
        sound.complete();
        const accuracy = Math.round((nextCorrect / totalRounds) * 100);
        const normalized = clampScore(
          (nextScore / 1500) * 880 * difficultyMultiplier(difficulty) + accuracy * 1.2,
        );
        onComplete({
          rawScore: nextScore,
          normalizedScore: normalized,
          accuracy,
          durationSec: Math.max(6, Math.round((Date.now() - startTimeRef.current) / 1000)),
          bestStreak: nextBest,
          roundsCompleted: nextCorrect,
          summaryStatLabel: 'Mazes Traced',
          summaryStatValue: `${nextCorrect}/${totalRounds}`,
        });
      } else {
        const nextR = round + 1;
        setRound(nextR);
        setPuzzle(generateMazePuzzle(nextR));
        roundStartRef.current = Date.now();
        setFeedback('idle');
      }
    }, 520);
  };

  const cell = 34;
  const pad = 16;
  const dim = puzzle.size * cell + pad * 2;
  const pathPoints = puzzle.solutionPath
    .map(([r, c]) => `${pad + c * cell + cell / 2},${pad + r * cell + cell / 2}`)
    .join(' ');

  return (
    <div className="game-stage">
      <div className="game-banner">
        Trace from the glowing Start dot — which exit (<strong>A, B, or C</strong>) connects?
      </div>

      <div className={`prompt-card prompt-card-${feedback}`}>
        <svg
          key={round}
          viewBox={`0 0 ${dim} ${dim}`}
          style={{ width: '100%', maxWidth: '235px', height: 'auto' }}
          className="card-deal-in"
          role="img"
          aria-label="Top-down geometric maze with exits A, B, and C"
        >
          <rect
            x={pad}
            y={pad}
            width={puzzle.size * cell}
            height={puzzle.size * cell}
            rx="4"
            fill="var(--bg-page)"
          />

          {/* Solution path highlight on reveal */}
          {feedback !== 'idle' && (
            <polyline
              points={pathPoints}
              fill="none"
              stroke="#15803D"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.55"
            />
          )}

          {/* Maze walls */}
          {puzzle.cells.map((row, r) =>
            row.map((w, c) => {
              const x = pad + c * cell;
              const y = pad + r * cell;
              return (
                <g key={`${r}-${c}`} stroke="var(--text-primary)" strokeWidth="2.4" strokeLinecap="round">
                  {w.top && <line x1={x} y1={y} x2={x + cell} y2={y} />}
                  {w.right && <line x1={x + cell} y1={y} x2={x + cell} y2={y + cell} />}
                  {w.bottom && <line x1={x} y1={y + cell} x2={x + cell} y2={y + cell} />}
                  {w.left && <line x1={x} y1={y} x2={x} y2={y + cell} />}
                </g>
              );
            }),
          )}

          {/* Start beacon */}
          <circle
            cx={pad + puzzle.start[1] * cell + cell / 2}
            cy={pad + puzzle.start[0] * cell + cell / 2}
            r="8"
            fill="#0F766E"
          />
          <circle
            cx={pad + puzzle.start[1] * cell + cell / 2}
            cy={pad + puzzle.start[0] * cell + cell / 2}
            r="3"
            fill="#FFFFFF"
          />

          {/* Exits A, B, C */}
          {puzzle.exits.map((ex) => {
            const cx = pad + ex.c * cell + cell / 2;
            const cy = pad + ex.r * cell + cell / 2;
            return (
              <g key={ex.label}>
                <circle cx={cx} cy={cy} r="10.5" fill="#D97706" />
                <text
                  x={cx}
                  y={cy + 4}
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="11.5"
                  fontWeight="800"
                >
                  {ex.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="choice-grid-3">
        {(['A', 'B', 'C'] as const).map((lbl) => (
          <button
            key={lbl}
            type="button"
            className="choice-btn"
            onClick={() => handlePick(lbl)}
          >
            Exit {lbl}
          </button>
        ))}
      </div>
    </div>
  );
}

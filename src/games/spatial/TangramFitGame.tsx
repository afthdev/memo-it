import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

type Cell = [number, number];

interface TangramPuzzle {
  cols: number;
  rows: number;
  placed: Cell[];
  missing: Cell[];
  options: Cell[][];
  answerIdx: number;
}

function normalizeCells(cells: Cell[]): Cell[] {
  const minX = Math.min(...cells.map(([x]) => x));
  const minY = Math.min(...cells.map(([, y]) => y));
  return cells
    .map(([x, y]): Cell => [x - minX, y - minY])
    .sort((a, b) => a[1] - b[1] || a[0] - b[0]);
}

function cellsKey(cells: Cell[]): string {
  return normalizeCells(cells)
    .map(([x, y]) => `${x},${y}`)
    .join('|');
}

function randomConnectedSubset(allCells: Cell[], targetCount: number): Cell[] {
  const cellSet = new Set(allCells.map(([x, y]) => `${x},${y}`));
  const start = allCells[Math.floor(Math.random() * allCells.length)];
  const picked: Cell[] = [start];
  const pickedKeys = new Set<string>([`${start[0]},${start[1]}`]);

  while (picked.length < targetCount) {
    const frontier: Cell[] = [];
    for (const [px, py] of picked) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const key = `${px + dx},${py + dy}`;
        if (cellSet.has(key) && !pickedKeys.has(key)) {
          frontier.push([px + dx, py + dy]);
        }
      }
    }
    if (frontier.length === 0) break;
    const next = frontier[Math.floor(Math.random() * frontier.length)];
    picked.push(next);
    pickedKeys.add(`${next[0]},${next[1]}`);
  }
  return picked;
}

function isConnected(cells: Cell[]): boolean {
  if (cells.length === 0) return false;
  const set = new Set(cells.map(([x, y]) => `${x},${y}`));
  const visited = new Set<string>([`${cells[0][0]},${cells[0][1]}`]);
  const queue: Cell[] = [cells[0]];
  while (queue.length > 0) {
    const [x, y] = queue.shift()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = `${x + dx},${y + dy}`;
      if (set.has(k) && !visited.has(k)) {
        visited.add(k);
        queue.push([x + dx, y + dy]);
      }
    }
  }
  return visited.size === cells.length;
}

function generateTangramPuzzle(round: number): TangramPuzzle {
  const cols = round <= 4 ? 3 : 4;
  const rows = 3;
  const allCells: Cell[] = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      allCells.push([c, r]);
    }
  }

  let placed: Cell[] = [];
  let missing: Cell[] = [];
  const missingSize = Math.min(5, Math.max(3, 3 + Math.floor(round / 3)));

  for (let attempt = 0; attempt < 40; attempt += 1) {
    const candidateMissing = randomConnectedSubset(allCells, missingSize);
    const missSet = new Set(candidateMissing.map(([x, y]) => `${x},${y}`));
    const candidatePlaced = allCells.filter(([x, y]) => !missSet.has(`${x},${y}`));
    if (candidateMissing.length === missingSize && isConnected(candidatePlaced)) {
      placed = candidatePlaced;
      missing = normalizeCells(candidateMissing);
      break;
    }
  }

  if (missing.length === 0) {
    missing = [[0, 0], [1, 0], [1, 1], [2, 1]];
    const mSet = new Set(missing.map(([x, y]) => `${x},${y}`));
    placed = allCells.filter(([x, y]) => !mSet.has(`${x},${y}`));
  }

  const options: Cell[][] = [missing];
  const seen = new Set<string>([cellsKey(missing)]);

  let guard = 0;
  while (options.length < 4 && guard < 80) {
    guard += 1;
    const alt = normalizeCells(randomConnectedSubset(allCells, missing.length));
    const key = cellsKey(alt);
    if (alt.length === missing.length && !seen.has(key)) {
      seen.add(key);
      options.push(alt);
    }
  }

  const shuffled = options
    .map((cells, idx) => ({ cells, isAnswer: idx === 0 }))
    .sort(() => Math.random() - 0.5);

  return {
    cols,
    rows,
    placed,
    missing,
    options: shuffled.map((o) => o.cells),
    answerIdx: shuffled.findIndex((o) => o.isAnswer),
  };
}

function PiecePreviewSvg({ cells, color }: { cells: Cell[]; color: string }) {
  const maxX = Math.max(...cells.map(([x]) => x));
  const maxY = Math.max(...cells.map(([, y]) => y));
  const unit = 18;
  const w = (maxX + 1) * unit;
  const h = (maxY + 1) * unit;
  const offX = (92 - w) / 2;
  const offY = (68 - h) / 2;

  return (
    <svg viewBox="0 0 92 68" width="84" height="60" aria-hidden="true">
      {cells.map(([x, y], idx) => (
        <rect
          key={idx}
          x={offX + x * unit + 1}
          y={offY + y * unit + 1}
          width={unit - 2}
          height={unit - 2}
          rx="3"
          fill={color}
          stroke="var(--bg-card)"
          strokeWidth="1.2"
        />
      ))}
    </svg>
  );
}

export function TangramFitGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalRounds = 10;
  const startTimeRef = useRef(Date.now());
  const roundStartRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [round, setRound] = useState(1);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');
  const [puzzle, setPuzzle] = useState<TangramPuzzle>(() => generateTangramPuzzle(1));

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Fit ${round}/${totalRounds}`,
      progressPercent: ((round - 1) / totalRounds) * 100,
    });
  }, [score, streak, round, onHudChange]);

  const handlePick = (optIdx: number) => {
    if (finishedRef.current || feedback !== 'idle') return;
    const elapsed = (Date.now() - roundStartRef.current) / 1000;
    const isRight = optIdx === puzzle.answerIdx;

    let nextScore = score;
    let nextCorrect = correct;
    let nextStreak = streak;
    let nextBest = bestStreak;

    if (isRight) {
      nextCorrect += 1;
      nextStreak += 1;
      nextBest = Math.max(nextBest, nextStreak);
      nextScore += 95 + Math.max(0, Math.round((8 - elapsed) * 10)) + nextStreak * 8;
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
          (nextScore / 1550) * 880 * difficultyMultiplier(difficulty) + accuracy * 1.2,
        );
        onComplete({
          rawScore: nextScore,
          normalizedScore: normalized,
          accuracy,
          durationSec: Math.max(6, Math.round((Date.now() - startTimeRef.current) / 1000)),
          bestStreak: nextBest,
          roundsCompleted: nextCorrect,
          summaryStatLabel: 'Exact Fits',
          summaryStatValue: `${nextCorrect}/${totalRounds}`,
        });
      } else {
        const nextR = round + 1;
        setRound(nextR);
        setPuzzle(generateTangramPuzzle(nextR));
        roundStartRef.current = Date.now();
        setFeedback('idle');
      }
    }, 340);
  };

  const placedSet = new Set(puzzle.placed.map(([x, y]) => `${x},${y}`));
  const cellSize = 36;
  const svgW = puzzle.cols * cellSize + 24;
  const svgH = puzzle.rows * cellSize + 24;

  return (
    <div className="game-stage">
      <div className="game-banner">
        Which unrotated piece locks cleanly into the empty dashed void?
      </div>

      <div className={`prompt-card prompt-card-${feedback}`}>
        <svg
          key={round}
          viewBox={`0 0 ${svgW} ${svgH}`}
          style={{ width: '100%', maxWidth: '210px', height: 'auto' }}
          className="card-deal-in"
          role="img"
          aria-label="Target silhouette with a missing polyomino void"
        >
          <rect
            x="10"
            y="10"
            width={puzzle.cols * cellSize + 4}
            height={puzzle.rows * cellSize + 4}
            rx="8"
            fill="none"
            stroke="var(--border-strong)"
            strokeWidth="2"
          />
          {Array.from({ length: puzzle.rows }, (_, r) =>
            Array.from({ length: puzzle.cols }, (_, c) => {
              const isPlaced = placedSet.has(`${c},${r}`);
              const x = 12 + c * cellSize;
              const y = 12 + r * cellSize;
              return (
                <rect
                  key={`${c}-${r}`}
                  x={x + 1.5}
                  y={y + 1.5}
                  width={cellSize - 3}
                  height={cellSize - 3}
                  rx="5"
                  fill={isPlaced ? '#0F766E' : 'var(--bg-subtle)'}
                  stroke={isPlaced ? 'var(--bg-card)' : '#0F766E'}
                  strokeOpacity={isPlaced ? 1 : 0.4}
                  strokeWidth={isPlaced ? 1.5 : 1.5}
                  strokeDasharray={isPlaced ? undefined : '4 3'}
                />
              );
            }),
          )}
        </svg>
      </div>

      <div className="choice-grid-2x2">
        {puzzle.options.map((opt, idx) => (
          <button
            key={idx}
            type="button"
            className="choice-btn raven-choice-btn"
            onClick={() => handlePick(idx)}
            aria-label={`Piece option ${idx + 1}`}
          >
            <PiecePreviewSvg cells={opt} color="#D97706" />
          </button>
        ))}
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

type Vec3 = [number, number, number];

// 8 distinct verified valid 6-square cube nets as [col, row] coordinates
const CUBE_NETS: [number, number][][] = [
  // Classic cross
  [[1, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2]],
  // T-net
  [[0, 0], [1, 0], [2, 0], [1, 1], [1, 2], [1, 3]],
  // Offset cross
  [[0, 0], [0, 1], [1, 1], [2, 1], [3, 1], [2, 2]],
  // Z-net
  [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [3, 2]],
  // Long-L net
  [[0, 0], [0, 1], [1, 1], [2, 1], [3, 1], [3, 2]],
  // Step net
  [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2], [1, 3]],
  // Zigzag net
  [[0, 0], [1, 0], [1, 1], [1, 2], [2, 2], [2, 3]],
  // Wing net
  [[1, 0], [1, 1], [2, 1], [2, 2], [0, 2], [1, 2]],
];

const FACE_SYMBOLS = ['★', '●', '▲', '■', '◆', '✚'];
const FACE_COLORS = ['#0F766E', '#3F51B5', '#D97706', '#DC2626', '#7E22CE', '#0369A1'];

function neg(v: Vec3): Vec3 {
  return [-v[0], -v[1], -v[2]];
}

function sameVec(a: Vec3, b: Vec3): boolean {
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
}

/**
 * Exact 3D BFS cube folding: starts face 0 on the bottom (normal = [0, 0, -1])
 * and folds each adjacent square up by 90 degrees across its shared edge.
 */
function computeOppositeFace(cells: [number, number][], targetIdx: number): number {
  interface Frame {
    n: Vec3; // outward normal
    r: Vec3; // +col direction in 3D
    d: Vec3; // +row direction in 3D
  }

  const frames = new Map<number, Frame>();
  frames.set(0, { n: [0, 0, -1], r: [1, 0, 0], d: [0, 1, 0] });
  const queue: number[] = [0];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const f = frames.get(cur)!;
    const [cx, cy] = cells[cur];

    cells.forEach(([nx, ny], idx) => {
      if (frames.has(idx)) return;
      const dx = nx - cx;
      const dy = ny - cy;
      if (Math.abs(dx) + Math.abs(dy) !== 1) return;

      let nextFrame: Frame;
      if (dx === 1) {
        // Fold right (+r bends toward -n, so new n = r, new r = -n)
        nextFrame = { n: f.r, r: neg(f.n), d: f.d };
      } else if (dx === -1) {
        // Fold left
        nextFrame = { n: neg(f.r), r: f.n, d: f.d };
      } else if (dy === 1) {
        // Fold down
        nextFrame = { n: f.d, r: f.r, d: neg(f.n) };
      } else {
        // Fold up
        nextFrame = { n: neg(f.d), r: f.r, d: f.n };
      }
      frames.set(idx, nextFrame);
      queue.push(idx);
    });
  }

  const targetNormal = frames.get(targetIdx)!.n;
  const oppNormal = neg(targetNormal);
  for (let i = 0; i < cells.length; i += 1) {
    if (sameVec(frames.get(i)!.n, oppNormal)) return i;
  }
  return (targetIdx + 1) % cells.length;
}

interface CubePuzzle {
  cells: [number, number][];
  symbols: string[];
  colors: string[];
  starIdx: number;
  oppositeIdx: number;
  optionIndices: number[];
}

function generateCubePuzzle(): CubePuzzle {
  const base = CUBE_NETS[Math.floor(Math.random() * CUBE_NETS.length)];
  const rot = Math.floor(Math.random() * 4);
  const flip = Math.random() < 0.5;

  let transformed = base.map(([x, y]): [number, number] => {
    let tx = flip ? -x : x;
    let ty = y;
    for (let k = 0; k < rot; k += 1) {
      [tx, ty] = [-ty, tx];
    }
    return [tx, ty];
  });

  const minX = Math.min(...transformed.map(([x]) => x));
  const minY = Math.min(...transformed.map(([, y]) => y));
  transformed = transformed.map(([x, y]) => [x - minX, y - minY]);

  const starIdx = Math.floor(Math.random() * 6);
  const oppositeIdx = computeOppositeFace(transformed, starIdx);

  const otherSymbols = FACE_SYMBOLS.slice(1).sort(() => Math.random() - 0.5);
  const otherColors = FACE_COLORS.slice(1).sort(() => Math.random() - 0.5);

  const symbols: string[] = [];
  const colors: string[] = [];
  let cursor = 0;
  for (let i = 0; i < 6; i += 1) {
    if (i === starIdx) {
      symbols.push('★');
      colors.push(FACE_COLORS[0]);
    } else {
      symbols.push(otherSymbols[cursor]);
      colors.push(otherColors[cursor]);
      cursor += 1;
    }
  }

  const distractors = [0, 1, 2, 3, 4, 5]
    .filter((i) => i !== starIdx && i !== oppositeIdx)
    .sort(() => Math.random() - 0.5)
    .slice(0, 3);

  const optionIndices = [oppositeIdx, ...distractors].sort(() => Math.random() - 0.5);
  return { cells: transformed, symbols, colors, starIdx, oppositeIdx, optionIndices };
}

export function CubeFoldGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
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
  const [puzzle, setPuzzle] = useState<CubePuzzle>(() => generateCubePuzzle());

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Net ${round}/${totalRounds}`,
      progressPercent: ((round - 1) / totalRounds) * 100,
    });
  }, [score, streak, round, onHudChange]);

  const handlePick = (faceIdx: number) => {
    if (finishedRef.current || feedback !== 'idle') return;
    const elapsed = (Date.now() - roundStartRef.current) / 1000;
    const isRight = faceIdx === puzzle.oppositeIdx;

    let nextScore = score;
    let nextCorrect = correct;
    let nextStreak = streak;
    let nextBest = bestStreak;

    if (isRight) {
      nextCorrect += 1;
      nextStreak += 1;
      nextBest = Math.max(nextBest, nextStreak);
      const speedBonus = Math.max(0, Math.round((8 - elapsed) * 10));
      nextScore += 95 + speedBonus + nextStreak * 8;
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
          summaryStatLabel: 'Cubes Folded',
          summaryStatValue: `${nextCorrect}/${totalRounds}`,
        });
      } else {
        setRound((r) => r + 1);
        setPuzzle(generateCubePuzzle());
        roundStartRef.current = Date.now();
        setFeedback('idle');
      }
    }, 380);
  };

  const maxX = Math.max(...puzzle.cells.map(([x]) => x));
  const maxY = Math.max(...puzzle.cells.map(([, y]) => y));
  const cellSize = 44;
  const svgW = (maxX + 1) * cellSize + 24;
  const svgH = (maxY + 1) * cellSize + 24;

  return (
    <div className="game-stage">
      <div className="game-banner">
        Fold the net into a 3D cube — which face ends up <strong>OPPOSITE ★</strong>?
      </div>

      <div className={`prompt-card prompt-card-${feedback}`}>
        <svg
          key={round}
          viewBox={`0 0 ${svgW} ${svgH}`}
          style={{ width: '100%', maxWidth: `${Math.min(260, svgW * 1.2)}px`, height: 'auto' }}
          className="card-deal-in"
          role="img"
          aria-label="2D cube net diagram with 6 labeled faces"
        >
          {puzzle.cells.map(([cx, cy], idx) => {
            const x = 12 + cx * cellSize;
            const y = 12 + cy * cellSize;
            const isStar = idx === puzzle.starIdx;
            const isReveal = feedback !== 'idle' && idx === puzzle.oppositeIdx;
            return (
              <g key={idx}>
                <rect
                  x={x}
                  y={y}
                  width={cellSize - 2}
                  height={cellSize - 2}
                  rx="6"
                  fill={isStar ? puzzle.colors[idx] : isReveal ? '#15803D' : 'var(--bg-page)'}
                  stroke={isStar || isReveal ? '#FFFFFF' : 'var(--border-strong)'}
                  strokeWidth={isStar || isReveal ? 2.2 : 1.6}
                  strokeDasharray={isStar ? undefined : '4 2'}
                />
                <text
                  x={x + (cellSize - 2) / 2}
                  y={y + (cellSize - 2) / 2 + 7}
                  textAnchor="middle"
                  fontSize="20"
                  fontWeight="800"
                  fill={isStar || isReveal ? '#FFFFFF' : puzzle.colors[idx]}
                >
                  {puzzle.symbols[idx]}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="choice-grid-2x2">
        {puzzle.optionIndices.map((faceIdx) => (
          <button
            key={faceIdx}
            type="button"
            className="choice-btn"
            onClick={() => handlePick(faceIdx)}
            aria-label={`Symbol ${puzzle.symbols[faceIdx]}`}
          >
            <span style={{ fontSize: '1.65rem', color: puzzle.colors[faceIdx] }}>
              {puzzle.symbols[faceIdx]}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

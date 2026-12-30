import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

type ViewAxis = 'TOP' | 'FRONT';

interface ShadowPuzzle {
  heights: number[][]; // 3x3 heightmap (0..3)
  axis: ViewAxis;
  answerGrid: boolean[][]; // 3x3 silhouette
  options: boolean[][][];
  answerIdx: number;
}

function gridKey(g: boolean[][]): string {
  return g.map((row) => row.map((v) => (v ? '1' : '0')).join('')).join('/');
}

function projectShadow(heights: number[][], axis: ViewAxis): boolean[][] {
  if (axis === 'TOP') {
    return heights.map((row) => row.map((h) => h > 0));
  }
  // FRONT view: columns 0..2 left-to-right, rows 0..2 top-to-bottom (z = 3, 2, 1)
  const colMax = [0, 1, 2].map((c) => Math.max(heights[0][c], heights[1][c], heights[2][c]));
  return [3, 2, 1].map((level) => colMax.map((h) => h >= level));
}

function generateShadowPuzzle(round: number): ShadowPuzzle {
  const axis: ViewAxis = round % 2 === 1 ? 'TOP' : 'FRONT';
  const heights: number[][] = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];

  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 3; c += 1) {
      heights[r][c] = Math.random() < 0.58 ? 1 + Math.floor(Math.random() * 3) : 0;
    }
  }
  // Ensure at least 3 occupied columns & non-trivial shape
  heights[0][0] = Math.max(1, heights[0][0]);
  heights[1][1] = Math.max(2, heights[1][1]);
  if (heights.flat().filter((h) => h > 0).length < 4) {
    heights[2][1] = 1;
    heights[0][2] = 2;
  }

  const answerGrid = projectShadow(heights, axis);
  const options: boolean[][][] = [answerGrid];
  const seen = new Set<string>([gridKey(answerGrid)]);

  let guard = 0;
  while (options.length < 4 && guard < 60) {
    guard += 1;
    const clone = answerGrid.map((row) => [...row]);
    if (axis === 'FRONT') {
      // Mutate one column height cleanly so distractors look physically plausible
      const col = Math.floor(Math.random() * 3);
      const newH = Math.floor(Math.random() * 4);
      for (let r = 0; r < 3; r += 1) {
        clone[r][col] = 3 - r <= newH;
      }
    } else {
      const r = Math.floor(Math.random() * 3);
      const c = Math.floor(Math.random() * 3);
      clone[r][c] = !clone[r][c];
      if (guard % 2 === 0) {
        const r2 = Math.floor(Math.random() * 3);
        const c2 = Math.floor(Math.random() * 3);
        clone[r2][c2] = !clone[r2][c2];
      }
    }
    const key = gridKey(clone);
    if (!seen.has(key) && clone.flat().some(Boolean)) {
      seen.add(key);
      options.push(clone);
    }
  }

  const shuffled = options
    .map((grid, idx) => ({ grid, isAnswer: idx === 0 }))
    .sort(() => Math.random() - 0.5);

  return {
    heights,
    axis,
    answerGrid,
    options: shuffled.map((o) => o.grid),
    answerIdx: shuffled.findIndex((o) => o.isAnswer),
  };
}

function MiniIsoSvg({ heights, axis }: { heights: number[][]; axis: ViewAxis }) {
  const dx = 24;
  const dy = 13;
  const dz = 20;
  const cx = 115;
  const baseY = 112;

  const cubes: { r: number; c: number; z: number }[] = [];
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 3; c += 1) {
      for (let z = 0; z < heights[r][c]; z += 1) {
        cubes.push({ r, c, z });
      }
    }
  }

  return (
    <svg
      viewBox="0 0 230 175"
      style={{ width: '100%', maxWidth: '235px', height: 'auto' }}
      role="img"
      aria-label={`3D sculpture for ${axis} projection`}
    >
      {/* Plinth */}
      <polygon
        points={`${cx},${baseY - 3 * dy + 20} ${cx + 3 * dx},${baseY + 20} ${cx},${baseY + 3 * dy + 20} ${cx - 3 * dx},${baseY + 20}`}
        fill="var(--bg-subtle)"
        stroke="var(--border-strong)"
        strokeWidth="1.2"
      />
      {cubes.map(({ r, c, z }) => {
        const x = cx + (c - r) * dx;
        const y = baseY + (c + r) * dy - z * dz;
        const top = `${x},${y - dz} ${x + dx},${y - dz + dy} ${x},${y - dz + 2 * dy} ${x - dx},${y - dz + dy}`;
        const left = `${x - dx},${y - dz + dy} ${x},${y - dz + 2 * dy} ${x},${y + 2 * dy} ${x - dx},${y + dy}`;
        const right = `${x + dx},${y - dz + dy} ${x},${y - dz + 2 * dy} ${x},${y + 2 * dy} ${x + dx},${y + dy}`;
        return (
          <g key={`${r}-${c}-${z}`}>
            <polygon points={top} fill="#38BDF8" stroke="#0369A1" strokeWidth="1.2" strokeLinejoin="round" />
            <polygon points={left} fill="#0369A1" stroke="#075985" strokeWidth="1.2" strokeLinejoin="round" />
            <polygon points={right} fill="#0EA5E9" stroke="#075985" strokeWidth="1.2" strokeLinejoin="round" />
          </g>
        );
      })}
      {/* Directional projection indicator */}
      {axis === 'TOP' ? (
        <g>
          <line x1={cx} y1="10" x2={cx} y2="30" stroke="#D97706" strokeWidth="2.8" strokeLinecap="round" />
          <path d={`M${cx - 6} 24 L${cx} 32 L${cx + 6} 24`} fill="none" stroke="#D97706" strokeWidth="2.6" strokeLinecap="round" />
          <text x={cx + 12} y="24" fontSize="10" fontWeight="800" fill="#D97706">TOP</text>
        </g>
      ) : (
        <g>
          <line x1="20" y1="152" x2="46" y2="138" stroke="#D97706" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M38 136 L48 137 L44 146" fill="none" stroke="#D97706" strokeWidth="2.6" strokeLinecap="round" />
          <text x="16" y="167" fontSize="10" fontWeight="800" fill="#D97706">FRONT</text>
        </g>
      )}
    </svg>
  );
}

function BlueprintSvg({ grid }: { grid: boolean[][] }) {
  return (
    <svg viewBox="0 0 66 66" width="60" height="60" aria-hidden="true">
      {grid.map((row, r) =>
        row.map((filled, c) => (
          <rect
            key={`${r}-${c}`}
            x={6 + c * 18}
            y={6 + r * 18}
            width="16"
            height="16"
            rx="3"
            fill={filled ? '#0F766E' : 'var(--bg-subtle)'}
            stroke={filled ? '#0D5E58' : 'var(--border-strong)'}
            strokeWidth="1.2"
          />
        )),
      )}
    </svg>
  );
}

export function ShadowCastGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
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
  const [puzzle, setPuzzle] = useState<ShadowPuzzle>(() => generateShadowPuzzle(1));

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `View ${round}/${totalRounds}`,
      progressPercent: ((round - 1) / totalRounds) * 100,
    });
  }, [score, streak, round, onHudChange]);

  const handlePick = (idx: number) => {
    if (finishedRef.current || feedback !== 'idle') return;
    const elapsed = (Date.now() - roundStartRef.current) / 1000;
    const isRight = idx === puzzle.answerIdx;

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
          summaryStatLabel: 'Projections',
          summaryStatValue: `${nextCorrect}/${totalRounds}`,
        });
      } else {
        const nextR = round + 1;
        setRound(nextR);
        setPuzzle(generateShadowPuzzle(nextR));
        roundStartRef.current = Date.now();
        setFeedback('idle');
      }
    }, 360);
  };

  return (
    <div className="game-stage">
      <div className="game-banner">
        Select the exact 2D <strong>{puzzle.axis} VIEW</strong> silhouette of this 3D sculpture
      </div>

      <div className={`prompt-card prompt-card-${feedback}`}>
        <div key={round} className="card-deal-in">
          <MiniIsoSvg heights={puzzle.heights} axis={puzzle.axis} />
        </div>
      </div>

      <div className="choice-grid-2x2">
        {puzzle.options.map((grid, idx) => (
          <button
            key={idx}
            type="button"
            className="choice-btn raven-choice-btn"
            onClick={() => handlePick(idx)}
            aria-label={`Blueprint option ${idx + 1}`}
          >
            <BlueprintSvg grid={grid} />
          </button>
        ))}
      </div>
    </div>
  );
}

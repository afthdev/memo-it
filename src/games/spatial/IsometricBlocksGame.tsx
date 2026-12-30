import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

interface BlockPuzzle {
  heights: number[][]; // 3x3 heightmap (0..4)
  total: number;
  choices: number[];
}

function generateBlockPuzzle(round: number, difficulty: ActiveGameProps['difficulty']): BlockPuzzle {
  const maxH = round <= 3 ? 2 : round <= 7 ? 3 : 4;
  const heights: number[][] = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];

  // Guarantee non-increasing heights toward front so every column's peak is visually clear
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 3; c += 1) {
      const upperBound = Math.min(
        maxH,
        r > 0 ? heights[r - 1][c] : maxH,
        c > 0 ? heights[r][c - 1] : maxH,
      );
      if (r === 0 && c === 0) {
        heights[r][c] = Math.max(2, Math.min(maxH, 1 + Math.floor(Math.random() * maxH)));
      } else {
        heights[r][c] = Math.floor(Math.random() * (upperBound + 1));
      }
    }
  }

  let total = heights.flat().reduce((sum, h) => sum + h, 0);
  if (total < 4) {
    heights[0][0] = 2;
    heights[0][1] = 1;
    heights[1][0] = 1;
    total = heights.flat().reduce((sum, h) => sum + h, 0);
  }

  const spread = difficulty === 'intense' ? [-2, -1, 1, 2] : [-3, -1, 1, 2, 3];
  const distractors = new Set<number>([total]);
  let guard = 0;
  while (distractors.size < 4 && guard < 40) {
    guard += 1;
    const d = total + spread[Math.floor(Math.random() * spread.length)];
    if (d >= 2 && d !== total) distractors.add(d);
  }
  while (distractors.size < 4) {
    distractors.add(total + distractors.size);
  }

  return {
    heights,
    total,
    choices: Array.from(distractors).sort((a, b) => a - b),
  };
}

function IsometricStackSvg({ heights }: { heights: number[][] }) {
  const dx = 26;
  const dy = 14;
  const dz = 22;
  const cx = 120;
  const baseY = 126;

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
      viewBox="0 0 240 190"
      style={{ width: '100%', maxWidth: '250px', height: 'auto' }}
      role="img"
      aria-label="3D isometric stacked cube structure"
    >
      {/* Plinth shadow */}
      <polygon
        points={`${cx},${baseY - 3 * dy + 22} ${cx + 3 * dx},${baseY + 22} ${cx},${baseY + 3 * dy + 22} ${cx - 3 * dx},${baseY + 22}`}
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
            <polygon points={top} fill="#2DD4BF" stroke="#0F766E" strokeWidth="1.3" strokeLinejoin="round" />
            <polygon points={left} fill="#0F766E" stroke="#0D5E58" strokeWidth="1.3" strokeLinejoin="round" />
            <polygon points={right} fill="#14B8A6" stroke="#0D5E58" strokeWidth="1.3" strokeLinejoin="round" />
          </g>
        );
      })}
    </svg>
  );
}

export function IsometricBlocksGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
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
  const [puzzle, setPuzzle] = useState<BlockPuzzle>(() => generateBlockPuzzle(1, difficulty));

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Stack ${round}/${totalRounds}`,
      progressPercent: ((round - 1) / totalRounds) * 100,
    });
  }, [score, streak, round, onHudChange]);

  const handleAnswer = (val: number) => {
    if (finishedRef.current || feedback !== 'idle') return;
    const elapsed = (Date.now() - roundStartRef.current) / 1000;
    const isRight = val === puzzle.total;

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
          summaryStatLabel: 'Stacks Counted',
          summaryStatValue: `${nextCorrect}/${totalRounds}`,
        });
      } else {
        const nextR = round + 1;
        setRound(nextR);
        setPuzzle(generateBlockPuzzle(nextR, difficulty));
        roundStartRef.current = Date.now();
        setFeedback('idle');
      }
    }, 360);
  };

  return (
    <div className="game-stage">
      <div className="game-banner">
        Count every cube in the 3D sculpture (including hidden supporting cubes underneath)
      </div>

      <div className={`prompt-card prompt-card-${feedback}`}>
        <div key={round} className="card-deal-in">
          <IsometricStackSvg heights={puzzle.heights} />
        </div>
      </div>

      <div className="choice-grid-2x2">
        {puzzle.choices.map((val) => (
          <button
            key={val}
            type="button"
            className="choice-btn mono-num"
            onClick={() => handleAnswer(val)}
          >
            {val} cubes
          </button>
        ))}
      </div>
    </div>
  );
}

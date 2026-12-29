import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

type CellShape = 'circle' | 'triangle' | 'square';
type CellFill = 'solid' | 'outline' | 'striped';

interface MatrixCell {
  shape: CellShape;
  color: string;
  count: 1 | 2 | 3;
  fill: CellFill;
}

interface MatrixPuzzle {
  grid: MatrixCell[]; // 8 cells (0..7)
  answer: MatrixCell;
  choices: MatrixCell[];
  ruleHint: string;
}

const SHAPES: CellShape[] = ['circle', 'triangle', 'square'];
const COLORS = ['#0369A1', '#D97706', '#15803D'];
const FILLS: CellFill[] = ['solid', 'outline', 'striped'];

function cellKey(c: MatrixCell): string {
  return `${c.shape}-${c.color}-${c.count}-${c.fill}`;
}

function generateMatrixPuzzle(roundIdx: number): MatrixPuzzle {
  const sShift = Math.floor(Math.random() * 3);
  const cShift = Math.floor(Math.random() * 3);
  const fShift = Math.floor(Math.random() * 3);
  const mode = roundIdx % 4;

  const grid: MatrixCell[] = [];
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 3; c += 1) {
      let shape: CellShape = SHAPES[(r + c + sShift) % 3];
      let color: string = COLORS[(c + cShift) % 3];
      let count: 1 | 2 | 3 = ((c + 1) as 1 | 2 | 3);
      let fill: CellFill = 'solid';

      if (mode === 0) {
        // Latin square of shapes + constant color per row + count 1,2,3 across columns
        shape = SHAPES[(r + c + sShift) % 3];
        color = COLORS[(r + cShift) % 3];
        count = ((c + 1) as 1 | 2 | 3);
        fill = 'solid';
      } else if (mode === 1) {
        // Constant shape per row, cycling color & fill across columns
        shape = SHAPES[(r + sShift) % 3];
        color = COLORS[(r + c + cShift) % 3];
        count = 1;
        fill = FILLS[(c + fShift) % 3];
      } else if (mode === 2) {
        // Cycling shapes per column, count rises diagonally
        shape = SHAPES[(c + sShift) % 3];
        color = COLORS[(r + cShift) % 3];
        count = ((((r + c) % 3) + 1) as 1 | 2 | 3);
        fill = FILLS[(r + fShift) % 3];
      } else {
        // Full triple Latin progression
        shape = SHAPES[(r + c + sShift) % 3];
        color = COLORS[(r + 2 * c + cShift) % 3];
        count = ((((2 * r + c) % 3) + 1) as 1 | 2 | 3);
        fill = FILLS[(r + c + fShift) % 3];
      }

      grid.push({ shape, color, count, fill });
    }
  }

  const answer = grid.pop()!;
  const choices: MatrixCell[] = [answer];
  const seen = new Set<string>([cellKey(answer)]);

  let guard = 0;
  while (choices.length < 4 && guard < 40) {
    guard += 1;
    const mutate = guard % 3;
    const distractor: MatrixCell = {
      shape: mutate === 0 ? SHAPES[(SHAPES.indexOf(answer.shape) + 1 + (guard % 2)) % 3] : answer.shape,
      color: mutate === 1 ? COLORS[(COLORS.indexOf(answer.color) + 1 + (guard % 2)) % 3] : answer.color,
      count:
        mutate === 2
          ? ((((answer.count % 3) + 1) as 1 | 2 | 3))
          : answer.count,
      fill:
        guard > 10
          ? FILLS[(FILLS.indexOf(answer.fill) + 1) % 3]
          : answer.fill,
    };
    const key = cellKey(distractor);
    if (!seen.has(key)) {
      seen.add(key);
      choices.push(distractor);
    }
  }

  const ruleHints = [
    'Row shapes & column counts',
    'Row shapes & fill sequence',
    'Diagonal counts & fills',
    'Multi-attribute matrix rule',
  ];

  return {
    grid,
    answer,
    choices: choices.sort(() => Math.random() - 0.5),
    ruleHint: ruleHints[mode],
  };
}

function MatrixCellSvg({ cell }: { cell: MatrixCell }) {
  const positions =
    cell.count === 1
      ? [[24, 24]]
      : cell.count === 2
        ? [
            [15, 24],
            [33, 24],
          ]
        : [
            [14, 17],
            [34, 17],
            [24, 33],
          ];
  const size = cell.count === 1 ? 12 : cell.count === 2 ? 7.5 : 6.8;

  return (
    <svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true">
      {positions.map(([cx, cy], idx) => {
        const fill =
          cell.fill === 'solid'
            ? cell.color
            : cell.fill === 'striped'
              ? `${cell.color}38`
              : 'none';
        const strokeWidth = cell.fill === 'solid' ? 0 : 2.6;

        if (cell.shape === 'circle') {
          return (
            <g key={idx}>
              <circle cx={cx} cy={cy} r={size} fill={fill} stroke={cell.color} strokeWidth={strokeWidth} />
              {cell.fill === 'striped' && (
                <circle cx={cx} cy={cy} r={size * 0.4} fill={cell.color} />
              )}
            </g>
          );
        }
        if (cell.shape === 'triangle') {
          const pts = `${cx},${cy - size} ${cx + size},${cy + size * 0.9} ${cx - size},${cy + size * 0.9}`;
          return (
            <polygon
              key={idx}
              points={pts}
              fill={fill}
              stroke={cell.color}
              strokeWidth={strokeWidth}
              strokeLinejoin="round"
            />
          );
        }
        return (
          <g key={idx}>
            <rect
              x={cx - size * 0.85}
              y={cy - size * 0.85}
              width={size * 1.7}
              height={size * 1.7}
              rx="2.5"
              fill={fill}
              stroke={cell.color}
              strokeWidth={strokeWidth}
            />
            {cell.fill === 'striped' && (
              <line
                x1={cx - size * 0.7}
                y1={cy}
                x2={cx + size * 0.7}
                y2={cy}
                stroke={cell.color}
                strokeWidth="2.2"
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}

export function MatrixLogicGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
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
  const [puzzle, setPuzzle] = useState<MatrixPuzzle>(() => generateMatrixPuzzle(0));

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Matrix ${round}/${totalRounds}`,
      progressPercent: ((round - 1) / totalRounds) * 100,
    });
  }, [score, streak, round, onHudChange]);

  const handleChoice = (picked: MatrixCell) => {
    if (finishedRef.current || feedback !== 'idle') return;
    const elapsedSec = (Date.now() - roundStartRef.current) / 1000;
    const isRight = cellKey(picked) === cellKey(puzzle.answer);

    let nextScore = score;
    let nextCorrect = correct;
    let nextStreak = streak;
    let nextBest = bestStreak;

    if (isRight) {
      const speedBonus = Math.max(0, Math.round((10 - elapsedSec) * 9));
      nextCorrect += 1;
      nextStreak += 1;
      nextBest = Math.max(nextBest, nextStreak);
      nextScore += 105 + speedBonus + nextStreak * 10;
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
          (nextScore / 1550) * 880 * difficultyMultiplier(difficulty) + accuracy * 1.25,
        );
        onComplete({
          rawScore: nextScore,
          normalizedScore: normalized,
          accuracy,
          durationSec: Math.max(6, Math.round((Date.now() - startTimeRef.current) / 1000)),
          bestStreak: nextBest,
          roundsCompleted: nextCorrect,
          summaryStatLabel: 'Matrices Solved',
          summaryStatValue: `${nextCorrect}/${totalRounds}`,
        });
      } else {
        const nextR = round + 1;
        setRound(nextR);
        setPuzzle(generateMatrixPuzzle(nextR - 1));
        roundStartRef.current = Date.now();
        setFeedback('idle');
      }
    }, 340);
  };

  return (
    <div className="game-stage">
      <div className="game-banner">Select the missing tile that completes the 3×3 matrix</div>

      <div className={`matrix-board-frame prompt-card-${feedback}`}>
        <div key={round} className="raven-matrix-grid card-deal-in">
          {puzzle.grid.map((cell, idx) => (
            <div key={idx} className="raven-cell">
              <MatrixCellSvg cell={cell} />
            </div>
          ))}
          <div className="raven-cell raven-cell-missing" aria-label="Missing matrix cell">
            <span className="mono-num">?</span>
          </div>
        </div>
      </div>

      <div className="choice-grid-2x2">
        {puzzle.choices.map((opt, idx) => (
          <button
            key={idx}
            type="button"
            className="choice-btn raven-choice-btn"
            onClick={() => handleChoice(opt)}
            aria-label={`Option ${idx + 1}: ${opt.count} ${opt.fill} ${opt.shape}`}
          >
            <MatrixCellSvg cell={opt} />
          </button>
        ))}
      </div>
    </div>
  );
}

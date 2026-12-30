import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

type Heading = 0 | 1 | 2 | 3; // 0: N, 1: E, 2: S, 3: W
const DELTAS: [number, number][] = [
  [-1, 0], // N
  [0, 1], // E
  [1, 0], // S
  [0, -1], // W
];
const HEADING_ARROWS = ['↑', '→', '↓', '←'];

interface CompassRound {
  startR: number;
  startC: number;
  startDir: Heading;
  steps: string[];
  path: [number, number][];
  endR: number;
  endC: number;
}

function generateCompassRound(round: number, difficulty: ActiveGameProps['difficulty']): CompassRound {
  const size = 5;
  const moveSteps = Math.min(6, 3 + Math.floor(round / 2) + (difficulty === 'intense' ? 1 : 0));

  for (let attempt = 0; attempt < 40; attempt += 1) {
    const startR = 1 + Math.floor(Math.random() * 3);
    const startC = 1 + Math.floor(Math.random() * 3);
    const startDir = Math.floor(Math.random() * 4) as Heading;

    let r = startR;
    let c = startC;
    let dir = startDir;
    const steps: string[] = [];
    const path: [number, number][] = [[r, c]];

    for (let i = 0; i < moveSteps; i += 1) {
      if (i > 0) {
        const turnRight = Math.random() < 0.5;
        dir = ((dir + (turnRight ? 1 : 3)) % 4) as Heading;
        steps.push(turnRight ? 'Turn Right ↻' : 'Turn Left ↺');
      }
      const [dr, dc] = DELTAS[dir];
      const maxDist = Math.min(
        2,
        dr === -1 ? r : dr === 1 ? size - 1 - r : dc === -1 ? c : size - 1 - c,
      );
      if (maxDist <= 0) {
        // Turn around if hitting boundary
        dir = ((dir + 2) % 4) as Heading;
        steps.push('Turn Around');
        const [dr2, dc2] = DELTAS[dir];
        const nr = r + dr2;
        const nc = c + dc2;
        if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
          r = nr;
          c = nc;
          steps.push('Forward 1');
          path.push([r, c]);
        }
      } else {
        const dist = maxDist === 2 && Math.random() < 0.45 ? 2 : 1;
        for (let step = 0; step < dist; step += 1) {
          r += dr;
          c += dc;
          path.push([r, c]);
        }
        steps.push(`Forward ${dist}`);
      }
    }

    if (r !== startR || c !== startC) {
      return { startR, startC, startDir, steps, path, endR: r, endC: c };
    }
  }

  return {
    startR: 2,
    startC: 2,
    startDir: 0,
    steps: ['Forward 1', 'Turn Right ↻', 'Forward 2'],
    path: [[2, 2], [1, 2], [1, 3], [1, 4]],
    endR: 1,
    endC: 4,
  };
}

export function PathCompassGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalRounds = 7;
  const startTimeRef = useRef(Date.now());
  const roundStartRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const [round, setRound] = useState(1);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [picked, setPicked] = useState<[number, number] | null>(null);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');
  const [puzzle, setPuzzle] = useState<CompassRound>(() => generateCompassRound(1, difficulty));

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Route ${round}/${totalRounds}`,
      progressPercent: ((round - 1) / totalRounds) * 100,
    });
  }, [score, streak, round, onHudChange]);

  const handleCellTap = (r: number, c: number) => {
    if (finishedRef.current || feedback !== 'idle') return;
    const elapsed = (Date.now() - roundStartRef.current) / 1000;
    const isRight = r === puzzle.endR && c === puzzle.endC;
    setPicked([r, c]);

    let nextScore = score;
    let nextCorrect = correct;
    let nextStreak = streak;
    let nextBest = bestStreak;

    if (isRight) {
      nextCorrect += 1;
      nextStreak += 1;
      nextBest = Math.max(nextBest, nextStreak);
      nextScore += 125 + Math.max(0, Math.round((12 - elapsed) * 8)) + nextStreak * 10;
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
          (nextScore / 1350) * 880 * difficultyMultiplier(difficulty) + accuracy * 1.2,
        );
        onComplete({
          rawScore: nextScore,
          normalizedScore: normalized,
          accuracy,
          durationSec: Math.max(6, Math.round((Date.now() - startTimeRef.current) / 1000)),
          bestStreak: nextBest,
          roundsCompleted: nextCorrect,
          summaryStatLabel: 'Routes Landed',
          summaryStatValue: `${nextCorrect}/${totalRounds}`,
        });
      } else {
        const nextR = round + 1;
        setRound(nextR);
        setPuzzle(generateCompassRound(nextR, difficulty));
        setPicked(null);
        roundStartRef.current = Date.now();
        setFeedback('idle');
      }
    }, 620);
  };

  const pathSet = new Set(puzzle.path.map(([r, c]) => `${r},${c}`));

  return (
    <div className="game-stage">
      <div className="game-banner">
        Follow the compass steps from the arrow and tap your landing tile
      </div>

      <div className="compass-steps-strip" aria-label="Navigation steps">
        {puzzle.steps.map((step, i) => (
          <span key={i} className="compass-step-pill">
            {step}
          </span>
        ))}
      </div>

      <div className={`matrix-board-frame prompt-card-${feedback}`}>
        <div
          className="matrix-grid"
          style={{ gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', maxWidth: '300px' }}
        >
          {Array.from({ length: 25 }, (_, idx) => {
            const r = Math.floor(idx / 5);
            const c = idx % 5;
            const isStart = r === puzzle.startR && c === puzzle.startC;
            const isGoal = feedback !== 'idle' && r === puzzle.endR && c === puzzle.endC;
            const isWrongPick =
              feedback === 'bad' && picked && picked[0] === r && picked[1] === c;
            const onTrail = feedback !== 'idle' && pathSet.has(`${r},${c}`);

            let stateClass = '';
            if (isWrongPick) stateClass = 'tile-wrong';
            else if (isGoal) stateClass = 'tile-recalled';
            else if (isStart) stateClass = 'tile-active';
            else if (onTrail) stateClass = 'tile-missed';

            return (
              <button
                key={idx}
                type="button"
                className={`matrix-tile ${stateClass}`}
                onClick={() => handleCellTap(r, c)}
                aria-label={`Row ${r + 1}, Column ${c + 1}${isStart ? ', Start facing arrow' : ''}`}
              >
                {isStart && (
                  <span style={{ fontSize: '1.25rem', fontWeight: 900, color: '#FFFFFF' }}>
                    {HEADING_ARROWS[puzzle.startDir]}
                  </span>
                )}
                {isGoal && !isStart && (
                  <span style={{ fontSize: '1rem', fontWeight: 900, color: '#FFFFFF' }}>★</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

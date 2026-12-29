import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../lib/scoring';
import { sound } from '../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from './types';

// Strictly chiral (non-symmetric under mirror reflection) polyominoes on a 4x4 cell grid
const CHIRAL_SHAPES: [number, number][][] = [
  // L-tetromino
  [[1, 0], [1, 1], [1, 2], [2, 2]],
  // S-tetromino
  [[1, 0], [2, 0], [0, 1], [1, 1]],
  // F-pentomino
  [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]],
  // P-pentomino
  [[1, 0], [2, 0], [1, 1], [2, 1], [1, 2]],
  // N-pentomino
  [[1, 0], [1, 1], [2, 1], [2, 2], [2, 3]],
  // Y-pentomino
  [[1, 0], [1, 1], [2, 1], [1, 2], [1, 3]],
];

interface RotationTrial {
  cells: [number, number][];
  angle: 90 | 180 | 270;
  mirrored: boolean;
  color: string;
}

const COLORS = ['#0369A1', '#3F51B5', '#15803D', '#D97706'];

function generateTrial(): RotationTrial {
  const cells = CHIRAL_SHAPES[Math.floor(Math.random() * CHIRAL_SHAPES.length)];
  const angles: (90 | 180 | 270)[] = [90, 180, 270];
  const angle = angles[Math.floor(Math.random() * angles.length)];
  const mirrored = Math.random() < 0.5;
  const color = COLORS[Math.floor(Math.random() * COLORS.length)];
  return { cells, angle, mirrored, color };
}

function PolyominoSvg({
  cells,
  color,
  angle,
  mirrored,
}: {
  cells: [number, number][];
  color: string;
  angle: number;
  mirrored: boolean;
}) {
  const transform = `translate(50 50) rotate(${angle}) scale(${mirrored ? -1 : 1} 1) translate(-50 -50)`;
  return (
    <svg viewBox="0 0 100 100" width="96" height="96" aria-hidden="true">
      <circle cx="50" cy="50" r="45" fill="none" stroke="var(--border-subtle)" strokeWidth="1.5" strokeDasharray="3 4" />
      <g transform={transform}>
        {cells.map(([cx, cy], idx) => (
          <rect
            key={idx}
            x={16 + cx * 18}
            y={14 + cy * 18}
            width="16"
            height="16"
            rx="3.5"
            fill={idx === 0 ? '#D97706' : color}
            stroke="var(--bg-card)"
            strokeWidth="1.5"
          />
        ))}
      </g>
    </svg>
  );
}

export function MentalRotationGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalSec = 45;
  const finishedRef = useRef(false);

  const [timeLeft, setTimeLeft] = useState(totalSec);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [nonce, setNonce] = useState(0);
  const [feedback, setFeedback] = useState<'idle' | 'good' | 'bad'>('idle');
  const [trial, setTrial] = useState<RotationTrial>(() => generateTrial());

  const latestRef = useRef({ score, correct, attempts, bestStreak });
  latestRef.current = { score, correct, attempts, bestStreak };

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `${timeLeft}s`,
      progressPercent: ((totalSec - timeLeft) / totalSec) * 100,
    });
  }, [score, streak, timeLeft, onHudChange]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          if (!finishedRef.current) {
            finishedRef.current = true;
            sound.complete();
            const stats = latestRef.current;
            const accuracy =
              stats.attempts > 0 ? Math.round((stats.correct / stats.attempts) * 100) : 0;
            const normalized = clampScore(
              (stats.score / 2050) * 900 * difficultyMultiplier(difficulty) + accuracy * 1.15,
            );
            onComplete({
              rawScore: stats.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: stats.bestStreak,
              roundsCompleted: stats.correct,
              summaryStatLabel: 'Rotated',
              summaryStatValue: `${stats.correct} shapes`,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [difficulty, onComplete]);

  const handleDecide = (claimsMirrored: boolean) => {
    if (finishedRef.current) return;
    setAttempts((a) => a + 1);

    if (claimsMirrored === trial.mirrored) {
      const nextStreak = streak + 1;
      setCorrect((c) => c + 1);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setScore((s) => s + 65 + Math.min(nextStreak, 12) * 9);
      setFeedback('good');
      sound.correct(nextStreak);
    } else {
      setStreak(0);
      setFeedback('bad');
      sound.wrong();
    }

    setNonce((n) => n + 1);
    setTrial(generateTrial());
    window.setTimeout(() => setFeedback('idle'), 200);
  };

  return (
    <div className="game-stage">
      <div className="game-banner">Is the right figure a pure rotation (SAME) or flipped (MIRRORED)?</div>

      <div className={`prompt-card rotation-stage prompt-card-${feedback}`}>
        <div key={nonce} className="rotation-pair card-deal-in">
          <div className="rotation-plate">
            <span className="rotation-caption">ORIGINAL</span>
            <PolyominoSvg cells={trial.cells} color={trial.color} angle={0} mirrored={false} />
          </div>
          <span className="rotation-divider" aria-hidden="true">→</span>
          <div className="rotation-plate">
            <span className="rotation-caption">TRANSFORMED</span>
            <PolyominoSvg
              cells={trial.cells}
              color={trial.color}
              angle={trial.angle}
              mirrored={trial.mirrored}
            />
          </div>
        </div>
      </div>

      <div className="choice-grid-2">
        <button
          type="button"
          className="choice-btn choice-btn-yes"
          onClick={() => handleDecide(false)}
        >
          SAME
          <span className="choice-sub">Rotated only</span>
        </button>
        <button
          type="button"
          className="choice-btn choice-btn-no"
          onClick={() => handleDecide(true)}
        >
          MIRRORED
          <span className="choice-sub">Flipped reflection</span>
        </button>
      </div>
    </div>
  );
}

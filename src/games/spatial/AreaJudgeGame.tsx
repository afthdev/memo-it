import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

type ShapeKind = 'rect' | 'triangle' | 'diamond' | 'lblock';

interface AreaShape {
  kind: ShapeKind;
  w: number; // grid units (1..6)
  h: number; // grid units (1..6)
  area: number; // exact square units
  color: string;
}

interface AreaTrial {
  left: AreaShape;
  right: AreaShape;
  answer: 'left' | 'equal' | 'right';
}

const SHAPE_COLORS = ['#0F766E', '#3F51B5', '#D97706', '#0369A1'];

function randomShape(color: string): AreaShape {
  const kinds: ShapeKind[] = ['rect', 'triangle', 'diamond', 'lblock'];
  const kind = kinds[Math.floor(Math.random() * kinds.length)];
  if (kind === 'rect') {
    const w = 2 + Math.floor(Math.random() * 4);
    const h = 2 + Math.floor(Math.random() * 4);
    return { kind, w, h, area: w * h, color };
  }
  if (kind === 'triangle') {
    const w = 2 + Math.floor(Math.random() * 4);
    const h = 2 + Math.floor(Math.random() * 5);
    return { kind, w, h, area: (w * h) / 2, color };
  }
  if (kind === 'diamond') {
    const w = 3 + Math.floor(Math.random() * 4);
    const h = 3 + Math.floor(Math.random() * 4);
    return { kind, w, h, area: (w * h) / 2, color };
  }
  // L-block inside w x h with 1-unit cutout or 2x2 cutout
  const w = 3 + Math.floor(Math.random() * 3);
  const h = 3 + Math.floor(Math.random() * 3);
  const cutW = w - 2;
  const cutH = h - 2;
  return { kind, w, h, area: w * h - cutW * cutH, color };
}

function generateAreaTrial(): AreaTrial {
  const c1 = SHAPE_COLORS[Math.floor(Math.random() * SHAPE_COLORS.length)];
  const c2 = SHAPE_COLORS[(SHAPE_COLORS.indexOf(c1) + 1 + Math.floor(Math.random() * 2)) % SHAPE_COLORS.length];

  // ~26% chance of exact equal areas with different shapes!
  if (Math.random() < 0.26) {
    const equalPairs: [AreaShape, AreaShape][] = [
      [{ kind: 'rect', w: 4, h: 3, area: 12, color: c1 }, { kind: 'triangle', w: 6, h: 4, area: 12, color: c2 }],
      [{ kind: 'rect', w: 3, h: 3, area: 9, color: c1 }, { kind: 'diamond', w: 6, h: 3, area: 9, color: c2 }],
      [{ kind: 'rect', w: 4, h: 2, area: 8, color: c1 }, { kind: 'lblock', w: 3, h: 3, area: 8, color: c2 }],
      [{ kind: 'triangle', w: 5, h: 4, area: 10, color: c1 }, { kind: 'rect', w: 5, h: 2, area: 10, color: c2 }],
      [{ kind: 'diamond', w: 4, h: 4, area: 8, color: c1 }, { kind: 'rect', w: 2, h: 4, area: 8, color: c2 }],
    ];
    const [a, b] = equalPairs[Math.floor(Math.random() * equalPairs.length)];
    return Math.random() < 0.5
      ? { left: a, right: b, answer: 'equal' }
      : { left: b, right: a, answer: 'equal' };
  }

  for (let i = 0; i < 30; i += 1) {
    const left = randomShape(c1);
    const right = randomShape(c2);
    const ratio = Math.max(left.area, right.area) / Math.min(left.area, right.area);
    if (left.area !== right.area && ratio >= 1.18) {
      return { left, right, answer: left.area > right.area ? 'left' : 'right' };
    }
  }

  return {
    left: { kind: 'rect', w: 4, h: 3, area: 12, color: c1 },
    right: { kind: 'triangle', w: 4, h: 4, area: 8, color: c2 },
    answer: 'left',
  };
}

function AreaShapeSvg({ shape }: { shape: AreaShape }) {
  const unit = 14;
  const pxW = shape.w * unit;
  const pxH = shape.h * unit;
  const x = (100 - pxW) / 2;
  const y = (100 - pxH) / 2;

  return (
    <svg viewBox="0 0 100 100" width="96" height="96" aria-hidden="true">
      {/* Subtle blueprint gridlines */}
      {[16, 30, 44, 58, 72, 86].map((p) => (
        <g key={p} stroke="var(--border-subtle)" strokeWidth="0.7">
          <line x1={p} y1="8" x2={p} y2="92" />
          <line x1="8" y1={p} x2="92" y2={p} />
        </g>
      ))}
      {shape.kind === 'rect' && (
        <rect x={x} y={y} width={pxW} height={pxH} rx="2.5" fill={shape.color} fillOpacity="0.88" />
      )}
      {shape.kind === 'triangle' && (
        <polygon
          points={`${x + pxW / 2},${y} ${x + pxW},${y + pxH} ${x},${y + pxH}`}
          fill={shape.color}
          fillOpacity="0.88"
        />
      )}
      {shape.kind === 'diamond' && (
        <polygon
          points={`${x + pxW / 2},${y} ${x + pxW},${y + pxH / 2} ${x + pxW / 2},${y + pxH} ${x},${y + pxH / 2}`}
          fill={shape.color}
          fillOpacity="0.88"
        />
      )}
      {shape.kind === 'lblock' && (
        <path
          d={`M ${x} ${y} H ${x + 2 * unit} V ${y + (shape.h - 2) * unit} H ${x + pxW} V ${y + pxH} H ${x} Z`}
          fill={shape.color}
          fillOpacity="0.88"
        />
      )}
    </svg>
  );
}

export function AreaJudgeGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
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
  const [lastAreas, setLastAreas] = useState<string | null>(null);
  const [trial, setTrial] = useState<AreaTrial>(() => generateAreaTrial());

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
              (stats.score / 1850) * 890 * difficultyMultiplier(difficulty) + accuracy * 1.15,
            );
            onComplete({
              rawScore: stats.score,
              normalizedScore: normalized,
              accuracy,
              durationSec: totalSec,
              bestStreak: stats.bestStreak,
              roundsCompleted: stats.correct,
              summaryStatLabel: 'Areas Judged',
              summaryStatValue: `${stats.correct} pairs`,
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [difficulty, onComplete]);

  const handleJudge = (pick: 'left' | 'equal' | 'right') => {
    if (finishedRef.current) return;
    setAttempts((a) => a + 1);
    setLastAreas(`${trial.left.area} sq vs ${trial.right.area} sq`);

    if (pick === trial.answer) {
      const nextStreak = streak + 1;
      setCorrect((c) => c + 1);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setScore((s) => s + 70 + Math.min(nextStreak, 10) * 10);
      setFeedback('good');
      sound.correct(nextStreak);
    } else {
      setStreak(0);
      setFeedback('bad');
      sound.wrong();
    }

    setNonce((n) => n + 1);
    setTrial(generateAreaTrial());
    window.setTimeout(() => setFeedback('idle'), 200);
  };

  return (
    <div className="game-stage">
      <div className="game-banner">
        Which shape has the larger shaded area? {lastAreas ? `· Last: ${lastAreas}` : ''}
      </div>

      <div className={`prompt-card rotation-stage prompt-card-${feedback}`}>
        <div key={nonce} className="rotation-pair card-deal-in">
          <div className="rotation-plate">
            <span className="rotation-caption">LEFT</span>
            <AreaShapeSvg shape={trial.left} />
          </div>
          <span className="rotation-divider" aria-hidden="true">vs</span>
          <div className="rotation-plate">
            <span className="rotation-caption">RIGHT</span>
            <AreaShapeSvg shape={trial.right} />
          </div>
        </div>
      </div>

      <div className="choice-grid-3">
        <button type="button" className="choice-btn" onClick={() => handleJudge('left')}>
          Left (&gt;)
        </button>
        <button type="button" className="choice-btn" onClick={() => handleJudge('equal')}>
          Equal (=)
        </button>
        <button type="button" className="choice-btn" onClick={() => handleJudge('right')}>
          Right (&lt;)
        </button>
      </div>
    </div>
  );
}

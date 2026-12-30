import { useEffect, useRef, useState } from 'react';
import { clampScore } from '../../lib/scoring';
import { sound } from '../../lib/sound';
import { difficultyMultiplier, type ActiveGameProps } from '../types';

const TARGET_ANGLES = [30, 45, 60, 75, 90, 110, 120, 135, 150, 165, 210, 225, 240, 270, 300, 315];

function pickTargets(count: number): number[] {
  return [...TARGET_ANGLES].sort(() => Math.random() - 0.5).slice(0, count);
}

function angularDiff(a: number, b: number): number {
  const raw = Math.abs(a - b) % 360;
  return raw > 180 ? 360 - raw : raw;
}

export function AngleGaugeGame({ difficulty, onComplete, onHudChange }: ActiveGameProps) {
  const totalRounds = 8;
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const [targets] = useState<number[]>(() => pickTargets(totalRounds));
  const [round, setRound] = useState(1);
  const [angle, setAngle] = useState(15);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [totalError, setTotalError] = useState(0);
  const [revealed, setRevealed] = useState<{ diff: number } | null>(null);

  const target = targets[round - 1];
  const passThreshold = difficulty === 'intense' ? 10 : difficulty === 'casual' ? 18 : 14;

  useEffect(() => {
    onHudChange({
      score,
      streak,
      progressLabel: `Angle ${round}/${totalRounds}`,
      progressPercent: ((round - 1) / totalRounds) * 100,
    });
  }, [score, streak, round, onHudChange]);

  const handleDialPointer = (e: React.PointerEvent<SVGSVGElement>) => {
    if (revealed || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    // Standard mathematical counter-clockwise angle from +X axis
    const rad = Math.atan2(-(e.clientY - cy), e.clientX - cx);
    let deg = Math.round((rad * 180) / Math.PI);
    if (deg < 0) deg += 360;
    setAngle(deg);
  };

  const adjustAngle = (delta: number) => {
    if (revealed) return;
    sound.tap();
    setAngle((a) => (a + delta + 360) % 360);
  };

  const handleLock = () => {
    if (finishedRef.current || revealed) return;
    const diff = angularDiff(angle, target);
    const nextTotalErr = totalError + diff;
    const isHit = diff <= passThreshold;

    const roundPoints = Math.max(0, Math.round(140 - diff * 4.5));
    const nextScore = score + roundPoints;
    const nextStreak = isHit ? streak + 1 : 0;
    const nextBest = Math.max(bestStreak, nextStreak);

    setTotalError(nextTotalErr);
    setScore(nextScore);
    setStreak(nextStreak);
    setBestStreak(nextBest);
    setRevealed({ diff });

    if (isHit) sound.correct(nextStreak);
    else sound.wrong();

    window.setTimeout(() => {
      if (round >= totalRounds) {
        if (finishedRef.current) return;
        finishedRef.current = true;
        sound.complete();
        const avgErr = Math.round(nextTotalErr / totalRounds);
        const accuracy = Math.max(0, Math.min(100, Math.round(100 - avgErr * 2.2)));
        const normalized = clampScore(
          (nextScore / 1120) * 880 * difficultyMultiplier(difficulty) + accuracy * 1.25,
        );
        onComplete({
          rawScore: nextScore,
          normalizedScore: normalized,
          accuracy,
          durationSec: Math.max(6, Math.round((Date.now() - startTimeRef.current) / 1000)),
          bestStreak: nextBest,
          roundsCompleted: totalRounds,
          summaryStatLabel: 'Avg Error',
          summaryStatValue: `±${avgErr}°`,
        });
      } else {
        setRound((r) => r + 1);
        setAngle(15);
        setRevealed(null);
      }
    }, 900);
  };

  const cx = 110;
  const cy = 110;
  const radius = 78;
  const toPoint = (deg: number, r = radius) => {
    const rad = (deg * Math.PI) / 180;
    return { x: cx + Math.cos(rad) * r, y: cy - Math.sin(rad) * r };
  };

  const userEnd = toPoint(angle);
  const targetEnd = toPoint(target);
  const arcEnd = toPoint(angle, 30);
  const largeArc = angle > 180 ? 1 : 0;

  return (
    <div className="game-stage">
      <div className="game-banner">
        Set the teal ray to exactly <strong className="mono-num">{target}°</strong>{' '}
        {revealed ? `· Off by ${revealed.diff}°` : '(tap compass ring or nudge)'}
      </div>

      <div
        className={`prompt-card ${
          revealed ? (revealed.diff <= passThreshold ? 'prompt-card-good' : 'prompt-card-bad') : ''
        }`}
      >
        <svg
          ref={svgRef}
          viewBox="0 0 220 220"
          style={{ width: '200px', height: '200px', cursor: 'crosshair', touchAction: 'none' }}
          onPointerDown={handleDialPointer}
          onPointerMove={(e) => {
            if (e.buttons === 1) handleDialPointer(e);
          }}
          role="img"
          aria-label={`Angle compass set to ${angle} degrees, target ${target} degrees`}
        >
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="var(--bg-page)"
            stroke="var(--border-strong)"
            strokeWidth="2"
          />
          {/* Subtle cardinal ticks without numeric labels so estimation stays pure */}
          {[0, 90, 180, 270].map((d) => {
            const p1 = toPoint(d, radius - 6);
            const p2 = toPoint(d, radius);
            return (
              <line
                key={d}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke="var(--border-strong)"
                strokeWidth="1.6"
              />
            );
          })}

          {/* Swept angle wedge */}
          {angle > 0 && angle < 360 && (
            <path
              d={`M ${cx} ${cy} L ${cx + 30} ${cy} A 30 30 0 ${largeArc} 0 ${arcEnd.x.toFixed(1)} ${arcEnd.y.toFixed(1)} Z`}
              fill="#0F766E"
              fillOpacity="0.18"
            />
          )}

          {/* Baseline 0-degree ray */}
          <line
            x1={cx}
            y1={cy}
            x2={cx + radius}
            y2={cy}
            stroke="var(--text-muted)"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Revealed true target ray */}
          {revealed && (
            <line
              x1={cx}
              y1={cy}
              x2={targetEnd.x}
              y2={targetEnd.y}
              stroke="#15803D"
              strokeWidth="3.2"
              strokeDasharray="5 3"
              strokeLinecap="round"
            />
          )}

          {/* User movable ray */}
          <line
            x1={cx}
            y1={cy}
            x2={userEnd.x}
            y2={userEnd.y}
            stroke="#0F766E"
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          <circle cx={userEnd.x} cy={userEnd.y} r="7" fill="#0F766E" stroke="#FFFFFF" strokeWidth="2" />
          <circle cx={cx} cy={cy} r="5" fill="var(--text-primary)" />
        </svg>
      </div>

      <div className="angle-controls-row">
        <button type="button" className="btn btn-secondary btn-sm mono-num" onClick={() => adjustAngle(-15)}>
          −15°
        </button>
        <button type="button" className="btn btn-secondary btn-sm mono-num" onClick={() => adjustAngle(-5)}>
          −5°
        </button>
        <button type="button" className="btn btn-secondary btn-sm mono-num" onClick={() => adjustAngle(5)}>
          +5°
        </button>
        <button type="button" className="btn btn-secondary btn-sm mono-num" onClick={() => adjustAngle(15)}>
          +15°
        </button>
      </div>

      <button type="button" className="btn btn-primary btn-block" onClick={handleLock} disabled={Boolean(revealed)}>
        Lock Angle
      </button>
    </div>
  );
}

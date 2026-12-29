import { CATEGORIES, GAMES_BY_ID } from '../data/categories';
import type { DailyRecord } from '../types/brain';

interface DailyConstellationProps {
  todayRecord: DailyRecord;
}

/**
 * Editorial 6-segment orbital progress ring representing today's 6 cognitive domains.
 * Each arc lights up in its domain pigment upon completion — crisp, calm, and purposeful.
 */
export function DailyConstellation({ todayRecord }: DailyConstellationProps) {
  const total = todayRecord.workoutGameIds.length;
  const completedCount = todayRecord.completedGameIds.length;

  const size = 152;
  const cx = size / 2;
  const cy = size / 2;
  const r = 56;
  const gapDeg = 10;
  const segDeg = 360 / Math.max(1, total) - gapDeg;

  const polarToCartesian = (angleDeg: number, radius: number) => {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return {
      x: cx + radius * Math.cos(rad),
      y: cy + radius * Math.sin(rad),
    };
  };

  const describeArc = (startAngle: number, endAngle: number, radius: number) => {
    const start = polarToCartesian(endAngle, radius);
    const end = polarToCartesian(startAngle, radius);
    const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
    return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
  };

  return (
    <div
      className="daily-constellation"
      aria-label={`Daily score ${todayRecord.dailyScore}, ${completedCount} of ${total} domains completed`}
    >
      <svg viewBox={`0 0 ${size} ${size}`} className="constellation-svg" aria-hidden="true">
        {/* Subtle inner reference ring */}
        <circle cx={cx} cy={cy} r={42} fill="none" className="constellation-inner-ring" />

        {todayRecord.workoutGameIds.map((gameId, idx) => {
          const game = GAMES_BY_ID[gameId];
          const cat = CATEGORIES[game.category];
          const done = todayRecord.completedGameIds.includes(gameId);
          const start = idx * (360 / total) + gapDeg / 2;
          const end = start + segDeg;
          const mid = (start + end) / 2;
          const nodePos = polarToCartesian(mid, r + 13);

          return (
            <g key={gameId}>
              {/* Track segment */}
              <path
                d={describeArc(start, end, r)}
                fill="none"
                className="constellation-track"
                strokeWidth="9"
                strokeLinecap="round"
              />
              {/* Active pigment segment */}
              {done && (
                <path
                  d={describeArc(start, end, r)}
                  fill="none"
                  stroke={cat.color}
                  strokeWidth="9"
                  strokeLinecap="round"
                  className="constellation-arc-done"
                />
              )}
              {/* Outer satellite dot */}
              <circle
                cx={nodePos.x}
                cy={nodePos.y}
                r={done ? 3.5 : 2.2}
                fill={done ? cat.color : 'var(--border-strong)'}
              />
            </g>
          );
        })}
      </svg>

      <div className="ring-center">
        <span className="ring-label">TODAY</span>
        <span className="ring-score mono-num">{todayRecord.dailyScore}</span>
        <span className="ring-sub mono-num">
          {completedCount}/{total} done
        </span>
      </div>
    </div>
  );
}

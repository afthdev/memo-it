import { BRAIN_CATEGORY_IDS, CATEGORIES } from '../../data/categories';
import type { BrainCategoryId } from '../../types/brain';

interface BrainRadarChartProps {
  categoryScores: Record<BrainCategoryId, number>;
  totalBrainScore: number;
}

export function BrainRadarChart({ categoryScores, totalBrainScore }: BrainRadarChartProps) {
  const width = 400;
  const height = 356;
  const cx = width / 2;
  const cy = height / 2 + 4;
  const maxRadius = 100;

  const angleFor = (idx: number) => -Math.PI / 2 + (idx * 2 * Math.PI) / BRAIN_CATEGORY_IDS.length;

  const pointAt = (idx: number, ratio: number) => {
    const angle = angleFor(idx);
    return {
      x: cx + Math.cos(angle) * maxRadius * ratio,
      y: cy + Math.sin(angle) * maxRadius * ratio,
    };
  };

  const ringLevels = [0.25, 0.5, 0.75, 1];

  const polygonPoints = BRAIN_CATEGORY_IDS.map((cat, idx) => {
    const ratio = Math.max(0.06, Math.min(1, categoryScores[cat] / 1000));
    const p = pointAt(idx, ratio);
    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  }).join(' ');

  return (
    <div className="radar-wrap">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="radar-svg"
        role="img"
        aria-label={`Cognitive radar chart across ${BRAIN_CATEGORY_IDS.length} brain categories`}
      >
        <defs>
          <radialGradient id="memoRadarFill" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#1E6B52" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#3F51B5" stopOpacity="0.1" />
          </radialGradient>
        </defs>

        {/* Concentric heptagon rings */}
        {ringLevels.map((lvl) => {
          const pts = BRAIN_CATEGORY_IDS.map((_, idx) => {
            const p = pointAt(idx, lvl);
            return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
          }).join(' ');
          return (
            <polygon
              key={lvl}
              points={pts}
              fill="none"
              className="radar-ring"
            />
          );
        })}

        {/* Axis spokes */}
        {BRAIN_CATEGORY_IDS.map((cat, idx) => {
          const end = pointAt(idx, 1);
          return (
            <line
              key={`axis-${cat}`}
              x1={cx}
              y1={cy}
              x2={end.x}
              y2={end.y}
              className="radar-axis"
            />
          );
        })}

        {/* Data polygon */}
        <polygon
          points={polygonPoints}
          fill="url(#memoRadarFill)"
          stroke="var(--accent)"
          strokeWidth={2.4}
          strokeLinejoin="round"
        />

        {/* Vertex dots + category labels */}
        {BRAIN_CATEGORY_IDS.map((cat, idx) => {
          const meta = CATEGORIES[cat];
          const score = categoryScores[cat];
          const ratio = Math.max(0.06, Math.min(1, score / 1000));
          const dot = pointAt(idx, ratio);
          const labelPos = pointAt(idx, 1.35);

          return (
            <g key={`vertex-${cat}`}>
              <circle
                cx={dot.x}
                cy={dot.y}
                r={5}
                fill={meta.color}
                stroke="var(--bg-card)"
                strokeWidth={2}
              />
              <text
                x={labelPos.x}
                y={labelPos.y - 4}
                textAnchor="middle"
                className="radar-label-name"
              >
                {meta.radarLabel}
              </text>
              <text
                x={labelPos.x}
                y={labelPos.y + 12}
                textAnchor="middle"
                className="radar-label-score"
                style={{ fill: `var(--cat-${cat}-text)` }}
              >
                {score}
              </text>
            </g>
          );
        })}

        {/* Center score badge */}
        <text x={cx} y={cy - 2} textAnchor="middle" className="radar-center-val">
          {totalBrainScore}
        </text>
        <text x={cx} y={cy + 14} textAnchor="middle" className="radar-center-sub">
          INDEX
        </text>
      </svg>
    </div>
  );
}

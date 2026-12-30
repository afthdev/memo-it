import { useMemo, useState } from 'react';
import { BRAIN_CATEGORY_IDS, CATEGORIES } from '../../data/categories';
import type { TotalTrendPoint } from '../../types/brain';

interface TotalBrainScoreGraphProps {
  points: TotalTrendPoint[];
  rangeDays: 7 | 14 | 30;
  onRangeChange: (days: 7 | 14 | 30) => void;
}

export function TotalBrainScoreGraph({
  points,
  rangeDays,
  onRangeChange,
}: TotalBrainScoreGraphProps) {
  const [showCategories, setShowCategories] = useState(true);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const safeIdx =
    hoverIdx !== null && hoverIdx < points.length
      ? hoverIdx
      : Math.max(0, points.length - 1);
  const activePoint = points[safeIdx];

  const width = 680;
  const height = 244;
  const padLeft = 44;
  const padRight = 30;
  const padTop = 18;
  const padBottom = 36;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const yFor = (val: number) =>
    padTop + plotH - (Math.max(0, Math.min(1000, val)) / 1000) * plotH;
  const xFor = (idx: number) => {
    if (points.length <= 1) return padLeft + plotW / 2;
    return padLeft + (idx / (points.length - 1)) * plotW;
  };

  const hasData = points.some((p) => p.totalBrainScore > 0);

  const firstNonZero = points.find((p) => p.totalBrainScore > 0)?.totalBrainScore ?? 0;
  const latestScore = points[points.length - 1]?.totalBrainScore ?? 0;
  const delta = latestScore - firstNonZero;

  const { linePath, areaPath } = useMemo(() => {
    if (points.length === 0) return { linePath: '', areaPath: '' };
    const coords = points.map((p, idx) => ({
      x: xFor(idx),
      y: yFor(p.totalBrainScore),
    }));
    const line = coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');
    const area = `${line} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`;
    return { linePath: line, areaPath: area };
  }, [points]);

  return (
    <div className="chart-card">
      <div className="chart-header">
        <div>
          <div className="chart-title-row">
            <h3 className="chart-title">Total Brain Score Trend</h3>
            {hasData && (
              <span className={`delta-badge mono-num ${delta >= 0 ? 'delta-up' : 'delta-down'}`}>
                {delta >= 0 ? `+${delta}` : delta} pts
              </span>
            )}
          </div>
          <p className="chart-subtitle">
            Cumulative Brain Index progression with category curves
          </p>
        </div>

        <div className="chart-controls">
          <button
            type="button"
            className={`filter-pill ${showCategories ? 'filter-pill-active' : ''}`}
            aria-pressed={showCategories}
            onClick={() => setShowCategories((v) => !v)}
          >
            Category Lines
          </button>
          <div className="segmented-control" role="group" aria-label="Trend range">
            {([7, 14, 30] as const).map((days) => (
              <button
                key={days}
                type="button"
                className={`seg-btn ${rangeDays === days ? 'seg-btn-active' : ''}`}
                aria-pressed={rangeDays === days}
                onClick={() => {
                  setHoverIdx(null);
                  onRangeChange(days);
                }}
              >
                {days}D
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="chart-svg-wrap">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="chart-svg"
          role="group"
          aria-label="Total Brain Score progression chart"
        >
          <defs>
            <linearGradient id="totalBrainArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1E6B52" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#1E6B52" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {[0, 250, 500, 750, 1000].map((tick) => {
            const y = yFor(tick);
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  className="chart-grid-line"
                />
                <text x={padLeft - 8} y={y + 4} textAnchor="end" className="chart-axis-text">
                  {tick}
                </text>
              </g>
            );
          })}

          {hasData && (
            <>
              <path d={areaPath} fill="url(#totalBrainArea)" />

              {showCategories &&
                BRAIN_CATEGORY_IDS.map((cat) => {
                  const d = points
                    .map(
                      (p, idx) =>
                        `${idx === 0 ? 'M' : 'L'} ${xFor(idx).toFixed(1)} ${yFor(p.byCategory[cat]).toFixed(1)}`,
                    )
                    .join(' ');
                  return (
                    <path
                      key={cat}
                      d={d}
                      fill="none"
                      stroke={CATEGORIES[cat].color}
                      strokeWidth={1.6}
                      opacity={0.55}
                    />
                  );
                })}

              <path
                d={linePath}
                fill="none"
                stroke="var(--accent)"
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {activePoint && (
                <>
                  <line
                    x1={xFor(safeIdx)}
                    y1={padTop}
                    x2={xFor(safeIdx)}
                    y2={padTop + plotH}
                    stroke="var(--accent)"
                    strokeDasharray="4 4"
                    opacity={0.55}
                  />
                  <circle
                    cx={xFor(safeIdx)}
                    cy={yFor(activePoint.totalBrainScore)}
                    r={5.5}
                    fill="var(--accent)"
                    stroke="var(--bg-card)"
                    strokeWidth={2.2}
                  />
                </>
              )}
            </>
          )}

          {points.map((p, idx) => {
            const cx = xFor(idx);
            const step = rangeDays === 7 ? 1 : rangeDays === 14 ? 2 : 5;
            const lastIdx = points.length - 1;
            const minGapToEnd = rangeDays === 7 ? 1 : rangeDays === 14 ? 2 : 3;
            const showLabel =
              idx === 0 ||
              idx === lastIdx ||
              (idx % step === 0 && lastIdx - idx >= minGapToEnd);
            const slot = plotW / Math.max(1, points.length - 1);
            const plotLeft = padLeft;
            const plotRight = width - padRight;
            const hitX = Math.max(plotLeft, cx - slot / 2);
            const hitW = Math.max(1, Math.min(plotRight, cx + slot / 2) - hitX);
            return (
              <g key={`tot-${p.dateKey}`}>
                {showLabel && (
                  <text
                    x={cx}
                    y={height - 10}
                    textAnchor={idx === lastIdx ? 'end' : idx === 0 ? 'start' : 'middle'}
                    className={`chart-axis-text ${idx === safeIdx ? 'chart-axis-active' : ''}`}
                  >
                    {p.label}
                  </text>
                )}
                <rect
                  x={hitX}
                  y={padTop}
                  width={hitW}
                  height={plotH + padBottom}
                  fill="transparent"
                  className="chart-hit-target"
                  tabIndex={0}
                  role="button"
                  aria-label={`${p.label}: Total Brain Score ${p.totalBrainScore}`}
                  onMouseEnter={() => setHoverIdx(idx)}
                  onClick={() => setHoverIdx(idx)}
                  onFocus={() => setHoverIdx(idx)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setHoverIdx(idx);
                    }
                  }}
                />
              </g>
            );
          })}
        </svg>

        {!hasData && (
          <div className="chart-empty-overlay">
            Complete your first game to start building your Total Brain Score graph.
          </div>
        )}
      </div>

      {activePoint && (
        <div className="trend-snapshot">
          <div className="trend-snapshot-main">
            <span className="trend-date">{activePoint.label}</span>
            <strong className="mono-num">
              Total Brain Score: {activePoint.totalBrainScore}
            </strong>
          </div>
          <div className="trend-snapshot-cats">
            {BRAIN_CATEGORY_IDS.map((cat) => (
              <span key={cat} className="trend-cat-pill mono-num">
                <span
                  className="legend-dot"
                  style={{ backgroundColor: CATEGORIES[cat].color }}
                  aria-hidden="true"
                />
                {CATEGORIES[cat].shortName} {activePoint.byCategory[cat]}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

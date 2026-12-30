import { useMemo, useState } from 'react';
import { BRAIN_CATEGORY_IDS, CATEGORIES } from '../../data/categories';
import type { BrainCategoryId, DailyGraphPoint } from '../../types/brain';

interface DailyCategoryGraphProps {
  points: DailyGraphPoint[];
  rangeDays: 7 | 14 | 30;
  onRangeChange: (days: 7 | 14 | 30) => void;
}

type ChartMode = 'bars' | 'lines';

export function DailyCategoryGraph({
  points,
  rangeDays,
  onRangeChange,
}: DailyCategoryGraphProps) {
  const [mode, setMode] = useState<ChartMode>('bars');
  const [activeCategory, setActiveCategory] = useState<BrainCategoryId | 'all'>('all');

  const defaultSelectedIdx = useMemo(() => {
    for (let i = points.length - 1; i >= 0; i -= 1) {
      if (points[i].dailyScore > 0) return i;
    }
    return Math.max(0, points.length - 1);
  }, [points]);

  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const safeIdx =
    selectedIdx !== null && selectedIdx < points.length ? selectedIdx : defaultSelectedIdx;
  const selectedPoint = points[safeIdx];

  const width = 680;
  const height = 258;
  const padLeft = 44;
  const padRight = 30;
  const padTop = 18;
  const padBottom = 36;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const yForScore = (score: number) =>
    padTop + plotH - (Math.max(0, Math.min(1000, score)) / 1000) * plotH;

  const xForIndex = (idx: number) => {
    if (points.length <= 1) return padLeft + plotW / 2;
    const step = plotW / points.length;
    return padLeft + step * idx + step / 2;
  };

  const slotW = plotW / Math.max(1, points.length);
  const barGroupW = Math.min(34, slotW * 0.72);
  const hasAnyData = points.some((p) => p.dailyScore > 0);

  const visibleCategories: BrainCategoryId[] =
    activeCategory === 'all' ? BRAIN_CATEGORY_IDS : [activeCategory];

  const dailyLinePath = useMemo(() => {
    const segs: string[] = [];
    let drawing = false;
    points.forEach((p, idx) => {
      const value =
        activeCategory === 'all' ? p.dailyScore : (p.byCategory[activeCategory] ?? 0);
      if (value > 0) {
        const cmd = drawing ? 'L' : 'M';
        segs.push(`${cmd} ${xForIndex(idx).toFixed(1)} ${yForScore(value).toFixed(1)}`);
        drawing = true;
      } else {
        drawing = false;
      }
    });
    return segs.join(' ');
  }, [points, activeCategory]);

  return (
    <div className="chart-card">
      <div className="chart-header">
        <div>
          <h3 className="chart-title">Daily Score by Category</h3>
          <p className="chart-subtitle">
            Track each day&apos;s category game scores &amp; overall daily rating
          </p>
        </div>

        <div className="chart-controls">
          <div className="segmented-control" role="group" aria-label="Chart view mode">
            <button
              type="button"
              className={`seg-btn ${mode === 'bars' ? 'seg-btn-active' : ''}`}
              aria-pressed={mode === 'bars'}
              onClick={() => setMode('bars')}
            >
              Bars
            </button>
            <button
              type="button"
              className={`seg-btn ${mode === 'lines' ? 'seg-btn-active' : ''}`}
              aria-pressed={mode === 'lines'}
              onClick={() => setMode('lines')}
            >
              Lines
            </button>
          </div>

          <div className="segmented-control" role="group" aria-label="Date range">
            {([7, 14, 30] as const).map((days) => (
              <button
                key={days}
                type="button"
                className={`seg-btn ${rangeDays === days ? 'seg-btn-active' : ''}`}
                aria-pressed={rangeDays === days}
                onClick={() => {
                  setSelectedIdx(null);
                  onRangeChange(days);
                }}
              >
                {days}D
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="chart-filter-row" role="group" aria-label="Filter by category">
        <button
          type="button"
          className={`filter-pill ${activeCategory === 'all' ? 'filter-pill-active' : ''}`}
          aria-pressed={activeCategory === 'all'}
          onClick={() => setActiveCategory('all')}
        >
          All Categories
        </button>
        {BRAIN_CATEGORY_IDS.map((cat) => {
          const meta = CATEGORIES[cat];
          const active = activeCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              className={`filter-pill ${active ? 'filter-pill-active' : ''}`}
              aria-pressed={active}
              style={
                active
                  ? {
                      borderColor: meta.color,
                      backgroundColor: `${meta.color}20`,
                      color: `var(--cat-${cat}-text)`,
                    }
                  : undefined
              }
              onClick={() => setActiveCategory(active ? 'all' : cat)}
            >
              <span
                className="legend-dot"
                style={{ backgroundColor: meta.color }}
                aria-hidden="true"
              />
              {meta.name}
            </button>
          );
        })}
      </div>

      <div className="chart-svg-wrap">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="chart-svg"
          role="group"
          aria-label="Daily brain training scores by category chart"
        >
          {/* Horizontal gridlines */}
          {[0, 250, 500, 750, 1000].map((tick) => {
            const y = yForScore(tick);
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

          {/* Selected column highlight */}
          {selectedPoint && (
            <rect
              x={xForIndex(safeIdx) - slotW * 0.44}
              y={padTop}
              width={slotW * 0.88}
              height={plotH}
              rx={8}
              className="chart-selected-col"
            />
          )}

          {/* Bars mode */}
          {mode === 'bars' &&
            points.map((point, idx) => {
              const cx = xForIndex(idx);
              if (activeCategory !== 'all') {
                const score = point.byCategory[activeCategory] ?? 0;
                const barH = (score / 1000) * plotH;
                const y = padTop + plotH - barH;
                const w = Math.min(26, barGroupW);
                return (
                  <g key={point.dateKey}>
                    {score > 0 && (
                      <rect
                        x={cx - w / 2}
                        y={y}
                        width={w}
                        height={Math.max(4, barH)}
                        rx={5}
                        fill={CATEGORIES[activeCategory].color}
                        opacity={idx === safeIdx ? 1 : 0.82}
                      />
                    )}
                  </g>
                );
              }

              const activeCats = BRAIN_CATEGORY_IDS.filter((c) => (point.byCategory[c] ?? 0) > 0);
              const totalCatSum = activeCats.reduce(
                (sum, c) => sum + (point.byCategory[c] ?? 0),
                0,
              );
              const totalBarH = (point.dailyScore / 1000) * plotH;
              const barW = Math.min(24, barGroupW);
              let cursorY = padTop + plotH;

              return (
                <g key={point.dateKey}>
                  {activeCats.map((cat) => {
                    const catScore = point.byCategory[cat] ?? 0;
                    const segH = totalCatSum > 0 ? (catScore / totalCatSum) * totalBarH : 0;
                    cursorY -= segH;
                    return (
                      <rect
                        key={cat}
                        x={cx - barW / 2}
                        y={cursorY}
                        width={barW}
                        height={Math.max(1.5, segH - 1)}
                        rx={2.5}
                        fill={CATEGORIES[cat].color}
                        opacity={idx === safeIdx ? 1 : 0.84}
                      />
                    );
                  })}
                </g>
              );
            })}

          {/* Lines mode */}
          {mode === 'lines' &&
            visibleCategories.map((cat) => {
              const pathSegs: string[] = [];
              points.forEach((p, idx) => {
                const v = p.byCategory[cat] ?? 0;
                if (v > 0) {
                  pathSegs.push(
                    `${pathSegs.length === 0 ? 'M' : 'L'} ${xForIndex(idx).toFixed(1)} ${yForScore(v).toFixed(1)}`,
                  );
                }
              });
              if (pathSegs.length === 0) return null;
              return (
                <g key={cat}>
                  <path
                    d={pathSegs.join(' ')}
                    fill="none"
                    stroke={CATEGORIES[cat].color}
                    strokeWidth={activeCategory === 'all' ? 2.2 : 3}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {points.map((p, idx) => {
                    const v = p.byCategory[cat] ?? 0;
                    if (v <= 0) return null;
                    return (
                      <circle
                        key={`${cat}-${p.dateKey}`}
                        cx={xForIndex(idx)}
                        cy={yForScore(v)}
                        r={idx === safeIdx ? 5 : 3.2}
                        fill={CATEGORIES[cat].color}
                        stroke="var(--bg-card)"
                        strokeWidth={1.5}
                      />
                    );
                  })}
                </g>
              );
            })}

          {/* Daily composite overlay line in Bars mode */}
          {mode === 'bars' && dailyLinePath && (
            <path
              d={dailyLinePath}
              fill="none"
              stroke={
                activeCategory === 'all'
                  ? 'var(--text-primary)'
                  : CATEGORIES[activeCategory].color
              }
              strokeWidth={1.8}
              strokeDasharray="4 4"
              opacity={0.55}
            />
          )}

          {/* X-axis labels & keyboard-accessible hit targets */}
          {points.map((point, idx) => {
            const cx = xForIndex(idx);
            const step = rangeDays === 7 ? 1 : rangeDays === 14 ? 2 : 5;
            const lastIdx = points.length - 1;
            const minGapToEnd = rangeDays === 7 ? 1 : rangeDays === 14 ? 2 : 3;
            const showLabel =
              idx === 0 ||
              idx === lastIdx ||
              (idx % step === 0 && lastIdx - idx >= minGapToEnd);
            return (
              <g key={`hit-${point.dateKey}`}>
                {showLabel && (
                  <text
                    x={cx}
                    y={height - 10}
                    textAnchor="middle"
                    className={`chart-axis-text ${idx === safeIdx ? 'chart-axis-active' : ''}`}
                  >
                    {point.label}
                  </text>
                )}
                <rect
                  x={cx - slotW / 2}
                  y={padTop}
                  width={slotW}
                  height={plotH + padBottom}
                  fill="transparent"
                  className="chart-hit-target"
                  tabIndex={0}
                  role="button"
                  aria-label={`${point.fullDateLabel}: Daily Score ${point.dailyScore}, ${point.games.length} games`}
                  onClick={() => setSelectedIdx(idx)}
                  onMouseEnter={() => setSelectedIdx(idx)}
                  onFocus={() => setSelectedIdx(idx)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedIdx(idx);
                    }
                  }}
                />
              </g>
            );
          })}
        </svg>

        {!hasAnyData && (
          <div className="chart-empty-overlay">
            Play any game in Today&apos;s Workout to light up your daily category graph.
          </div>
        )}
      </div>

      {/* Selected Day Detail Drawer */}
      {selectedPoint && (
        <div className="day-inspector">
          <div className="day-inspector-head">
            <div>
              <span className="day-inspector-date">{selectedPoint.fullDateLabel}</span>
              <span className="day-inspector-meta">
                {selectedPoint.games.length} game{selectedPoint.games.length === 1 ? '' : 's'}{' '}
                recorded
              </span>
            </div>
            <div className="day-inspector-score">
              <span className="day-inspector-score-label">Daily Score</span>
              <strong className="mono-num">{selectedPoint.dailyScore}</strong>
            </div>
          </div>

          {selectedPoint.games.length > 0 ? (
            <div className="day-inspector-games">
              {selectedPoint.games.map((g) => {
                const cat = CATEGORIES[g.category];
                return (
                  <div key={`${g.gameId}-${g.category}`} className="day-game-chip">
                    <span
                      className="legend-dot"
                      style={{ backgroundColor: cat.color }}
                      aria-hidden="true"
                    />
                    <div className="day-game-info">
                      <span className="day-game-title">{g.title}</span>
                      <span className="day-game-cat">{cat.name}</span>
                    </div>
                    <strong
                      className="day-game-val mono-num"
                      style={{ color: `var(--cat-${g.category}-text)` }}
                    >
                      {g.score}
                    </strong>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="day-inspector-empty">No training sessions recorded on this day.</p>
          )}
        </div>
      )}
    </div>
  );
}

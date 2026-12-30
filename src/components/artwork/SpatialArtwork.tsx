import type { ReactElement } from 'react';

export type SpatialGameId =
  | 'cube-fold'
  | 'symmetry-mirror'
  | 'tangram-fit'
  | 'isometric-blocks'
  | 'paper-punch'
  | 'angle-gauge'
  | 'maze-navigator'
  | 'shadow-cast'
  | 'shape-slice'
  | 'color-gradient'
  | 'embedded-shape'
  | 'path-compass'
  | 'area-judge';

export function renderSpatialArtwork(gameId: SpatialGameId, className = ''): ReactElement {
  const cls = `game-art-svg ${className}`;
  switch (gameId) {
    case 'cube-fold':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          {[
            [68, 12, false],
            [44, 34, false],
            [68, 34, true],
            [92, 34, false],
            [116, 34, false],
            [68, 56, false],
          ].map(([x, y, star], i) => (
            <g key={i} className={star ? 'art-pulse-core' : ''}>
              <rect
                x={Number(x)}
                y={Number(y)}
                width="22"
                height="20"
                rx="4"
                fill={star ? '#0F766E' : 'var(--bg-card)'}
                stroke="#0F766E"
                strokeWidth="1.6"
                strokeDasharray={star ? undefined : '3 2'}
              />
              {star && (
                <text x={Number(x) + 11} y={Number(y) + 14} textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800">
                  ★
                </text>
              )}
            </g>
          ))}
        </svg>
      );

    case 'symmetry-mirror':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <line x1="80" y1="12" x2="80" y2="80" stroke="#0F766E" strokeWidth="2.2" strokeDasharray="4 4" />
          {[
            [44, 20], [58, 20], [58, 34], [44, 48], [58, 62],
          ].map(([x, y], i) => (
            <rect key={`l-${i}`} x={x} y={y} width="12" height="12" rx="3" fill="#0F766E" />
          ))}
          {[
            [104, 20], [90, 20], [90, 34], [104, 48], [90, 62],
          ].map(([x, y], i) => (
            <rect key={`r-${i}`} x={x} y={y} width="12" height="12" rx="3" fill="#14B8A6" className="art-pulse-tile" style={{ animationDelay: `${i * 90}ms` }} />
          ))}
        </svg>
      );

    case 'tangram-fit':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <rect x="30" y="18" width="54" height="54" rx="8" fill="var(--bg-card)" stroke="var(--border-strong)" strokeWidth="1.8" />
          <path d="M34 22 H62 V46 H48 V68 H34 Z" fill="#0F766E" />
          <path d="M64 22 H80 V68 H50 V48 H64 Z" fill="var(--bg-subtle)" stroke="#0F766E" strokeDasharray="3 2" strokeWidth="1.4" />
          <g className="art-float-slow" transform="translate(102 22)">
            <path d="M14 0 H30 V46 H0 V26 H14 Z" fill="#D97706" />
          </g>
        </svg>
      );

    case 'isometric-blocks':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          {[
            [80, 56], [62, 65], [98, 65], [80, 36],
          ].map(([x, y], idx) => (
            <g key={idx} className={idx === 3 ? 'art-float-slow' : ''}>
              <polygon points={`${x},${y - 16} ${x + 18},${y - 7} ${x},${y + 2} ${x - 18},${y - 7}`} fill="#2DD4BF" stroke="#0F766E" strokeWidth="1.2" />
              <polygon points={`${x - 18},${y - 7} ${x},${y + 2} ${x},${y + 18} ${x - 18},${y + 9}`} fill="#0F766E" />
              <polygon points={`${x + 18},${y - 7} ${x},${y + 2} ${x},${y + 18} ${x + 18},${y + 9}`} fill="#14B8A6" />
            </g>
          ))}
        </svg>
      );

    case 'paper-punch':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <rect x="46" y="14" width="68" height="64" rx="8" fill="var(--bg-card)" stroke="#0F766E" strokeWidth="2" />
          <line x1="80" y1="14" x2="80" y2="78" stroke="#0F766E" strokeWidth="1.5" strokeDasharray="4 3" />
          <line x1="46" y1="46" x2="114" y2="46" stroke="#0F766E" strokeWidth="1.5" strokeDasharray="4 3" />
          {[
            [63, 30], [97, 30], [63, 62], [97, 62],
          ].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="6.5" fill="#0F766E" className="art-pulse-tile" style={{ animationDelay: `${i * 110}ms` }} />
          ))}
        </svg>
      );

    case 'angle-gauge':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <circle cx="80" cy="52" r="32" fill="var(--bg-card)" stroke="var(--border-strong)" strokeWidth="1.8" />
          <path d="M80 52 L106 52 A26 26 0 0 0 65 30 Z" fill="#0F766E" fillOpacity="0.2" />
          <line x1="80" y1="52" x2="112" y2="52" stroke="var(--text-muted)" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="80" y1="52" x2="62" y2="26" stroke="#0F766E" strokeWidth="3" strokeLinecap="round" />
          <circle cx="62" cy="26" r="4.5" fill="#D97706" className="art-pulse-core" />
          <text x="122" y="34" fontSize="12" fontWeight="800" fill="#0F766E" fontFamily="ui-monospace, monospace">125°</text>
        </svg>
      );

    case 'maze-navigator':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <rect x="44" y="14" width="72" height="64" rx="6" fill="var(--bg-card)" stroke="var(--text-primary)" strokeWidth="2" />
          <path d="M62 14 V54 M80 34 V78 M98 14 V44 H80 M44 40 H62 M98 58 H116" stroke="var(--text-primary)" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <path d="M53 24 V66 H71 V24 H89 V66 H107" stroke="#0F766E" strokeWidth="2.6" fill="none" strokeDasharray="4 3" strokeLinecap="round" />
          <circle cx="53" cy="24" r="4.5" fill="#0F766E" className="art-pulse-core" />
          <circle cx="107" cy="66" r="5" fill="#D97706" />
        </svg>
      );

    case 'shadow-cast':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          {/* 3D prism */}
          <g transform="translate(26 10)">
            <polygon points="32,18 52,28 32,38 12,28" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.2" />
            <polygon points="12,28 32,38 32,62 12,52" fill="#0369A1" />
            <polygon points="52,28 32,38 32,62 52,52" fill="#0EA5E9" />
          </g>
          <path d="M84 46 H98 M93 41 L99 46 L93 51" fill="none" stroke="#D97706" strokeWidth="2.2" strokeLinecap="round" />
          {/* 2D orthographic blueprint */}
          <g transform="translate(106 24)">
            <rect x="0" y="0" width="14" height="14" rx="2.5" fill="#0F766E" />
            <rect x="16" y="0" width="14" height="14" rx="2.5" fill="#0F766E" />
            <rect x="0" y="16" width="14" height="14" rx="2.5" fill="#0F766E" />
            <rect x="16" y="16" width="14" height="14" rx="2.5" fill="var(--bg-subtle)" stroke="var(--border-strong)" />
            <rect x="0" y="32" width="14" height="14" rx="2.5" fill="var(--bg-subtle)" stroke="var(--border-strong)" />
            <rect x="16" y="32" width="14" height="14" rx="2.5" fill="#0F766E" />
          </g>
        </svg>
      );

    case 'shape-slice':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <path d="M72 18 L42 32 L42 60 L72 74 Z" fill="#0F766E" className="art-float-slow" />
          <path d="M88 18 L118 32 L118 60 L88 74 Z" fill="#D97706" />
          <line x1="80" y1="14" x2="80" y2="78" stroke="var(--border-strong)" strokeWidth="1.6" strokeDasharray="3 3" />
        </svg>
      );

    case 'color-gradient':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          {['#3F51B5', '#2F6FB5', '#228AB2', '#17A3AE', '#14B8A6'].map((col, i) => (
            <rect
              key={col}
              x={22 + i * 24}
              y="24"
              width="20"
              height="44"
              rx="6"
              fill={col}
              className={i === 2 ? 'art-float-slow' : ''}
            />
          ))}
          <circle cx="32" cy="46" r="3" fill="#FFFFFF" />
          <circle cx="128" cy="46" r="3" fill="#FFFFFF" />
        </svg>
      );

    case 'embedded-shape':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <g stroke="var(--border-strong)" strokeWidth="1.8" fill="none">
            <rect x="44" y="16" width="72" height="60" rx="4" />
            <line x1="44" y1="16" x2="116" y2="76" />
            <line x1="116" y1="16" x2="44" y2="76" />
            <line x1="80" y1="16" x2="80" y2="76" />
          </g>
          <polygon points="80,16 116,46 80,76 44,46" fill="none" stroke="#0F766E" strokeWidth="3.2" strokeLinejoin="round" className="art-pulse-core" />
        </svg>
      );

    case 'path-compass':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <circle cx="80" cy="46" r="32" fill="var(--bg-card)" stroke="#0F766E" strokeWidth="2" />
          <polygon points="80,20 88,46 80,41 72,46" fill="#0F766E" className="art-float-slow" />
          <polygon points="80,72 88,46 80,51 72,46" fill="var(--border-strong)" />
          <circle cx="80" cy="46" r="4" fill="#D97706" />
          <text x="80" y="14" textAnchor="middle" fontSize="9" fontWeight="800" fill="#0F766E">N</text>
        </svg>
      );

    case 'area-judge':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <rect x="26" y="24" width="44" height="44" rx="5" fill="#0F766E" fillOpacity="0.88" />
          <polygon points="112,20 138,68 86,68" fill="#D97706" fillOpacity="0.9" className="art-float-slow" />
          <text x="80" y="51" textAnchor="middle" fontSize="13" fontWeight="800" fill="var(--text-muted)">?</text>
        </svg>
      );
  }
}

import type { ReactElement } from 'react';

export type AlmanacGameId =
  | 'almanac-kings'
  | 'almanac-mambo'
  | 'almanac-tower'
  | 'almanac-shikaku'
  | 'almanac-lits'
  | 'almanac-mosaic'
  | 'almanac-pipes'
  | 'almanac-sets'
  | 'almanac-kami'
  | 'almanac-plates'
  | 'almanac-bridges'
  | 'almanac-atoms'
  | 'almanac-snap';

export function renderAlmanacArtwork(gameId: AlmanacGameId, className = ''): ReactElement {
  const cls = `game-art-svg ${className}`;
  switch (gameId) {
    case 'almanac-kings':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <g transform="translate(42 12)">
            <rect x="0" y="0" width="38" height="34" rx="5" fill="#3F51B5" fillOpacity="0.22" stroke="#0369A1" strokeWidth="1.6" />
            <rect x="38" y="0" width="38" height="34" rx="5" fill="#D97706" fillOpacity="0.22" stroke="#0369A1" strokeWidth="1.6" />
            <rect x="0" y="34" width="38" height="34" rx="5" fill="#15803D" fillOpacity="0.22" stroke="#0369A1" strokeWidth="1.6" />
            <rect x="38" y="34" width="38" height="34" rx="5" fill="#DB2777" fillOpacity="0.22" stroke="#0369A1" strokeWidth="1.6" />
            <text x="19" y="23" textAnchor="middle" fill="#0369A1" fontSize="18" className="art-pulse-core">♛</text>
            <text x="57" y="57" textAnchor="middle" fill="#0369A1" fontSize="18" className="art-pulse-core">♛</text>
            <text x="57" y="22" textAnchor="middle" fill="var(--text-muted)" fontSize="13" fontWeight="700">×</text>
            <text x="19" y="56" textAnchor="middle" fill="var(--text-muted)" fontSize="13" fontWeight="700">×</text>
          </g>
        </svg>
      );

    case 'almanac-mambo':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <g transform="translate(36 16)">
            <rect x="0" y="0" width="28" height="28" rx="6" fill="var(--bg-card)" stroke="#0369A1" strokeWidth="1.6" />
            <circle cx="14" cy="14" r="7" fill="#D97706" />
            <rect x="30" y="0" width="28" height="28" rx="6" fill="var(--bg-card)" stroke="#0369A1" strokeWidth="1.6" />
            <circle cx="44" cy="14" r="7" fill="#D97706" />
            <rect x="60" y="0" width="28" height="28" rx="6" fill="var(--bg-card)" stroke="#0369A1" strokeWidth="1.6" />
            <circle cx="74" cy="14" r="7" fill="#0369A1" />
            <rect x="0" y="32" width="28" height="28" rx="6" fill="var(--bg-card)" stroke="#0369A1" strokeWidth="1.6" />
            <circle cx="14" cy="46" r="7" fill="#0369A1" />
            <rect x="30" y="32" width="28" height="28" rx="6" fill="var(--bg-card)" stroke="#0369A1" strokeWidth="1.6" />
            <circle cx="44" cy="46" r="7" fill="#0369A1" />
            <rect x="60" y="32" width="28" height="28" rx="6" fill="var(--bg-card)" stroke="#0369A1" strokeWidth="1.6" />
            <circle cx="74" cy="46" r="7" fill="#D97706" />
            <circle cx="29" cy="14" r="7" fill="#181715" className="art-pulse-core" />
            <text x="29" y="17.5" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="900">=</text>
            <circle cx="59" cy="46" r="7" fill="#181715" />
            <text x="59" y="49.5" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="900">×</text>
          </g>
        </svg>
      );

    case 'almanac-tower':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <rect x="36" y="12" width="88" height="68" rx="10" fill="var(--bg-card)" stroke="#0369A1" strokeWidth="1.8" />
          {[
            { y: 24, cols: ['#3F51B5', '#DB2777', '#15803D', '#D97706'], exact: 4 },
            { y: 46, cols: ['#3F51B5', '#D97706', '#15803D', '#0369A1'], exact: 2 },
            { y: 66, cols: ['#7E22CE', '#DB2777', '#0369A1', '#D97706'], exact: 1 },
          ].map((row, rIdx) => (
            <g key={rIdx}>
              {row.cols.map((c, i) => (
                <circle key={i} cx={50 + i * 16} cy={row.y} r="5.5" fill={c} />
              ))}
              <circle cx="114" cy={row.y} r="3.5" fill={row.exact >= 2 ? '#15803D' : '#D97706'} />
            </g>
          ))}
        </svg>
      );

    case 'almanac-shikaku':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <g transform="translate(38 14)">
            <rect x="0" y="0" width="52" height="28" rx="5" fill="#0F766E" fillOpacity="0.22" stroke="#0F766E" strokeWidth="2" />
            <text x="26" y="19" textAnchor="middle" fill="var(--cat-spatial-text)" fontSize="13" fontWeight="800" fontFamily="ui-monospace, monospace">4</text>
            <rect x="56" y="0" width="28" height="64" rx="5" fill="#3F51B5" fillOpacity="0.22" stroke="#3F51B5" strokeWidth="2" />
            <text x="70" y="37" textAnchor="middle" fill="#3F51B5" fontSize="13" fontWeight="800" fontFamily="ui-monospace, monospace">3</text>
            <rect x="0" y="32" width="52" height="32" rx="5" fill="#D97706" fillOpacity="0.22" stroke="#D97706" strokeWidth="2" className="art-float-slow" />
            <text x="26" y="53" textAnchor="middle" fill="#D97706" fontSize="13" fontWeight="800" fontFamily="ui-monospace, monospace">6</text>
          </g>
        </svg>
      );

    case 'almanac-lits':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <g transform="translate(40 12)">
            {/* L tetromino */}
            <rect x="0" y="0" width="18" height="18" rx="3" fill="#0369A1" />
            <rect x="0" y="20" width="18" height="18" rx="3" fill="#0369A1" />
            <rect x="0" y="40" width="18" height="18" rx="3" fill="#0369A1" />
            <rect x="20" y="40" width="18" height="18" rx="3" fill="#0369A1" />
            {/* T tetromino touching */}
            <g className="art-float-slow">
              <rect x="40" y="20" width="18" height="18" rx="3" fill="#0EA5E9" />
              <rect x="60" y="20" width="18" height="18" rx="3" fill="#0EA5E9" />
              <rect x="40" y="40" width="18" height="18" rx="3" fill="#0EA5E9" />
              <rect x="40" y="0" width="18" height="18" rx="3" fill="#0EA5E9" />
            </g>
            <text x="9" y="53" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="900">L</text>
            <text x="49" y="33" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="900">T</text>
          </g>
        </svg>
      );

    case 'almanac-mosaic':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <g transform="translate(41 11)">
            {[
              [0, 0, false, '2'], [1, 0, true, '4'], [2, 0, false, '2'],
              [0, 1, true, '4'], [1, 1, true, '5'], [2, 1, true, '4'],
              [0, 2, false, '2'], [1, 2, true, '4'], [2, 2, false, '2'],
            ].map(([c, r, lit, lbl], idx) => {
              const x = Number(c) * 26;
              const y = Number(r) * 24;
              return (
                <g key={idx}>
                  <rect
                    x={x}
                    y={y}
                    width="22"
                    height="20"
                    rx="4"
                    fill={lit ? '#0369A1' : 'var(--bg-card)'}
                    stroke="#0369A1"
                    strokeWidth="1.4"
                  />
                  <text
                    x={x + 11}
                    y={y + 14}
                    textAnchor="middle"
                    fill={lit ? '#FFFFFF' : 'var(--text-primary)'}
                    fontSize="10"
                    fontWeight="800"
                    fontFamily="ui-monospace, monospace"
                  >
                    {String(lbl)}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      );

    case 'almanac-pipes':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <polyline points="34,26 80,26 80,66 126,66" fill="none" stroke="#0F766E" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
          <polyline points="34,66 56,66 56,46 126,46 126,26" fill="none" stroke="#DB2777" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" opacity="0.88" />
          <circle cx="34" cy="26" r="8" fill="#0F766E" stroke="#FFFFFF" strokeWidth="2" />
          <circle cx="126" cy="66" r="8" fill="#0F766E" stroke="#FFFFFF" strokeWidth="2" className="art-pulse-core" />
          <circle cx="34" cy="66" r="8" fill="#DB2777" stroke="#FFFFFF" strokeWidth="2" />
          <circle cx="126" cy="26" r="8" fill="#DB2777" stroke="#FFFFFF" strokeWidth="2" />
        </svg>
      );

    case 'almanac-sets':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <rect x="20" y="20" width="36" height="52" rx="7" fill="var(--bg-card)" stroke="#3F51B5" strokeWidth="1.8" />
          <polygon points="38,34 48,46 38,58 28,46" fill="#3F51B5" />
          <rect x="62" y="16" width="36" height="56" rx="7" fill="var(--bg-card)" stroke="#DB2777" strokeWidth="2" className="art-float-slow" />
          <rect x="71" y="34" width="18" height="10" rx="5" fill="#DB2777" fillOpacity="0.35" stroke="#DB2777" strokeWidth="2" />
          <rect x="71" y="48" width="18" height="10" rx="5" fill="#DB2777" fillOpacity="0.35" stroke="#DB2777" strokeWidth="2" />
          <rect x="104" y="20" width="36" height="52" rx="7" fill="var(--bg-card)" stroke="#15803D" strokeWidth="1.8" />
          <circle cx="122" cy="34" r="5" fill="none" stroke="#15803D" strokeWidth="2.2" />
          <circle cx="122" cy="46" r="5" fill="none" stroke="#15803D" strokeWidth="2.2" />
          <circle cx="122" cy="58" r="5" fill="none" stroke="#15803D" strokeWidth="2.2" />
        </svg>
      );

    case 'almanac-kami':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <g transform="translate(32 14)">
            <polygon points="0,0 48,0 24,32" fill="#3F51B5" />
            <polygon points="48,0 96,0 72,32" fill="#D97706" />
            <polygon points="48,0 72,32 24,32" fill="#15803D" className="art-pulse-core" />
            <polygon points="0,0 24,32 0,64" fill="#DB2777" />
            <polygon points="24,32 72,32 48,64" fill="#0F766E" />
            <polygon points="72,32 96,0 96,64" fill="#3F51B5" />
            <polygon points="0,64 24,32 48,64" fill="#D97706" />
            <polygon points="48,64 72,32 96,64" fill="#DB2777" />
          </g>
        </svg>
      );

    case 'almanac-plates':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <rect x="34" y="16" width="44" height="28" rx="6" fill="#0F766E" fillOpacity="0.25" stroke="#0F766E" strokeWidth="2" />
          <rect x="78" y="16" width="48" height="28" rx="6" fill="#3F51B5" fillOpacity="0.24" stroke="#3F51B5" strokeWidth="2" />
          <rect x="34" y="44" width="48" height="32" rx="6" fill="#D97706" fillOpacity="0.24" stroke="#D97706" strokeWidth="2" />
          <rect x="82" y="44" width="44" height="32" rx="6" fill="#DB2777" fillOpacity="0.24" stroke="#DB2777" strokeWidth="2" />
          <circle cx="56" cy="30" r="5" fill="#0F766E" stroke="#FFFFFF" strokeWidth="2" />
          <circle cx="102" cy="30" r="5" fill="#3F51B5" stroke="#FFFFFF" strokeWidth="2" />
          <circle cx="58" cy="60" r="5" fill="#D97706" stroke="#FFFFFF" strokeWidth="2" />
          <circle cx="104" cy="60" r="5" fill="#DB2777" stroke="#FFFFFF" strokeWidth="2" className="art-pulse-core" />
        </svg>
      );

    case 'almanac-bridges':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <line x1="42" y1="26" x2="118" y2="26" stroke="#0369A1" strokeWidth="2.8" />
          <line x1="42" y1="32" x2="118" y2="32" stroke="#0369A1" strokeWidth="2.8" />
          <line x1="42" y1="29" x2="42" y2="66" stroke="#0369A1" strokeWidth="3.2" />
          <line x1="118" y1="29" x2="118" y2="66" stroke="#0369A1" strokeWidth="3.2" />
          <line x1="42" y1="66" x2="118" y2="66" stroke="#0369A1" strokeWidth="3.2" />
          {[
            { x: 42, y: 29, n: '3' },
            { x: 118, y: 29, n: '3' },
            { x: 42, y: 66, n: '2' },
            { x: 118, y: 66, n: '2' },
          ].map((isl, i) => (
            <g key={i}>
              <circle cx={isl.x} cy={isl.y} r="12" fill={i === 0 ? '#15803D' : 'var(--bg-card)'} stroke="#0369A1" strokeWidth="2.2" />
              <text x={isl.x} y={isl.y + 4} textAnchor="middle" fill={i === 0 ? '#FFFFFF' : 'var(--text-primary)'} fontSize="11" fontWeight="800" fontFamily="ui-monospace, monospace">{isl.n}</text>
            </g>
          ))}
        </svg>
      );

    case 'almanac-atoms':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <line x1="50" y1="30" x2="110" y2="30" stroke="#7E22CE" strokeWidth="2.5" />
          <line x1="50" y1="36" x2="110" y2="36" stroke="#7E22CE" strokeWidth="2.5" />
          <line x1="50" y1="33" x2="80" y2="68" stroke="#7E22CE" strokeWidth="3" />
          <line x1="110" y1="33" x2="80" y2="68" stroke="#7E22CE" strokeWidth="3" />
          <circle cx="50" cy="33" r="13" fill="var(--bg-card)" stroke="#7E22CE" strokeWidth="2.2" />
          <text x="50" y="37" textAnchor="middle" fill="#7E22CE" fontSize="10.5" fontWeight="900">N·3</text>
          <circle cx="110" cy="33" r="13" fill="var(--bg-card)" stroke="#7E22CE" strokeWidth="2.2" />
          <text x="110" y="37" textAnchor="middle" fill="#7E22CE" fontSize="10.5" fontWeight="900">N·3</text>
          <circle cx="80" cy="68" r="13" fill="#15803D" className="art-pulse-core" />
          <text x="80" y="72" textAnchor="middle" fill="#FFFFFF" fontSize="10.5" fontWeight="900">O·2</text>
        </svg>
      );

    case 'almanac-snap':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <rect x="26" y="20" width="44" height="52" rx="9" fill="var(--bg-card)" stroke="#15803D" strokeWidth="2" />
          <rect x="34" y="28" width="12" height="12" rx="2.5" fill="#15803D" />
          <rect x="50" y="44" width="12" height="12" rx="2.5" fill="#D97706" />
          <path d="M74 46 H86 M82 41 L87 46 L82 51" fill="none" stroke="#15803D" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <g className="art-float-slow">
            <rect x="90" y="20" width="44" height="52" rx="9" fill="var(--bg-card)" stroke="#15803D" strokeWidth="2" />
            <rect x="114" y="28" width="12" height="12" rx="2.5" fill="#15803D" />
            <rect x="98" y="44" width="12" height="12" rx="2.5" fill="#D97706" />
          </g>
        </svg>
      );
  }
}

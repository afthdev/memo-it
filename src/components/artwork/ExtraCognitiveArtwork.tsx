import type { ReactElement } from 'react';

export type ExtraCognitiveGameId =
  | 'word-recall'
  | 'color-grid-memory'
  | 'story-order'
  | 'missing-tile'
  | 'dual-position'
  | 'face-name-match'
  | 'prime-hunter'
  | 'equation-builder'
  | 'roman-numerals'
  | 'ratio-scale'
  | 'clock-math'
  | 'change-blink'
  | 'count-glimpse'
  | 'number-cancel'
  | 'split-watch'
  | 'trail-switch'
  | 'lights-flip'
  | 'scale-deduce'
  | 'knights-knaves'
  | 'mini-sudoku'
  | 'order-clues'
  | 'set-finder'
  | 'parity-dash'
  | 'stop-zone'
  | 'quick-category'
  | 'key-sprint'
  | 'size-clash'
  | 'prefix-forge'
  | 'rhyme-rush'
  | 'idiom-decode'
  | 'letter-drop'
  | 'word-ladder';

export function renderExtraCognitiveArtwork(
  gameId: ExtraCognitiveGameId,
  className = '',
): ReactElement {
  const cls = `game-art-svg ${className}`;
  switch (gameId) {
    // MEMORY (+6)
    case 'word-recall':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <rect x="26" y="18" width="108" height="24" rx="6" fill="#3F51B5" />
          <text x="80" y="34" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800">LANTERN</text>
          <rect x="34" y="48" width="92" height="22" rx="6" fill="var(--bg-card)" stroke="#3F51B5" strokeWidth="1.6" />
          <text x="80" y="63" textAnchor="middle" fill="var(--text-primary)" fontSize="10" fontWeight="700">QUARTZ · PRISM</text>
        </svg>
      );

    case 'color-grid-memory':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          {[
            [46, 16, '#3F51B5'], [70, 16, '#D97706'], [94, 16, '#15803D'],
            [46, 40, '#DC2626'], [70, 40, '#3F51B5'], [94, 40, '#D97706'],
            [46, 64, '#15803D'], [70, 64, '#DC2626'], [94, 64, '#3F51B5'],
          ].map(([x, y, col], i) => (
            <rect key={i} x={Number(x)} y={Number(y)} width="20" height="18" rx="4" fill={String(col)} className={i % 4 === 0 ? 'art-pulse-tile' : ''} />
          ))}
        </svg>
      );

    case 'story-order':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <line x1="28" y1="46" x2="132" y2="46" stroke="#3F51B5" strokeWidth="2.4" strokeDasharray="4 3" />
          {[36, 80, 124].map((cx, i) => (
            <g key={cx} className={i === 1 ? 'art-float-slow' : ''}>
              <circle cx={cx} cy="46" r="15" fill={i === 1 ? '#3F51B5' : 'var(--bg-card)'} stroke="#3F51B5" strokeWidth="2" />
              <text x={cx} y="51" textAnchor="middle" fill={i === 1 ? '#FFFFFF' : '#3F51B5'} fontSize="13" fontWeight="800">{i + 1}</text>
            </g>
          ))}
        </svg>
      );

    case 'missing-tile':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <rect x="26" y="24" width="28" height="44" rx="7" fill="var(--bg-card)" stroke="#3F51B5" strokeWidth="1.8" />
          <rect x="66" y="24" width="28" height="44" rx="7" fill="var(--bg-subtle)" stroke="#3F51B5" strokeWidth="1.8" strokeDasharray="4 3" className="art-pulse-core" />
          <rect x="106" y="24" width="28" height="44" rx="7" fill="var(--bg-card)" stroke="#3F51B5" strokeWidth="1.8" />
          <text x="40" y="51" textAnchor="middle" fill="#3F51B5" fontSize="15">★</text>
          <text x="80" y="51" textAnchor="middle" fill="#3F51B5" fontSize="15" fontWeight="800">?</text>
          <text x="120" y="51" textAnchor="middle" fill="#D97706" fontSize="15">◆</text>
        </svg>
      );

    case 'dual-position':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <rect x="44" y="16" width="72" height="60" rx="8" fill="var(--bg-card)" stroke="#3F51B5" strokeWidth="2" />
          <rect x="52" y="24" width="26" height="20" rx="4" fill="#3F51B5" className="art-pulse-core" />
          <text x="65" y="38" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="800">K</text>
          <rect x="82" y="48" width="26" height="20" rx="4" fill="#3F51B5" fillOpacity="0.22" />
          <text x="95" y="62" textAnchor="middle" fill="#3F51B5" fontSize="12" fontWeight="800">K</text>
        </svg>
      );

    case 'face-name-match':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <circle cx="54" cy="40" r="18" fill="#3F51B5" fillOpacity="0.18" stroke="#3F51B5" strokeWidth="2" />
          <circle cx="54" cy="36" r="6" fill="#3F51B5" />
          <path d="M43 52 Q54 42 65 52" fill="#3F51B5" />
          <rect x="84" y="28" width="52" height="14" rx="4" fill="#3F51B5" />
          <rect x="84" y="48" width="40" height="10" rx="4" fill="var(--border-strong)" />
        </svg>
      );

    // MATH (+5)
    case 'prime-hunter':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <polygon points="80,14 114,46 80,78 46,46" fill="#D97706" fillOpacity="0.18" stroke="#D97706" strokeWidth="2.2" />
          <text x="80" y="52" textAnchor="middle" fill="#D97706" fontSize="19" fontWeight="900" fontFamily="ui-monospace, monospace">37</text>
        </svg>
      );

    case 'equation-builder':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <rect x="20" y="30" width="28" height="32" rx="6" fill="var(--bg-card)" stroke="#D97706" strokeWidth="2" />
          <text x="34" y="51" textAnchor="middle" fill="var(--text-primary)" fontSize="15" fontWeight="800">6</text>
          <circle cx="64" cy="46" r="11" fill="#D97706" className="art-pulse-core" />
          <text x="64" y="51" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontWeight="800">×</text>
          <rect x="80" y="30" width="28" height="32" rx="6" fill="var(--bg-card)" stroke="#D97706" strokeWidth="2" />
          <text x="94" y="51" textAnchor="middle" fill="var(--text-primary)" fontSize="15" fontWeight="800">4</text>
          <text x="128" y="51" textAnchor="middle" fill="#D97706" fontSize="14" fontWeight="900">=24</text>
        </svg>
      );

    case 'roman-numerals':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <rect x="28" y="20" width="104" height="52" rx="10" fill="var(--bg-card)" stroke="#D97706" strokeWidth="2" />
          <text x="80" y="54" textAnchor="middle" fill="#D97706" fontSize="24" fontWeight="800" fontFamily="Georgia, serif">XLIV</text>
        </svg>
      );

    case 'ratio-scale':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <rect x="24" y="26" width="44" height="16" rx="5" fill="#D97706" />
          <rect x="72" y="26" width="64" height="16" rx="5" fill="#3F51B5" />
          <text x="80" y="66" textAnchor="middle" fill="var(--text-primary)" fontSize="15" fontWeight="800" fontFamily="ui-monospace, monospace">3 : 5 = 9 : ?</text>
        </svg>
      );

    case 'clock-math':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <circle cx="80" cy="46" r="30" fill="var(--bg-card)" stroke="#D97706" strokeWidth="2.4" />
          <line x1="80" y1="46" x2="80" y2="26" stroke="var(--text-primary)" strokeWidth="3" strokeLinecap="round" />
          <line x1="80" y1="46" x2="98" y2="52" stroke="#D97706" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="80" cy="46" r="3.5" fill="#D97706" />
        </svg>
      );

    // FOCUS (+5)
    case 'change-blink':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <rect x="24" y="22" width="48" height="48" rx="8" fill="var(--bg-card)" stroke="#15803D" strokeWidth="1.8" />
          <rect x="88" y="22" width="48" height="48" rx="8" fill="var(--bg-card)" stroke="#15803D" strokeWidth="1.8" />
          <circle cx="48" cy="46" r="10" fill="#15803D" />
          <polygon points="112,35 123,56 101,56" fill="#D97706" className="art-pulse-core" />
        </svg>
      );

    case 'count-glimpse':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <circle cx="48" cy="34" r="8" fill="#15803D" />
          <circle cx="82" cy="58" r="8" fill="#15803D" className="art-pulse-tile" />
          <circle cx="112" cy="34" r="8" fill="#15803D" />
          <rect x="64" y="24" width="14" height="14" rx="2" fill="var(--border-strong)" />
          <polygon points="48,54 58,72 38,72" fill="#D97706" opacity="0.7" />
        </svg>
      );

    case 'number-cancel':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          {['d', 'p', 'd'].map((ch, i) => (
            <g key={i} transform={`translate(${32 + i * 36} 22)`}>
              <rect x="0" y="0" width="28" height="48" rx="7" fill={i === 0 ? '#15803D' : 'var(--bg-card)'} stroke="#15803D" strokeWidth="1.8" />
              <text x="14" y="16" textAnchor="middle" fill={i === 0 ? '#FFFFFF' : '#15803D'} fontSize="10">{i === 1 ? '•' : '••'}</text>
              <text x="14" y="36" textAnchor="middle" fill={i === 0 ? '#FFFFFF' : 'var(--text-primary)'} fontSize="16" fontWeight="800">{ch}</text>
            </g>
          ))}
        </svg>
      );

    case 'split-watch':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <rect x="24" y="22" width="48" height="48" rx="9" fill="var(--bg-card)" stroke="#15803D" strokeWidth="2" />
          <text x="48" y="53" textAnchor="middle" fill="#15803D" fontSize="22">★</text>
          <rect x="88" y="22" width="48" height="48" rx="9" fill="var(--bg-card)" stroke="#3F51B5" strokeWidth="2" />
          <text x="112" y="53" textAnchor="middle" fill="#3F51B5" fontSize="20" fontWeight="800">8</text>
          <line x1="80" y1="18" x2="80" y2="74" stroke="var(--border-strong)" strokeDasharray="3 3" strokeWidth="1.6" />
        </svg>
      );

    case 'trail-switch':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <polyline points="34,58 64,30 96,58 126,30" fill="none" stroke="#15803D" strokeWidth="2.4" />
          {[
            [34, 58, '1', '#3F51B5'], [64, 30, 'A', '#15803D'], [96, 58, '2', '#3F51B5'], [126, 30, 'B', '#15803D'],
          ].map(([x, y, lbl, col]) => (
            <g key={String(lbl)}>
              <circle cx={Number(x)} cy={Number(y)} r="12" fill={String(col)} />
              <text x={Number(x)} y={Number(y) + 4} textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800">{lbl}</text>
            </g>
          ))}
        </svg>
      );

    // LOGIC (+6)
    case 'lights-flip':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          {[
            [68, 16, true], [44, 38, true], [68, 38, true], [92, 38, true], [68, 60, true],
            [44, 16, false], [92, 16, false], [44, 60, false], [92, 60, false],
          ].map(([x, y, lit], i) => (
            <rect
              key={i}
              x={Number(x)}
              y={Number(y)}
              width="20"
              height="18"
              rx="4"
              fill={lit ? '#0369A1' : 'var(--bg-subtle)'}
              stroke="#0369A1"
              strokeWidth="1.2"
              className={lit && i === 2 ? 'art-pulse-core' : ''}
            />
          ))}
        </svg>
      );

    case 'scale-deduce':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <line x1="36" y1="54" x2="124" y2="54" stroke="#0369A1" strokeWidth="3" strokeLinecap="round" className="art-balance-rock" />
          <polygon points="80,54 70,74 90,74" fill="#0369A1" />
          <circle cx="52" cy="40" r="9" fill="#0369A1" />
          <rect x="98" y="31" width="18" height="18" rx="3" fill="#D97706" />
        </svg>
      );

    case 'knights-knaves':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <rect x="24" y="20" width="48" height="50" rx="10" fill="#15803D" fillOpacity="0.18" stroke="#15803D" strokeWidth="2" />
          <text x="48" y="51" textAnchor="middle" fill="#15803D" fontSize="18" fontWeight="900">✓</text>
          <rect x="88" y="20" width="48" height="50" rx="10" fill="#DC2626" fillOpacity="0.15" stroke="#DC2626" strokeWidth="2" />
          <text x="112" y="51" textAnchor="middle" fill="#DC2626" fontSize="18" fontWeight="900">✕</text>
        </svg>
      );

    case 'mini-sudoku':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <rect x="44" y="14" width="72" height="64" rx="7" fill="var(--bg-card)" stroke="#0369A1" strokeWidth="2" />
          <line x1="80" y1="14" x2="80" y2="78" stroke="#0369A1" strokeWidth="2" />
          <line x1="44" y1="46" x2="116" y2="46" stroke="#0369A1" strokeWidth="2" />
          <text x="62" y="35" textAnchor="middle" fill="#0369A1" fontSize="13" fontWeight="800">1 2</text>
          <text x="98" y="35" textAnchor="middle" fill="var(--text-muted)" fontSize="13" fontWeight="800">3 ?</text>
          <text x="62" y="66" textAnchor="middle" fill="var(--text-muted)" fontSize="13" fontWeight="800">4 3</text>
          <text x="98" y="66" textAnchor="middle" fill="#0369A1" fontSize="13" fontWeight="800">2 1</text>
        </svg>
      );

    case 'order-clues':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <rect x="30" y="48" width="28" height="28" rx="4" fill="#0369A1" fillOpacity="0.6" />
          <rect x="66" y="24" width="28" height="52" rx="4" fill="#0369A1" className="art-float-slow" />
          <rect x="102" y="58" width="28" height="18" rx="4" fill="#0369A1" fillOpacity="0.35" />
          <text x="80" y="44" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="900">1</text>
          <text x="44" y="66" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="800">2</text>
          <text x="116" y="71" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800">3</text>
        </svg>
      );

    case 'set-finder':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          {[28, 66, 104].map((x, i) => (
            <g key={x}>
              <rect x={x} y="20" width="28" height="52" rx="6" fill="var(--bg-card)" stroke="#0369A1" strokeWidth="1.8" />
              <text x={x + 14} y="51" textAnchor="middle" fill={['#0369A1', '#D97706', '#15803D'][i]} fontSize="14">
                {['●', '◆◆', '▲▲'][i]}
              </text>
            </g>
          ))}
        </svg>
      );

    // SPEED (+5)
    case 'parity-dash':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <rect x="20" y="28" width="38" height="36" rx="8" fill="#DC2626" fillOpacity="0.18" stroke="#DC2626" strokeWidth="1.8" />
          <text x="39" y="50" textAnchor="middle" fill="#DC2626" fontSize="10" fontWeight="800">ODD</text>
          <rect x="102" y="28" width="38" height="36" rx="8" fill="#15803D" fillOpacity="0.18" stroke="#15803D" strokeWidth="1.8" />
          <text x="121" y="50" textAnchor="middle" fill="#15803D" fontSize="10" fontWeight="800">EVEN</text>
          <text x="80" y="54" textAnchor="middle" fill="var(--text-primary)" fontSize="22" fontWeight="900" fontFamily="ui-monospace, monospace">47</text>
        </svg>
      );

    case 'stop-zone':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <rect x="20" y="38" width="120" height="16" rx="8" fill="var(--bg-subtle)" stroke="var(--border-strong)" />
          <rect x="64" y="38" width="32" height="16" rx="4" fill="#15803D" />
          <rect x="78" y="26" width="5" height="40" rx="2.5" fill="#DC2626" className="art-balance-rock" />
        </svg>
      );

    case 'quick-category':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <path d="M52 46 H26 M33 39 L25 46 L33 53" fill="none" stroke="#DC2626" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M108 46 H134 M127 39 L135 46 L127 53" fill="none" stroke="#3F51B5" strokeWidth="2.6" strokeLinecap="round" />
          <rect x="56" y="26" width="48" height="40" rx="8" fill="var(--bg-card)" stroke="#DC2626" strokeWidth="2" />
          <circle cx="80" cy="46" r="8" fill="#DC2626" className="art-pulse-core" />
        </svg>
      );

    case 'key-sprint':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          {[
            [24, '#DC2626', '●'], [54, '#D97706', '▲'], [84, '#3F51B5', '■'], [114, '#15803D', '◆'],
          ].map(([x, col, sym], i) => (
            <g key={i} className={i === 0 ? 'art-pulse-core' : ''}>
              <rect x={Number(x)} y="28" width="24" height="36" rx="6" fill={i === 0 ? String(col) : 'var(--bg-card)'} stroke={String(col)} strokeWidth="1.8" />
              <text x={Number(x) + 12} y="51" textAnchor="middle" fill={i === 0 ? '#FFFFFF' : String(col)} fontSize="14">{sym}</text>
            </g>
          ))}
        </svg>
      );

    case 'size-clash':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <text x="52" y="62" textAnchor="middle" fill="#DC2626" fontSize="38" fontWeight="900" fontFamily="ui-monospace, monospace">3</text>
          <text x="108" y="52" textAnchor="middle" fill="#3F51B5" fontSize="17" fontWeight="900" fontFamily="ui-monospace, monospace">9</text>
        </svg>
      );

    // LANGUAGE (+5)
    case 'prefix-forge':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <rect x="24" y="30" width="38" height="32" rx="7" fill="#7E22CE" />
          <text x="43" y="51" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="800">IN-</text>
          <rect x="68" y="30" width="68" height="32" rx="7" fill="var(--bg-card)" stroke="#7E22CE" strokeWidth="2" />
          <text x="102" y="51" textAnchor="middle" fill="var(--text-primary)" fontSize="12" fontWeight="800">VISIBLE</text>
        </svg>
      );

    case 'rhyme-rush':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <circle cx="80" cy="46" r="24" fill="none" stroke="#7E22CE" strokeOpacity="0.25" strokeWidth="2" className="art-sonar-ring" />
          <circle cx="80" cy="46" r="16" fill="#7E22CE" />
          <text x="80" y="51" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontWeight="800">♫</text>
        </svg>
      );

    case 'idiom-decode':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <rect x="30" y="20" width="100" height="48" rx="12" fill="var(--bg-card)" stroke="#7E22CE" strokeWidth="2" />
          <polygon points="56,68 48,79 68,68" fill="#7E22CE" />
          <text x="80" y="50" textAnchor="middle" fill="#7E22CE" fontSize="19" fontWeight="800" fontFamily="Georgia, serif">&ldquo;…&rdquo;</text>
        </svg>
      );

    case 'letter-drop':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          {['Q', 'U', '_', 'R', 'T', 'Z'].map((ch, i) => (
            <g key={i} transform={`translate(${18 + i * 21} 30)`}>
              <rect x="0" y="0" width="18" height="30" rx="4" fill={ch === '_' ? '#7E22CE' : 'var(--bg-card)'} stroke="#7E22CE" strokeWidth="1.4" />
              <text x="9" y="20" textAnchor="middle" fill={ch === '_' ? '#FFFFFF' : 'var(--text-primary)'} fontSize="12" fontWeight="800">{ch}</text>
            </g>
          ))}
        </svg>
      );

    case 'word-ladder':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          {['COLD', 'CORD', 'CARD'].map((w, i) => (
            <g key={w} transform={`translate(46 ${14 + i * 23})`}>
              <rect x="0" y="0" width="68" height="19" rx="5" fill={i === 1 ? '#7E22CE' : 'var(--bg-card)'} stroke="#7E22CE" strokeWidth="1.5" />
              <text x="34" y="13.5" textAnchor="middle" fill={i === 1 ? '#FFFFFF' : 'var(--text-primary)'} fontSize="10.5" fontWeight="800" fontFamily="ui-monospace, monospace">{w}</text>
            </g>
          ))}
        </svg>
      );
  }
}

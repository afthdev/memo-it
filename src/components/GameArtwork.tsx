import type { GameId } from '../types/brain';

interface GameArtworkProps {
  gameId: GameId;
  className?: string;
}

/**
 * 12 bespoke editorial geometric SVG illustrations (Brilliant.org / NYT Games spirit).
 * Each mini-game has its own unmistakable visual emblem with gentle GPU-accelerated hover/idle motion.
 */
export function GameArtwork({ gameId, className = '' }: GameArtworkProps) {
  switch (gameId) {
    case 'pattern-matrix':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          <g transform="translate(41 11)">
            {/* 3x3 tactile matrix */}
            {[
              [0, 0, true],
              [1, 0, false],
              [2, 0, true],
              [0, 1, false],
              [1, 1, true],
              [2, 1, false],
              [0, 2, false],
              [1, 2, false],
              [2, 2, true],
            ].map(([col, row, lit], idx) => {
              const x = Number(col) * 26;
              const y = Number(row) * 24;
              return (
                <g
                  key={idx}
                  className={lit ? 'art-pulse-tile' : ''}
                  style={lit ? { animationDelay: `${idx * 140}ms` } : undefined}
                >
                  <rect
                    x={x}
                    y={y + 2.5}
                    width="22"
                    height="20"
                    rx="5"
                    fill={lit ? '#283593' : 'var(--art-tile-shadow)'}
                  />
                  <rect
                    x={x}
                    y={y}
                    width="22"
                    height="20"
                    rx="5"
                    fill={lit ? '#3F51B5' : 'var(--art-tile-bg)'}
                    stroke={lit ? '#5C6BC0' : 'var(--art-tile-stroke)'}
                    strokeWidth="1.2"
                  />
                  {lit && (
                    <rect
                      x={x + 8}
                      y={y + 7}
                      width="6"
                      height="6"
                      rx="1.2"
                      transform={`rotate(45 ${x + 11} ${y + 10})`}
                      fill="#FFFFFF"
                    />
                  )}
                </g>
              );
            })}
          </g>
        </svg>
      );

    case 'sequence-echo':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          <circle cx="80" cy="46" r="34" fill="none" stroke="#3F51B5" strokeOpacity="0.18" strokeWidth="1.5" strokeDasharray="3 4" />
          {/* Four acoustic quadrant arcs */}
          <path d="M80 18 A28 28 0 0 1 108 46 L94 46 A14 14 0 0 0 80 32 Z" fill="#3F51B5" className="art-echo-seg art-echo-1" />
          <path d="M108 46 A28 28 0 0 1 80 74 L80 60 A14 14 0 0 0 94 46 Z" fill="#15803D" className="art-echo-seg art-echo-2" />
          <path d="M80 74 A28 28 0 0 1 52 46 L66 46 A14 14 0 0 0 80 60 Z" fill="#D97706" className="art-echo-seg art-echo-3" />
          <path d="M52 46 A28 28 0 0 1 80 18 L80 32 A14 14 0 0 0 66 46 Z" fill="#DC2626" className="art-echo-seg art-echo-4" />
          {/* Center acoustic pulse */}
          <circle cx="80" cy="46" r="10" fill="var(--bg-card)" stroke="var(--border-strong)" strokeWidth="1.5" />
          <circle cx="80" cy="46" r="4.5" fill="#3F51B5" className="art-pulse-core" />
          <path d="M122 36 Q130 46 122 56" fill="none" stroke="#3F51B5" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
          <path d="M38 36 Q30 46 38 56" fill="none" stroke="#3F51B5" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
        </svg>
      );

    case 'speed-arithmetic':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          {/* 4 tactile math tiles arranged playfully */}
          <g transform="translate(26 17)">
            {/* + tile */}
            <rect x="0" y="3" width="24" height="24" rx="6" fill="#B45309" />
            <rect x="0" y="0" width="24" height="24" rx="6" fill="#F59E0B" />
            <path d="M12 7V17M7 12H17" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />

            {/* x tile */}
            <g className="art-float-slow">
              <rect x="30" y="13" width="24" height="24" rx="6" fill="var(--art-tile-shadow)" />
              <rect x="30" y="10" width="24" height="24" rx="6" fill="var(--art-tile-bg)" stroke="#D97706" strokeWidth="1.6" />
              <path d="M38 18L46 26M46 18L38 26" stroke="#D97706" strokeWidth="2.4" strokeLinecap="round" />
            </g>

            {/* = tile */}
            <rect x="60" y="21" width="24" height="24" rx="6" fill="#181715" className="art-ink-fill" />
            <path d="M67 30H77M67 36H77" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" className="art-ink-stroke" />

            {/* Answer badge */}
            <rect x="88" y="8" width="24" height="24" rx="12" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.8" />
            <text x="100" y="25" textAnchor="middle" fill="#B45309" fontSize="13" fontWeight="800" fontFamily="ui-monospace, monospace">
              42
            </text>
          </g>
          {/* Speed streak lines */}
          <line x1="22" y1="67" x2="138" y2="67" stroke="#D97706" strokeOpacity="0.24" strokeWidth="2" strokeLinecap="round" />
          <line x1="22" y1="67" x2="88" y2="67" stroke="#D97706" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'number-balance':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          {/* Fulcrum stand */}
          <path d="M64 78 H96 L85 68 H75 Z" fill="#B45309" />
          <rect x="77.5" y="28" width="5" height="42" rx="2.5" fill="#D97706" />
          {/* Tilting beam group */}
          <g className="art-balance-rock" style={{ transformOrigin: '80px 30px' }}>
            <line x1="34" y1="30" x2="126" y2="30" stroke="#181715" className="art-ink-stroke-line" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="80" cy="30" r="5" fill="#F59E0B" stroke="#181715" className="art-ink-stroke-line" strokeWidth="2" />
            {/* Left pan */}
            <line x1="40" y1="31" x2="32" y2="54" stroke="#92400E" strokeWidth="1.4" />
            <line x1="40" y1="31" x2="48" y2="54" stroke="#92400E" strokeWidth="1.4" />
            <path d="M26 54 H54 Q52 63 40 63 Q28 63 26 54 Z" fill="#F59E0B" />
            <rect x="33" y="42" width="14" height="12" rx="3" fill="#FEF3C7" stroke="#B45309" strokeWidth="1.4" />
            {/* Right pan */}
            <line x1="120" y1="31" x2="112" y2="54" stroke="#92400E" strokeWidth="1.4" />
            <line x1="120" y1="31" x2="128" y2="54" stroke="#92400E" strokeWidth="1.4" />
            <path d="M106 54 H134 Q132 63 120 63 Q108 63 106 54 Z" fill="#D97706" />
            <circle cx="120" cy="48" r="6" fill="#FFFFFF" stroke="#B45309" strokeWidth="1.5" />
          </g>
        </svg>
      );

    case 'stroop-clash':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          {/* Overlapping vibrant editorial ink cards */}
          <rect x="30" y="16" width="44" height="56" rx="10" transform="rotate(-7 52 44)" fill="#DC2626" opacity="0.88" />
          <rect x="86" y="16" width="44" height="56" rx="10" transform="rotate(7 108 44)" fill="#2563EB" opacity="0.88" />
          <g className="art-float-slow">
            <rect x="54" y="14" width="52" height="62" rx="11" fill="var(--bg-card)" stroke="var(--border-strong)" strokeWidth="1.8" />
            <text x="80" y="51" textAnchor="middle" fill="#15803D" fontSize="28" fontWeight="900" fontFamily="Georgia, serif">
              A
            </text>
            <circle cx="67" cy="64" r="3.5" fill="#DC2626" />
            <circle cx="80" cy="64" r="3.5" fill="#15803D" />
            <circle cx="93" cy="64" r="3.5" fill="#2563EB" />
          </g>
        </svg>
      );

    case 'odd-signal':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          <g transform="translate(45 11)">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((idx) => {
              const col = idx % 3;
              const row = Math.floor(idx / 3);
              const cx = col * 26 + 9;
              const cy = row * 26 + 9;
              const isOdd = idx === 5;
              if (isOdd) {
                return (
                  <g key={idx} className="art-pulse-core" style={{ transformOrigin: `${cx}px ${cy}px` }}>
                    <circle cx={cx} cy={cy} r="11" fill="#15803D" fillOpacity="0.16" />
                    <polygon points={`${cx},${cy - 8} ${cx + 8},${cy} ${cx},${cy + 8} ${cx - 8},${cy}`} fill="#15803D" />
                    <circle cx={cx} cy={cy} r="2.4" fill="#FFFFFF" />
                  </g>
                );
              }
              return (
                <g key={idx}>
                  <circle cx={cx} cy={cy} r="7.5" fill="var(--art-tile-bg)" stroke="#15803D" strokeOpacity="0.45" strokeWidth="1.6" />
                  <circle cx={cx} cy={cy} r="2.6" fill="#15803D" fillOpacity="0.45" />
                </g>
              );
            })}
          </g>
        </svg>
      );

    case 'pattern-sequence':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          {/* Parabolic jump arcs */}
          <path d="M32 48 Q48 22 64 48" fill="none" stroke="#0369A1" strokeWidth="2" strokeDasharray="3 3" />
          <path d="M64 48 Q80 18 96 48" fill="none" stroke="#0369A1" strokeWidth="2" strokeDasharray="3 3" />
          <path d="M96 48 Q112 14 128 48" fill="none" stroke="#0369A1" strokeWidth="2.2" />
          {/* Stepping nodes & proportional bars */}
          {[
            { x: 32, h: 14, label: '2' },
            { x: 64, h: 20, label: '5' },
            { x: 96, h: 28, label: '9' },
          ].map((n) => (
            <g key={n.label}>
              <rect x={n.x - 5} y={76 - n.h} width="10" height={n.h} rx="3" fill="#0369A1" fillOpacity="0.2" />
              <circle cx={n.x} cy="48" r="12" fill="var(--bg-card)" stroke="var(--cat-logic-text)" strokeWidth="2" />
              <text x={n.x} y="52.5" textAnchor="middle" fill="var(--cat-logic-text)" fontSize="11" fontWeight="800" fontFamily="ui-monospace, monospace">
                {n.label}
              </text>
            </g>
          ))}
          {/* Mystery vault node */}
          <g className="art-pulse-core" style={{ transformOrigin: '128px 48px' }}>
            <circle cx="128" cy="48" r="13.5" fill="#0369A1" />
            <text x="128" y="53" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="900">
              ?
            </text>
          </g>
        </svg>
      );

    case 'rule-switch':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          {/* Back card */}
          <rect x="36" y="18" width="44" height="58" rx="9" transform="rotate(-10 58 47)" fill="var(--art-tile-bg)" stroke="#0369A1" strokeOpacity="0.45" strokeWidth="1.6" />
          <polygon points="56,37 64,51 48,51" fill="#0369A1" opacity="0.5" transform="rotate(-10 58 47)" />
          {/* Front card */}
          <g className="art-float-slow">
            <rect x="74" y="16" width="48" height="60" rx="10" fill="var(--bg-card)" stroke="#0369A1" strokeWidth="2" />
            <circle cx="98" cy="43" r="11" fill="#0EA5E9" fillOpacity="0.2" stroke="var(--cat-logic-text)" strokeWidth="2.2" />
            <text x="98" y="68" textAnchor="middle" fill="var(--cat-logic-text)" fontSize="11" fontWeight="800" fontFamily="ui-monospace, monospace">
              7
            </text>
          </g>
          {/* Switch arrows */}
          <path d="M62 24 C68 14 78 14 82 20" fill="none" stroke="#0369A1" strokeWidth="2" strokeLinecap="round" />
          <path d="M79 16 L83 21 L77 22" fill="none" stroke="#0369A1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'flash-reflex':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          <circle cx="80" cy="46" r="35" fill="none" stroke="#DC2626" strokeOpacity="0.18" strokeWidth="1.5" className="art-sonar-ring" />
          <circle cx="80" cy="46" r="25" fill="none" stroke="#DC2626" strokeOpacity="0.35" strokeWidth="2" strokeDasharray="5 4" />
          <circle cx="80" cy="46" r="16" fill="#DC2626" />
          <path d="M82 35 L73 48 H80 L78 57 L87 44 H80 Z" fill="#FFFFFF" />
          {/* Tick marks */}
          <line x1="80" y1="7" x2="80" y2="12" stroke="#DC2626" strokeWidth="2" strokeLinecap="round" />
          <line x1="80" y1="80" x2="80" y2="85" stroke="#DC2626" strokeWidth="2" strokeLinecap="round" />
          <line x1="41" y1="46" x2="46" y2="46" stroke="#DC2626" strokeWidth="2" strokeLinecap="round" />
          <line x1="114" y1="46" x2="119" y2="46" stroke="#DC2626" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'symbol-sprint':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          {/* Ghost previous card */}
          <rect x="34" y="18" width="46" height="56" rx="10" fill="var(--art-tile-bg)" stroke="#DC2626" strokeOpacity="0.3" strokeWidth="1.6" strokeDasharray="4 3" />
          <polygon points="57,33 67,46 57,59 47,46" fill="#DC2626" opacity="0.28" />
          {/* Motion chevron */}
          <path d="M74 46 H90 M86 41 L91 46 L86 51" fill="none" stroke="#DC2626" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          {/* Incoming crisp emblem card */}
          <g className="art-float-slow">
            <rect x="84" y="16" width="46" height="58" rx="10" fill="var(--bg-card)" stroke="#DC2626" strokeWidth="2" />
            <polygon points="107,31 118,45 107,59 96,45" fill="#DC2626" />
            <polygon points="107,37 112,45 107,53 102,45" fill="#FFFFFF" opacity="0.85" />
          </g>
        </svg>
      );

    case 'word-scramble':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          {[
            { x: 24, y: 28, rot: -6, ch: 'M', accent: false },
            { x: 52, y: 20, rot: 4, ch: 'I', accent: true },
            { x: 80, y: 27, rot: -3, ch: 'N', accent: false },
            { x: 108, y: 22, rot: 5, ch: 'D', accent: true },
          ].map((tile) => (
            <g key={tile.ch} transform={`rotate(${tile.rot} ${tile.x + 14} ${tile.y + 16})`}>
              <rect
                x={tile.x}
                y={tile.y + 3.5}
                width="28"
                height="32"
                rx="7"
                fill={tile.accent ? '#581C87' : 'var(--art-tile-shadow)'}
              />
              <rect
                x={tile.x}
                y={tile.y}
                width="28"
                height="32"
                rx="7"
                fill={tile.accent ? '#7E22CE' : 'var(--bg-card)'}
                stroke={tile.accent ? '#9333EA' : 'var(--border-strong)'}
                strokeWidth="1.6"
              />
              <text
                x={tile.x + 14}
                y={tile.y + 21}
                textAnchor="middle"
                fill={tile.accent ? '#FFFFFF' : 'var(--text-primary)'}
                fontSize="15"
                fontWeight="800"
                fontFamily="Georgia, serif"
              >
                {tile.ch}
              </text>
            </g>
          ))}
          {/* Slot underlines */}
          <line x1="34" y1="73" x2="126" y2="73" stroke="#7E22CE" strokeOpacity="0.28" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="18 8" />
        </svg>
      );

    case 'synonym-clash':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          {/* Magnetic field waves */}
          <path d="M68 38 Q80 31 92 38" fill="none" stroke="#7E22CE" strokeWidth="1.8" strokeLinecap="round" opacity="0.6" />
          <path d="M68 54 Q80 61 92 54" fill="none" stroke="#7E22CE" strokeWidth="1.8" strokeLinecap="round" opacity="0.6" />
          {/* Left word plaque */}
          <rect x="18" y="29" width="48" height="34" rx="9" fill="var(--bg-card)" stroke="#7E22CE" strokeWidth="1.8" />
          <line x1="28" y1="43" x2="56" y2="43" stroke="#7E22CE" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="33" y1="51" x2="51" y2="51" stroke="#7E22CE" strokeOpacity="0.4" strokeWidth="2.2" strokeLinecap="round" />
          {/* Right word plaque */}
          <rect x="94" y="29" width="48" height="34" rx="9" fill="#7E22CE" />
          <line x1="104" y1="43" x2="132" y2="43" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="109" y1="51" x2="127" y2="51" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="2.2" strokeLinecap="round" />
          {/* Center polarity badge */}
          <circle cx="80" cy="46" r="8" fill="var(--bg-card)" stroke="#7E22CE" strokeWidth="1.8" className="art-pulse-core" />
          <path d="M76.5 46 H83.5" stroke="#7E22CE" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
  }
}

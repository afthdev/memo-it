import type { GameId } from '../types/brain';
import { renderAlmanacArtwork, type AlmanacGameId } from './artwork/AlmanacArtwork';
import {
  renderExtraCognitiveArtwork,
  type ExtraCognitiveGameId,
} from './artwork/ExtraCognitiveArtwork';
import { renderPartyArtwork, type PartyGameId } from './artwork/PartyArtwork';
import { renderSpatialArtwork, type SpatialGameId } from './artwork/SpatialArtwork';

interface GameArtworkProps {
  gameId: GameId;
  className?: string;
}

/**
 * 100 bespoke editorial geometric SVG illustrations (Brilliant.org / NYT Games spirit).
 * Each mini-game has its own unmistakable visual emblem with gentle GPU-accelerated hover/idle motion.
 */
export function GameArtwork({ gameId, className = '' }: GameArtworkProps) {
  switch (gameId) {
    // =========================================================================
    // MEMORY (7)
    // =========================================================================
    case 'pattern-matrix':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          <g transform="translate(41 11)">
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
          <path d="M80 18 A28 28 0 0 1 108 46 L94 46 A14 14 0 0 0 80 32 Z" fill="#3F51B5" className="art-echo-seg art-echo-1" />
          <path d="M108 46 A28 28 0 0 1 80 74 L80 60 A14 14 0 0 0 94 46 Z" fill="#15803D" className="art-echo-seg art-echo-2" />
          <path d="M80 74 A28 28 0 0 1 52 46 L66 46 A14 14 0 0 0 80 60 Z" fill="#D97706" className="art-echo-seg art-echo-3" />
          <path d="M52 46 A28 28 0 0 1 80 18 L80 32 A14 14 0 0 0 66 46 Z" fill="#DC2626" className="art-echo-seg art-echo-4" />
          <circle cx="80" cy="46" r="10" fill="var(--bg-card)" stroke="var(--border-strong)" strokeWidth="1.5" />
          <circle cx="80" cy="46" r="4.5" fill="#3F51B5" className="art-pulse-core" />
          <path d="M122 36 Q130 46 122 56" fill="none" stroke="#3F51B5" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
          <path d="M38 36 Q30 46 38 56" fill="none" stroke="#3F51B5" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
        </svg>
      );

    case 'number-span':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          {[
            { x: 18, d: '7', active: false },
            { x: 50, d: '3', active: false },
            { x: 82, d: '9', active: true },
            { x: 114, d: '4', active: false },
          ].map((slot) => (
            <g key={slot.x} className={slot.active ? 'art-float-slow' : ''}>
              <rect x={slot.x} y="25" width="28" height="38" rx="7" fill={slot.active ? '#283593' : 'var(--art-tile-shadow)'} />
              <rect
                x={slot.x}
                y="22"
                width="28"
                height="38"
                rx="7"
                fill={slot.active ? '#3F51B5' : 'var(--bg-card)'}
                stroke={slot.active ? '#5C6BC0' : 'var(--border-strong)'}
                strokeWidth="1.6"
              />
              <text
                x={slot.x + 14}
                y="47"
                textAnchor="middle"
                fill={slot.active ? '#FFFFFF' : 'var(--text-primary)'}
                fontSize="16"
                fontWeight="800"
                fontFamily="ui-monospace, monospace"
              >
                {slot.d}
              </text>
            </g>
          ))}
          <path d="M38 74 H122 M116 69 L123 74 L116 79" fill="none" stroke="#3F51B5" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'memory-pairs':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          {/* Left flipped card */}
          <g transform="rotate(-7 54 46)">
            <rect x="34" y="18" width="42" height="56" rx="9" fill="var(--bg-card)" stroke="#3F51B5" strokeWidth="2" />
            <polygon points="55,34 65,46 55,58 45,46" fill="#3F51B5" />
          </g>
          {/* Right matched card */}
          <g className="art-float-slow" transform="rotate(7 106 46)">
            <rect x="84" y="18" width="42" height="56" rx="9" fill="#3F51B5" />
            <polygon points="105,34 115,46 105,58 95,46" fill="#FFFFFF" />
          </g>
          {/* Match sparkle */}
          <circle cx="80" cy="46" r="10" fill="var(--bg-card)" stroke="#15803D" strokeWidth="2" className="art-pulse-core" />
          <path d="M75.5 46.5 L78.5 49.5 L85 43" fill="none" stroke="#15803D" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'n-back-pulse':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          {/* Orbit history ring */}
          <path d="M36 46 A44 30 0 0 1 124 46" fill="none" stroke="#3F51B5" strokeOpacity="0.35" strokeWidth="2" strokeDasharray="4 4" />
          {/* Ghost 2-steps-ago cell */}
          <rect x="24" y="34" width="26" height="26" rx="7" fill="var(--bg-card)" stroke="#3F51B5" strokeOpacity="0.4" strokeWidth="1.6" strokeDasharray="3 3" />
          <circle cx="37" cy="47" r="5" fill="#3F51B5" fillOpacity="0.35" />
          {/* Middle intermediate cell */}
          <rect x="67" y="20" width="26" height="26" rx="7" fill="var(--art-tile-bg)" stroke="var(--border-strong)" strokeWidth="1.6" />
          <text x="80" y="37" textAnchor="middle" fill="#3F51B5" fontSize="11" fontWeight="800" fontFamily="ui-monospace, monospace">N=2</text>
          {/* Current active cell */}
          <g className="art-pulse-core" style={{ transformOrigin: '123px 47px' }}>
            <rect x="110" y="34" width="26" height="26" rx="7" fill="#3F51B5" />
            <circle cx="123" cy="47" r="5.5" fill="#FFFFFF" />
          </g>
          {/* Curved return comparison arc */}
          <path d="M123 64 Q80 86 37 64" fill="none" stroke="#3F51B5" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M43 62 L36 64 L40 70" fill="none" stroke="#3F51B5" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'path-recall':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          {/* Faint 4x2 background nodes */}
          {[36, 65, 95, 124].map((x) =>
            [28, 64].map((y) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="6" fill="var(--art-tile-bg)" stroke="var(--art-tile-stroke)" strokeWidth="1.5" />
            )),
          )}
          {/* Connected trail path */}
          <polyline
            points="36,64 65,28 95,64 124,28"
            fill="none"
            stroke="#3F51B5"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {[
            { x: 36, y: 64, n: '1' },
            { x: 65, y: 28, n: '2' },
            { x: 95, y: 64, n: '3' },
            { x: 124, y: 28, n: '4' },
          ].map((pt, i) => (
            <g key={pt.n} className={i === 3 ? 'art-pulse-core' : ''} style={{ transformOrigin: `${pt.x}px ${pt.y}px` }}>
              <circle cx={pt.x} cy={pt.y} r="11" fill={i === 3 ? '#3F51B5' : 'var(--bg-card)'} stroke="#3F51B5" strokeWidth="2.2" />
              <text
                x={pt.x}
                y={pt.y + 4}
                textAnchor="middle"
                fill={i === 3 ? '#FFFFFF' : '#3F51B5'}
                fontSize="11"
                fontWeight="800"
                fontFamily="ui-monospace, monospace"
              >
                {pt.n}
              </text>
            </g>
          ))}
        </svg>
      );

    case 'icon-vault':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          {/* Emblem plaque */}
          <rect x="24" y="22" width="46" height="48" rx="10" fill="var(--bg-card)" stroke="#3F51B5" strokeWidth="2" />
          <polygon points="47,33 58,46 47,59 36,46" fill="#3F51B5" />
          <circle cx="47" cy="46" r="3.5" fill="#FFFFFF" />
          {/* Link bridge */}
          <line x1="70" y1="46" x2="90" y2="46" stroke="#3F51B5" strokeWidth="2.4" strokeDasharray="3 3" />
          <circle cx="80" cy="46" r="4.5" fill="#3F51B5" />
          {/* Code plaque */}
          <g className="art-float-slow">
            <rect x="90" y="22" width="46" height="48" rx="10" fill="#3F51B5" />
            <text x="113" y="52" textAnchor="middle" fill="#FFFFFF" fontSize="18" fontWeight="900" fontFamily="ui-monospace, monospace">
              47
            </text>
          </g>
        </svg>
      );

    // =========================================================================
    // MATH (7)
    // =========================================================================
    case 'speed-arithmetic':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          <g transform="translate(26 17)">
            <rect x="0" y="3" width="24" height="24" rx="6" fill="#B45309" />
            <rect x="0" y="0" width="24" height="24" rx="6" fill="#F59E0B" />
            <path d="M12 7V17M7 12H17" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />

            <g className="art-float-slow">
              <rect x="30" y="13" width="24" height="24" rx="6" fill="var(--art-tile-shadow)" />
              <rect x="30" y="10" width="24" height="24" rx="6" fill="var(--art-tile-bg)" stroke="#D97706" strokeWidth="1.6" />
              <path d="M38 18L46 26M46 18L38 26" stroke="#D97706" strokeWidth="2.4" strokeLinecap="round" />
            </g>

            <rect x="60" y="21" width="24" height="24" rx="6" fill="#181715" className="art-ink-fill" />
            <path d="M67 30H77M67 36H77" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" className="art-ink-stroke" />

            <rect x="88" y="8" width="24" height="24" rx="12" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.8" />
            <text x="100" y="25" textAnchor="middle" fill="#B45309" fontSize="13" fontWeight="800" fontFamily="ui-monospace, monospace">
              42
            </text>
          </g>
          <line x1="22" y1="67" x2="138" y2="67" stroke="#D97706" strokeOpacity="0.24" strokeWidth="2" strokeLinecap="round" />
          <line x1="22" y1="67" x2="88" y2="67" stroke="#D97706" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'number-balance':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          <path d="M64 78 H96 L85 68 H75 Z" fill="#B45309" />
          <rect x="77.5" y="28" width="5" height="42" rx="2.5" fill="#D97706" />
          <g className="art-balance-rock" style={{ transformOrigin: '80px 30px' }}>
            <line x1="34" y1="30" x2="126" y2="30" stroke="#181715" className="art-ink-stroke-line" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="80" cy="30" r="5" fill="#F59E0B" stroke="#181715" className="art-ink-stroke-line" strokeWidth="2" />
            <line x1="40" y1="31" x2="32" y2="54" stroke="#92400E" strokeWidth="1.4" />
            <line x1="40" y1="31" x2="48" y2="54" stroke="#92400E" strokeWidth="1.4" />
            <path d="M26 54 H54 Q52 63 40 63 Q28 63 26 54 Z" fill="#F59E0B" />
            <rect x="33" y="42" width="14" height="12" rx="3" fill="#FEF3C7" stroke="#B45309" strokeWidth="1.4" />
            <line x1="120" y1="31" x2="112" y2="54" stroke="#92400E" strokeWidth="1.4" />
            <line x1="120" y1="31" x2="128" y2="54" stroke="#92400E" strokeWidth="1.4" />
            <path d="M106 54 H134 Q132 63 120 63 Q108 63 106 54 Z" fill="#D97706" />
            <circle cx="120" cy="48" r="6" fill="#FFFFFF" stroke="#B45309" strokeWidth="1.5" />
          </g>
        </svg>
      );

    case 'missing-operator':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          <rect x="18" y="30" width="28" height="32" rx="7" fill="var(--bg-card)" stroke="var(--border-strong)" strokeWidth="1.6" />
          <text x="32" y="51" textAnchor="middle" fill="var(--text-primary)" fontSize="14" fontWeight="800" fontFamily="ui-monospace, monospace">8</text>
          <g className="art-pulse-core" style={{ transformOrigin: '66px 46px' }}>
            <circle cx="66" cy="46" r="14" fill="#D97706" />
            <text x="66" y="51.5" textAnchor="middle" fill="#FFFFFF" fontSize="16" fontWeight="900">?</text>
          </g>
          <rect x="86" y="30" width="28" height="32" rx="7" fill="var(--bg-card)" stroke="var(--border-strong)" strokeWidth="1.6" />
          <text x="100" y="51" textAnchor="middle" fill="var(--text-primary)" fontSize="14" fontWeight="800" fontFamily="ui-monospace, monospace">4</text>
          <text x="122" y="51" textAnchor="middle" fill="var(--text-muted)" fontSize="14" fontWeight="800">=</text>
          <rect x="129" y="32" width="20" height="28" rx="6" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.6" />
          <text x="139" y="50" textAnchor="middle" fill="#B45309" fontSize="11" fontWeight="800" fontFamily="ui-monospace, monospace">32</text>
        </svg>
      );

    case 'fraction-sprint':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          {/* Left fraction pie + bar */}
          <rect x="24" y="18" width="44" height="56" rx="10" fill="var(--bg-card)" stroke="#D97706" strokeWidth="1.8" />
          <text x="46" y="38" textAnchor="middle" fill="var(--text-primary)" fontSize="14" fontWeight="800" fontFamily="ui-monospace, monospace">3</text>
          <line x1="34" y1="45" x2="58" y2="45" stroke="#D97706" strokeWidth="2.4" strokeLinecap="round" />
          <text x="46" y="62" textAnchor="middle" fill="var(--text-primary)" fontSize="14" fontWeight="800" fontFamily="ui-monospace, monospace">4</text>
          {/* Comparison badge */}
          <circle cx="80" cy="46" r="10" fill="#D97706" className="art-pulse-core" />
          <path d="M77 42 L83 46 L77 50" fill="none" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
          {/* Right fraction */}
          <rect x="92" y="18" width="44" height="56" rx="10" fill="var(--bg-card)" stroke="var(--border-strong)" strokeWidth="1.8" />
          <text x="114" y="38" textAnchor="middle" fill="var(--text-primary)" fontSize="14" fontWeight="800" fontFamily="ui-monospace, monospace">2</text>
          <line x1="102" y1="45" x2="126" y2="45" stroke="var(--text-muted)" strokeWidth="2.4" strokeLinecap="round" />
          <text x="114" y="62" textAnchor="middle" fill="var(--text-primary)" fontSize="14" fontWeight="800" fontFamily="ui-monospace, monospace">3</text>
        </svg>
      );

    case 'target-sum':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          <rect x="46" y="10" width="68" height="20" rx="10" fill="#D97706" />
          <text x="80" y="24" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800" fontFamily="ui-monospace, monospace">SUM = 15</text>
          {[
            { x: 38, n: '6', picked: true },
            { x: 68, n: '4', picked: false },
            { x: 98, n: '9', picked: true },
          ].map((tile) => (
            <g key={tile.x} className={tile.picked ? 'art-float-slow' : ''}>
              <rect x={tile.x} y="43" width="26" height="32" rx="7" fill={tile.picked ? '#B45309' : 'var(--art-tile-shadow)'} />
              <rect
                x={tile.x}
                y="40"
                width="26"
                height="32"
                rx="7"
                fill={tile.picked ? '#F59E0B' : 'var(--bg-card)'}
                stroke={tile.picked ? '#D97706' : 'var(--border-strong)'}
                strokeWidth="1.6"
              />
              <text
                x={tile.x + 13}
                y="61"
                textAnchor="middle"
                fill={tile.picked ? '#FFFFFF' : 'var(--text-primary)'}
                fontSize="14"
                fontWeight="800"
                fontFamily="ui-monospace, monospace"
              >
                {tile.n}
              </text>
            </g>
          ))}
        </svg>
      );

    case 'percent-pulse':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          <circle cx="80" cy="46" r="30" fill="none" stroke="#D97706" strokeOpacity="0.2" strokeWidth="8" />
          <circle
            cx="80"
            cy="46"
            r="30"
            fill="none"
            stroke="#D97706"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray="135 190"
            transform="rotate(-90 80 46)"
          />
          <text x="80" y="51" textAnchor="middle" fill="var(--cat-math-text)" fontSize="16" fontWeight="900" fontFamily="ui-monospace, monospace">
            25%
          </text>
        </svg>
      );

    case 'estimate-rush':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          <rect x="26" y="16" width="108" height="60" rx="14" fill="var(--bg-card)" stroke="#D97706" strokeWidth="1.8" strokeDasharray="5 3" />
          {[
            [44, 34], [58, 28], [70, 40], [50, 52], [64, 58],
            [84, 32], [96, 46], [82, 54], [108, 34], [114, 52], [98, 60], [74, 28],
          ].map(([cx, cy], idx) => (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r={idx % 3 === 0 ? 4.4 : 3.4}
              fill={idx % 2 === 0 ? '#D97706' : '#F59E0B'}
              className={idx % 4 === 0 ? 'art-pulse-core' : ''}
            />
          ))}
          <rect x="108" y="58" width="32" height="20" rx="8" fill="#181715" className="art-ink-fill" />
          <text x="124" y="72" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800" fontFamily="ui-monospace, monospace">≈12</text>
        </svg>
      );

    // =========================================================================
    // FOCUS (7)
    // =========================================================================
    case 'stroop-clash':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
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

    case 'flanker-arrows':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          {/* Flanker arrows pointing left */}
          {[28, 52, 108, 132].map((x) => (
            <path
              key={x}
              d={`M${x + 6} 36 L${x - 6} 46 L${x + 6} 56`}
              fill="none"
              stroke="#15803D"
              strokeOpacity="0.38"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
          {/* Center target reticle pointing RIGHT */}
          <g className="art-pulse-core" style={{ transformOrigin: '80px 46px' }}>
            <circle cx="80" cy="46" r="19" fill="#15803D" />
            <path d="M75 37 L86 46 L75 55" fill="none" stroke="#FFFFFF" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </svg>
      );

    case 'go-no-go':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          {/* GO emerald circle */}
          <g className="art-float-slow">
            <circle cx="54" cy="46" r="24" fill="#15803D" />
            <path d="M45 46.5 L51.5 53 L64 40" fill="none" stroke="#FFFFFF" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
          </g>
          {/* NO-GO hazard triangle */}
          <polygon points="112,24 134,64 90,64" fill="var(--bg-card)" stroke="#DC2626" strokeWidth="3" strokeLinejoin="round" />
          <line x1="112" y1="38" x2="112" y2="51" stroke="#DC2626" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="112" cy="57" r="2.2" fill="#DC2626" />
        </svg>
      );

    case 'visual-search':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          {/* Mixed conjunction glyphs */}
          <circle cx="38" cy="30" r="9" fill="#15803D" opacity="0.4" />
          <polygon points="74,21 84,39 64,39" fill="#DC2626" opacity="0.45" />
          <rect x="104" y="21" width="18" height="18" rx="4" fill="#15803D" opacity="0.4" />
          <circle cx="113" cy="60" r="9" fill="#DC2626" opacity="0.45" />
          <rect x="29" y="51" width="18" height="18" rx="4" fill="#DC2626" opacity="0.45" />
          {/* Highlighted conjunction target: green triangle under magnifier */}
          <g className="art-pulse-core" style={{ transformOrigin: '74px 60px' }}>
            <circle cx="74" cy="60" r="18" fill="var(--bg-card)" stroke="#15803D" strokeWidth="2.4" />
            <polygon points="74,49 84,67 64,67" fill="#15803D" />
          </g>
        </svg>
      );

    case 'orbit-track':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          <ellipse cx="80" cy="46" rx="52" ry="26" fill="none" stroke="#15803D" strokeOpacity="0.24" strokeWidth="1.8" strokeDasharray="4 4" />
          <ellipse cx="80" cy="46" rx="34" ry="26" transform="rotate(35 80 46)" fill="none" stroke="#15803D" strokeOpacity="0.2" strokeWidth="1.6" />
          {/* Distractor slate orbs */}
          <circle cx="42" cy="36" r="7" fill="var(--border-strong)" />
          <circle cx="118" cy="56" r="7" fill="var(--border-strong)" />
          <circle cx="84" cy="70" r="6.5" fill="var(--border-strong)" />
          {/* Tracked emerald orbs */}
          <g className="art-float-slow">
            <circle cx="62" cy="24" r="9" fill="#15803D" />
            <circle cx="62" cy="24" r="13" fill="none" stroke="#15803D" strokeOpacity="0.4" strokeWidth="2" />
            <circle cx="106" cy="32" r="9" fill="#15803D" />
            <circle cx="106" cy="32" r="13" fill="none" stroke="#15803D" strokeOpacity="0.4" strokeWidth="2" />
          </g>
        </svg>
      );

    case 'schulte-grid':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          <g transform="translate(41 11)">
            {['4', '1', '7', '9', '2', '6', '5', '8', '3'].map((num, idx) => {
              const col = idx % 3;
              const row = Math.floor(idx / 3);
              const x = col * 26;
              const y = row * 24;
              const isNext = num === '1' || num === '2';
              return (
                <g key={num}>
                  <rect
                    x={x}
                    y={y}
                    width="22"
                    height="20"
                    rx="5"
                    fill={num === '2' ? '#15803D' : isNext ? 'var(--cat-focus-stage)' : 'var(--bg-card)'}
                    stroke={isNext ? '#15803D' : 'var(--border-strong)'}
                    strokeWidth="1.4"
                  />
                  <text
                    x={x + 11}
                    y={y + 14}
                    textAnchor="middle"
                    fill={num === '2' ? '#FFFFFF' : 'var(--text-primary)'}
                    fontSize="11"
                    fontWeight="800"
                    fontFamily="ui-monospace, monospace"
                  >
                    {num}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      );

    // =========================================================================
    // LOGIC (7)
    // =========================================================================
    case 'pattern-sequence':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          <path d="M32 48 Q48 22 64 48" fill="none" stroke="#0369A1" strokeWidth="2" strokeDasharray="3 3" />
          <path d="M64 48 Q80 18 96 48" fill="none" stroke="#0369A1" strokeWidth="2" strokeDasharray="3 3" />
          <path d="M96 48 Q112 14 128 48" fill="none" stroke="#0369A1" strokeWidth="2.2" />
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
          <rect x="36" y="18" width="44" height="58" rx="9" transform="rotate(-10 58 47)" fill="var(--art-tile-bg)" stroke="#0369A1" strokeOpacity="0.45" strokeWidth="1.6" />
          <polygon points="56,37 64,51 48,51" fill="#0369A1" opacity="0.5" transform="rotate(-10 58 47)" />
          <g className="art-float-slow">
            <rect x="74" y="16" width="48" height="60" rx="10" fill="var(--bg-card)" stroke="#0369A1" strokeWidth="2" />
            <circle cx="98" cy="43" r="11" fill="#0EA5E9" fillOpacity="0.2" stroke="var(--cat-logic-text)" strokeWidth="2.2" />
            <text x="98" y="68" textAnchor="middle" fill="var(--cat-logic-text)" fontSize="11" fontWeight="800" fontFamily="ui-monospace, monospace">
              7
            </text>
          </g>
          <path d="M62 24 C68 14 78 14 82 20" fill="none" stroke="#0369A1" strokeWidth="2" strokeLinecap="round" />
          <path d="M79 16 L83 21 L77 22" fill="none" stroke="#0369A1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'matrix-logic':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          <g transform="translate(42 11)">
            {/* Row 1 */}
            <rect x="0" y="0" width="22" height="20" rx="4" fill="var(--bg-card)" stroke="var(--border-strong)" strokeWidth="1.3" />
            <circle cx="11" cy="10" r="4.5" fill="#0369A1" />
            <rect x="26" y="0" width="22" height="20" rx="4" fill="var(--bg-card)" stroke="var(--border-strong)" strokeWidth="1.3" />
            <polygon points="37,5 43,15 31,15" fill="#0369A1" />
            <rect x="52" y="0" width="22" height="20" rx="4" fill="var(--bg-card)" stroke="var(--border-strong)" strokeWidth="1.3" />
            <rect x="58.5" y="5.5" width="9" height="9" rx="1.5" fill="#0369A1" />
            {/* Row 2 */}
            <rect x="0" y="24" width="22" height="20" rx="4" fill="var(--bg-card)" stroke="var(--border-strong)" strokeWidth="1.3" />
            <polygon points="11,29 17,39 5,39" fill="#0EA5E9" />
            <rect x="26" y="24" width="22" height="20" rx="4" fill="var(--bg-card)" stroke="var(--border-strong)" strokeWidth="1.3" />
            <rect x="32.5" y="29.5" width="9" height="9" rx="1.5" fill="#0EA5E9" />
            <rect x="52" y="24" width="22" height="20" rx="4" fill="var(--bg-card)" stroke="var(--border-strong)" strokeWidth="1.3" />
            <circle cx="63" cy="34" r="4.5" fill="#0EA5E9" />
            {/* Row 3 */}
            <rect x="0" y="48" width="22" height="20" rx="4" fill="var(--bg-card)" stroke="var(--border-strong)" strokeWidth="1.3" />
            <rect x="6.5" y="53.5" width="9" height="9" rx="1.5" fill="#0369A1" />
            <rect x="26" y="48" width="22" height="20" rx="4" fill="var(--bg-card)" stroke="var(--border-strong)" strokeWidth="1.3" />
            <circle cx="37" cy="58" r="4.5" fill="#0369A1" />
            {/* Missing cell */}
            <g className="art-pulse-core" style={{ transformOrigin: '63px 58px' }}>
              <rect x="52" y="48" width="22" height="20" rx="4" fill="#0369A1" />
              <text x="63" y="62" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="900">?</text>
            </g>
          </g>
        </svg>
      );

    case 'syllogism-check':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          {/* Euler nested logic circles */}
          <circle cx="66" cy="46" r="28" fill="#0369A1" fillOpacity="0.14" stroke="#0369A1" strokeWidth="2" />
          <circle cx="78" cy="46" r="18" fill="#0EA5E9" fillOpacity="0.22" stroke="#0369A1" strokeWidth="1.8" />
          <circle cx="84" cy="46" r="8" fill="#0369A1" className="art-pulse-core" />
          {/* Checkmark conclusion badge */}
          <rect x="106" y="32" width="30" height="28" rx="8" fill="var(--bg-card)" stroke="#0369A1" strokeWidth="1.8" />
          <path d="M114 46 L119 51 L128 41" fill="none" stroke="#15803D" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'mental-rotation':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          {/* Left L-tetromino */}
          <g fill="#0369A1">
            <rect x="30" y="24" width="14" height="14" rx="3" />
            <rect x="30" y="40" width="14" height="14" rx="3" />
            <rect x="30" y="56" width="14" height="14" rx="3" />
            <rect x="46" y="56" width="14" height="14" rx="3" />
          </g>
          {/* Rotation arrow */}
          <path d="M72 34 A14 14 0 0 1 88 34" fill="none" stroke="#0369A1" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M84 30 L89 35 L83 37" fill="none" stroke="#0369A1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          {/* Rotated L-tetromino */}
          <g className="art-float-slow" fill="#0EA5E9">
            <rect x="94" y="36" width="14" height="14" rx="3" />
            <rect x="110" y="36" width="14" height="14" rx="3" />
            <rect x="126" y="36" width="14" height="14" rx="3" />
            <rect x="94" y="52" width="14" height="14" rx="3" />
          </g>
        </svg>
      );

    case 'tower-stack':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          {/* Base bar + 3 pegs */}
          <rect x="22" y="72" width="116" height="6" rx="3" fill="var(--border-strong)" />
          {[42, 80, 118].map((px) => (
            <rect key={px} x={px - 2.5} y="26" width="5" height="46" rx="2.5" fill="var(--border-strong)" />
          ))}
          {/* Left discs */}
          <rect x="25" y="61" width="34" height="9" rx="4.5" fill="#0369A1" />
          <rect x="29" y="50" width="26" height="9" rx="4.5" fill="#0EA5E9" />
          {/* Floating top disc moving across */}
          <g className="art-float-slow">
            <rect x="70" y="20" width="20" height="9" rx="4.5" fill="#D97706" />
          </g>
          <path d="M46 38 Q80 12 114 38" fill="none" stroke="#0369A1" strokeOpacity="0.45" strokeWidth="1.8" strokeDasharray="3 3" />
        </svg>
      );

    case 'circuit-gates':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          {/* Input wires */}
          <line x1="26" y1="34" x2="58" y2="34" stroke="#15803D" strokeWidth="2.5" />
          <line x1="26" y1="58" x2="58" y2="58" stroke="#0369A1" strokeWidth="2.5" />
          <circle cx="26" cy="34" r="7" fill="#15803D" />
          <text x="26" y="37.5" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="800">1</text>
          <circle cx="26" cy="58" r="7" fill="var(--border-strong)" />
          <text x="26" y="61.5" textAnchor="middle" fill="var(--text-primary)" fontSize="9" fontWeight="800">0</text>
          {/* AND gate body */}
          <path d="M58 24 H80 A22 22 0 0 1 80 68 H58 Z" fill="var(--bg-card)" stroke="#0369A1" strokeWidth="2.2" />
          <text x="76" y="49.5" textAnchor="middle" fill="#0369A1" fontSize="9.5" fontWeight="800" fontFamily="ui-monospace, monospace">XOR</text>
          {/* Output wire + glowing lamp */}
          <line x1="102" y1="46" x2="124" y2="46" stroke="#D97706" strokeWidth="2.6" />
          <circle cx="132" cy="46" r="10" fill="#D97706" className="art-pulse-core" />
          <text x="132" y="50" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="900">?</text>
        </svg>
      );

    // =========================================================================
    // SPEED (7)
    // =========================================================================
    case 'flash-reflex':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          <circle cx="80" cy="46" r="35" fill="none" stroke="#DC2626" strokeOpacity="0.18" strokeWidth="1.5" className="art-sonar-ring" />
          <circle cx="80" cy="46" r="25" fill="none" stroke="#DC2626" strokeOpacity="0.35" strokeWidth="2" strokeDasharray="5 4" />
          <circle cx="80" cy="46" r="16" fill="#DC2626" />
          <path d="M82 35 L73 48 H80 L78 57 L87 44 H80 Z" fill="#FFFFFF" />
          <line x1="80" y1="7" x2="80" y2="12" stroke="#DC2626" strokeWidth="2" strokeLinecap="round" />
          <line x1="80" y1="80" x2="80" y2="85" stroke="#DC2626" strokeWidth="2" strokeLinecap="round" />
          <line x1="41" y1="46" x2="46" y2="46" stroke="#DC2626" strokeWidth="2" strokeLinecap="round" />
          <line x1="114" y1="46" x2="119" y2="46" stroke="#DC2626" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'symbol-sprint':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          <rect x="34" y="18" width="46" height="56" rx="10" fill="var(--art-tile-bg)" stroke="#DC2626" strokeOpacity="0.3" strokeWidth="1.6" strokeDasharray="4 3" />
          <polygon points="57,33 67,46 57,59 47,46" fill="#DC2626" opacity="0.28" />
          <path d="M74 46 H90 M86 41 L91 46 L86 51" fill="none" stroke="#DC2626" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <g className="art-float-slow">
            <rect x="84" y="16" width="46" height="58" rx="10" fill="var(--bg-card)" stroke="#DC2626" strokeWidth="2" />
            <polygon points="107,31 118,45 107,59 96,45" fill="#DC2626" />
            <polygon points="107,37 112,45 107,53 102,45" fill="#FFFFFF" opacity="0.85" />
          </g>
        </svg>
      );

    case 'symbol-digit':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          {/* Top cipher strip */}
          {[
            { x: 24, n: '1', shape: 'diamond' },
            { x: 64, n: '2', shape: 'tri' },
            { x: 104, n: '3', shape: 'ring' },
          ].map((item) => (
            <g key={item.n}>
              <rect x={item.x} y="14" width="32" height="36" rx="7" fill="var(--bg-card)" stroke="#DC2626" strokeOpacity="0.45" strokeWidth="1.5" />
              {item.shape === 'diamond' && <polygon points={`${item.x + 16},20 ${item.x + 22},26 ${item.x + 16},32 ${item.x + 10},26`} fill="#DC2626" />}
              {item.shape === 'tri' && <polygon points={`${item.x + 16},20 ${item.x + 22},31 ${item.x + 10},31`} fill="#DC2626" />}
              {item.shape === 'ring' && <circle cx={item.x + 16} cy="26" r="5" fill="none" stroke="#DC2626" strokeWidth="2.4" />}
              <line x1={item.x + 5} y1="36" x2={item.x + 27} y2="36" stroke="var(--border-subtle)" strokeWidth="1" />
              <text x={item.x + 16} y="46" textAnchor="middle" fill="var(--text-primary)" fontSize="10" fontWeight="800" fontFamily="ui-monospace, monospace">{item.n}</text>
            </g>
          ))}
          {/* Active keypad pill */}
          <rect x="52" y="58" width="56" height="22" rx="8" fill="#DC2626" className="art-pulse-core" />
          <text x="80" y="73" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800" fontFamily="ui-monospace, monospace">KEY → 2</text>
        </svg>
      );

    case 'twin-check':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          <rect x="18" y="26" width="56" height="40" rx="9" fill="var(--bg-card)" stroke="#DC2626" strokeWidth="1.8" />
          <text x="46" y="51" textAnchor="middle" fill="var(--text-primary)" fontSize="13" fontWeight="800" fontFamily="ui-monospace, monospace">K7M4</text>
          <rect x="86" y="26" width="56" height="40" rx="9" fill="var(--bg-card)" stroke="#DC2626" strokeWidth="1.8" />
          <text x="114" y="51" textAnchor="middle" fill="var(--text-primary)" fontSize="13" fontWeight="800" fontFamily="ui-monospace, monospace">K7N4</text>
          {/* Diff highlight */}
          <circle cx="118" cy="46" r="10" fill="#DC2626" fillOpacity="0.18" stroke="#DC2626" strokeWidth="1.6" className="art-pulse-core" />
        </svg>
      );

    case 'color-tap':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          <g transform="translate(41 11)">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((idx) => {
              const col = idx % 3;
              const row = Math.floor(idx / 3);
              const x = col * 26;
              const y = row * 24;
              const isTarget = idx === 4;
              return (
                <g key={idx}>
                  <rect
                    x={x}
                    y={y}
                    width="22"
                    height="20"
                    rx="5"
                    fill={isTarget ? '#DC2626' : 'var(--bg-card)'}
                    stroke={isTarget ? '#B91C1C' : 'var(--border-strong)'}
                    strokeWidth="1.4"
                  />
                  {isTarget && (
                    <path d="M38 28 L33 35 H37 L36 40 L41 33 H37 Z" fill="#FFFFFF" className="art-pulse-core" />
                  )}
                </g>
              );
            })}
          </g>
        </svg>
      );

    case 'direction-dash':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          <circle cx="80" cy="46" r="30" fill="var(--bg-card)" stroke="#DC2626" strokeWidth="2.2" />
          {/* Bold compass arrow */}
          <g className="art-float-slow">
            <path d="M62 46 H96 M85 34 L97 46 L85 58" fill="none" stroke="#DC2626" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
          </g>
          {/* Reverse mini chevron */}
          <circle cx="118" cy="24" r="10" fill="#0369A1" />
          <path d="M122 24 H114 M117 20 L113 24 L117 28" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'sort-rush':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          {[
            { x: 24, y: 46, h: 24, label: '3' },
            { x: 54, y: 36, h: 34, label: '12' },
            { x: 84, y: 26, h: 44, label: '27' },
            { x: 114, y: 16, h: 54, label: '48' },
          ].map((b, i) => (
            <g key={b.label} className={i === 3 ? 'art-float-slow' : ''}>
              <rect
                x={b.x}
                y={b.y}
                width="22"
                height={b.h}
                rx="6"
                fill={i < 2 ? 'var(--bg-card)' : '#DC2626'}
                fillOpacity={i === 2 ? 0.65 : 1}
                stroke="#DC2626"
                strokeWidth="1.6"
              />
              <text
                x={b.x + 11}
                y={b.y + 15}
                textAnchor="middle"
                fill={i < 2 ? 'var(--text-primary)' : '#FFFFFF'}
                fontSize="10"
                fontWeight="800"
                fontFamily="ui-monospace, monospace"
              >
                {b.label}
              </text>
            </g>
          ))}
        </svg>
      );

    // =========================================================================
    // LANGUAGE (7)
    // =========================================================================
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
          <line x1="34" y1="73" x2="126" y2="73" stroke="#7E22CE" strokeOpacity="0.28" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="18 8" />
        </svg>
      );

    case 'synonym-clash':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          <path d="M68 38 Q80 31 92 38" fill="none" stroke="#7E22CE" strokeWidth="1.8" strokeLinecap="round" opacity="0.6" />
          <path d="M68 54 Q80 61 92 54" fill="none" stroke="#7E22CE" strokeWidth="1.8" strokeLinecap="round" opacity="0.6" />
          <rect x="18" y="29" width="48" height="34" rx="9" fill="var(--bg-card)" stroke="#7E22CE" strokeWidth="1.8" />
          <line x1="28" y1="43" x2="56" y2="43" stroke="#7E22CE" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="33" y1="51" x2="51" y2="51" stroke="#7E22CE" strokeOpacity="0.4" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="94" y="29" width="48" height="34" rx="9" fill="#7E22CE" />
          <line x1="104" y1="43" x2="132" y2="43" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="109" y1="51" x2="127" y2="51" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="80" cy="46" r="8" fill="var(--bg-card)" stroke="#7E22CE" strokeWidth="1.8" className="art-pulse-core" />
          <path d="M76.5 46 H83.5" stroke="#7E22CE" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'word-analogy':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          {/* Top pair A -> B */}
          <rect x="24" y="16" width="44" height="22" rx="6" fill="var(--bg-card)" stroke="#7E22CE" strokeWidth="1.6" />
          <text x="46" y="31" textAnchor="middle" fill="var(--cat-language-text)" fontSize="10" fontWeight="800">A</text>
          <path d="M72 27 H88 M84 23 L88 27 L84 31" fill="none" stroke="#7E22CE" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="92" y="16" width="44" height="22" rx="6" fill="var(--bg-card)" stroke="#7E22CE" strokeWidth="1.6" />
          <text x="114" y="31" textAnchor="middle" fill="var(--cat-language-text)" fontSize="10" fontWeight="800">B</text>
          {/* Bottom pair C -> ? */}
          <rect x="24" y="54" width="44" height="22" rx="6" fill="var(--bg-card)" stroke="var(--border-strong)" strokeWidth="1.6" />
          <text x="46" y="69" textAnchor="middle" fill="var(--text-primary)" fontSize="10" fontWeight="800">C</text>
          <path d="M72 65 H88 M84 61 L88 65 L84 69" fill="none" stroke="#7E22CE" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <g className="art-pulse-core" style={{ transformOrigin: '114px 65px' }}>
            <rect x="92" y="54" width="44" height="22" rx="6" fill="#7E22CE" />
            <text x="114" y="69" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="900">?</text>
          </g>
        </svg>
      );

    case 'odd-word':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          <rect x="26" y="16" width="50" height="26" rx="7" fill="var(--bg-card)" stroke="var(--border-strong)" strokeWidth="1.5" />
          <line x1="36" y1="29" x2="66" y2="29" stroke="#7E22CE" strokeOpacity="0.45" strokeWidth="3" strokeLinecap="round" />
          <rect x="84" y="16" width="50" height="26" rx="7" fill="var(--bg-card)" stroke="var(--border-strong)" strokeWidth="1.5" />
          <line x1="94" y1="29" x2="124" y2="29" stroke="#7E22CE" strokeOpacity="0.45" strokeWidth="3" strokeLinecap="round" />
          <rect x="26" y="50" width="50" height="26" rx="7" fill="var(--bg-card)" stroke="var(--border-strong)" strokeWidth="1.5" />
          <line x1="36" y1="63" x2="66" y2="63" stroke="#7E22CE" strokeOpacity="0.45" strokeWidth="3" strokeLinecap="round" />
          {/* Outlier word plaque */}
          <g className="art-float-slow">
            <rect x="84" y="50" width="50" height="26" rx="7" fill="#7E22CE" />
            <text x="109" y="67" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="800" fontFamily="ui-monospace, monospace">ODD</text>
          </g>
        </svg>
      );

    case 'spelling-guard':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          <rect x="24" y="22" width="112" height="48" rx="11" fill="var(--bg-card)" stroke="#7E22CE" strokeWidth="1.8" />
          <text x="72" y="51" textAnchor="middle" fill="var(--text-primary)" fontSize="18" fontWeight="800" fontFamily="Georgia, serif">Abc</text>
          {/* Red proof squiggle */}
          <path d="M44 58 Q50 54 56 58 T68 58 T80 58 T92 58" fill="none" stroke="#DC2626" strokeWidth="2" strokeLinecap="round" />
          {/* Check seal */}
          <circle cx="116" cy="46" r="12" fill="#7E22CE" className="art-pulse-core" />
          <path d="M111 46.5 L114.5 50 L122 42" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'letter-link':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          <rect x="16" y="31" width="38" height="30" rx="8" fill="var(--bg-card)" stroke="var(--border-strong)" strokeWidth="1.6" />
          <text x="35" y="50" textAnchor="middle" fill="var(--text-primary)" fontSize="10" fontWeight="800">SUN</text>
          <g className="art-pulse-core" style={{ transformOrigin: '80px 46px' }}>
            <rect x="61" y="28" width="38" height="36" rx="8" fill="#7E22CE" />
            <text x="80" y="51" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="900">?</text>
          </g>
          <rect x="106" y="31" width="38" height="30" rx="8" fill="var(--bg-card)" stroke="var(--border-strong)" strokeWidth="1.6" />
          <text x="125" y="50" textAnchor="middle" fill="var(--text-primary)" fontSize="10" fontWeight="800">BOX</text>
        </svg>
      );

    case 'context-fill':
      return (
        <svg viewBox="0 0 160 92" className={`game-art-svg ${className}`} aria-hidden="true">
          <rect x="22" y="18" width="116" height="56" rx="11" fill="var(--bg-card)" stroke="#7E22CE" strokeWidth="1.8" />
          <line x1="34" y1="34" x2="112" y2="34" stroke="var(--border-strong)" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="34" y1="48" x2="62" y2="48" stroke="var(--border-strong)" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="68" y="40" width="38" height="16" rx="5" fill="#7E22CE" className="art-pulse-core" />
          <line x1="112" y1="48" x2="126" y2="48" stroke="var(--border-strong)" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="34" y1="62" x2="96" y2="62" stroke="var(--border-strong)" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );

    // Spatial & Visual (13)
    case 'cube-fold':
    case 'symmetry-mirror':
    case 'tangram-fit':
    case 'isometric-blocks':
    case 'paper-punch':
    case 'angle-gauge':
    case 'maze-navigator':
    case 'shadow-cast':
    case 'shape-slice':
    case 'color-gradient':
    case 'embedded-shape':
    case 'path-compass':
    case 'area-judge':
      return renderSpatialArtwork(gameId as SpatialGameId, className);

    // Party Local Multiplayer (20)
    case 'party-reaction-duel':
    case 'party-tug-of-war':
    case 'party-hot-potato':
    case 'party-impostor':
    case 'party-wavelength':
    case 'party-dots-boxes':
    case 'party-connect-four':
    case 'party-memory-duel':
    case 'party-math-clash':
    case 'party-taboo-clue':
    case 'party-color-slap':
    case 'party-nim-stones':
    case 'party-bluff-dice':
    case 'party-air-hockey':
    case 'party-ping-pong':
    case 'party-spinner-war':
    case 'party-sumo':
    case 'party-penalty-kicks':
    case 'party-snakes':
    case 'party-ultimate-ttt':
    case 'party-guess-person':
    case 'party-guess-animal':
      return renderPartyArtwork(gameId as PartyGameId, className);

    // Almanac Zen Puzzles (13)
    case 'almanac-kings':
    case 'almanac-mambo':
    case 'almanac-tower':
    case 'almanac-shikaku':
    case 'almanac-lits':
    case 'almanac-mosaic':
    case 'almanac-pipes':
    case 'almanac-sets':
    case 'almanac-kami':
    case 'almanac-plates':
    case 'almanac-bridges':
    case 'almanac-atoms':
    case 'almanac-snap':
      return renderAlmanacArtwork(gameId as AlmanacGameId, className);

    // Expanded Cognitive Domains (32)
    case 'word-recall':
    case 'color-grid-memory':
    case 'story-order':
    case 'missing-tile':
    case 'dual-position':
    case 'face-name-match':
    case 'prime-hunter':
    case 'equation-builder':
    case 'roman-numerals':
    case 'ratio-scale':
    case 'clock-math':
    case 'change-blink':
    case 'count-glimpse':
    case 'number-cancel':
    case 'split-watch':
    case 'trail-switch':
    case 'lights-flip':
    case 'scale-deduce':
    case 'knights-knaves':
    case 'mini-sudoku':
    case 'order-clues':
    case 'set-finder':
    case 'parity-dash':
    case 'stop-zone':
    case 'quick-category':
    case 'key-sprint':
    case 'size-clash':
    case 'prefix-forge':
    case 'rhyme-rush':
    case 'idiom-decode':
    case 'letter-drop':
    case 'word-ladder':
      return renderExtraCognitiveArtwork(gameId as ExtraCognitiveGameId, className);
  }
}

import type { ReactElement } from 'react';

export type PartyGameId =
  | 'party-reaction-duel'
  | 'party-tug-of-war'
  | 'party-hot-potato'
  | 'party-impostor'
  | 'party-wavelength'
  | 'party-dots-boxes'
  | 'party-connect-four'
  | 'party-memory-duel'
  | 'party-math-clash'
  | 'party-taboo-clue'
  | 'party-color-slap'
  | 'party-nim-stones'
  | 'party-bluff-dice'
  | 'party-air-hockey'
  | 'party-ping-pong'
  | 'party-spinner-war'
  | 'party-sumo'
  | 'party-penalty-kicks'
  | 'party-snakes'
  | 'party-ultimate-ttt'
  | 'party-guess-person'
  | 'party-guess-animal';

export function renderPartyArtwork(gameId: PartyGameId, className = ''): ReactElement {
  const cls = `game-art-svg ${className}`;
  switch (gameId) {
    case 'party-reaction-duel':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <rect x="18" y="22" width="42" height="48" rx="9" fill="#3F51B5" />
          <rect x="100" y="22" width="42" height="48" rx="9" fill="#DB2777" />
          <text x="39" y="50" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="800">P1</text>
          <text x="121" y="50" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="800">P2</text>
          <circle cx="80" cy="46" r="14" fill="#15803D" stroke="#FFFFFF" strokeWidth="2.5" className="art-pulse-core" />
          <text x="80" y="50" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="900">GO</text>
        </svg>
      );

    case 'party-tug-of-war':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <line x1="22" y1="46" x2="138" y2="46" stroke="#D97706" strokeWidth="5" strokeLinecap="round" strokeDasharray="7 4" />
          <circle cx="28" cy="46" r="12" fill="#3F51B5" />
          <circle cx="132" cy="46" r="12" fill="#DB2777" />
          <polygon points="80,26 92,46 80,66 68,46" fill="#181715" className="art-balance-rock" />
          <text x="28" y="50" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="800">P1</text>
          <text x="132" y="50" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="800">P2</text>
        </svg>
      );

    case 'party-hot-potato':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <circle cx="76" cy="52" r="24" fill="#181715" />
          <rect x="70" y="23" width="12" height="8" rx="2" fill="#534F49" />
          <path d="M76 23 Q92 10 105 20" fill="none" stroke="#D97706" strokeWidth="3" strokeLinecap="round" />
          <circle cx="107" cy="21" r="7" fill="#DB2777" className="art-pulse-core" />
          <circle cx="67" cy="44" r="4.5" fill="#FFFFFF" fillOpacity="0.25" />
        </svg>
      );

    case 'party-impostor':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          {[36, 65, 95, 124].map((x, idx) => (
            <g key={x} className={idx === 2 ? 'art-float-slow' : ''}>
              <circle cx={x} cy="36" r="10" fill={idx === 2 ? '#DB2777' : '#3F51B5'} />
              <path d={`M${x - 13} 68 Q${x} 48 ${x + 13} 68 Z`} fill={idx === 2 ? '#DB2777' : '#3F51B5'} />
              {idx === 2 && (
                <text x={x} y="40" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="900">?</text>
              )}
            </g>
          ))}
        </svg>
      );

    case 'party-wavelength':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <path d="M32 68 A48 48 0 0 1 128 68" fill="none" stroke="var(--border-strong)" strokeWidth="14" strokeLinecap="round" />
          <path d="M62 24 A48 48 0 0 1 98 24" fill="none" stroke="#DB2777" strokeWidth="14" />
          <path d="M74 20 A48 48 0 0 1 86 20" fill="none" stroke="#15803D" strokeWidth="14" />
          <line x1="80" y1="68" x2="94" y2="28" stroke="var(--text-primary)" strokeWidth="3.5" strokeLinecap="round" className="art-balance-rock" />
          <circle cx="80" cy="68" r="6" fill="#DB2777" />
        </svg>
      );

    case 'party-dots-boxes':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <rect x="44" y="20" width="34" height="26" rx="4" fill="#3F51B5" fillOpacity="0.22" />
          <rect x="82" y="46" width="34" height="26" rx="4" fill="#DB2777" fillOpacity="0.22" />
          <path d="M44 20 H78 V46 H44 Z" fill="none" stroke="#3F51B5" strokeWidth="3" />
          <path d="M82 46 H116 V72 H82 Z" fill="none" stroke="#DB2777" strokeWidth="3" />
          {[44, 80, 116].map((x) =>
            [20, 46, 72].map((y) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="4" fill="var(--text-primary)" />
            )),
          )}
        </svg>
      );

    case 'party-connect-four':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <rect x="34" y="14" width="92" height="64" rx="10" fill="#1E293B" />
          {[
            [50, 62, '#3F51B5'], [70, 62, '#DB2777'], [90, 62, '#3F51B5'], [110, 62, '#DB2777'],
            [50, 46, '#DB2777'], [70, 46, '#DB2777'], [90, 46, '#3F51B5'], [110, 46, 'var(--bg-card)'],
            [50, 30, 'var(--bg-card)'], [70, 30, 'var(--bg-card)'], [90, 30, '#DB2777'], [110, 30, 'var(--bg-card)'],
          ].map(([cx, cy, fill], i) => (
            <circle key={i} cx={Number(cx)} cy={Number(cy)} r="6.5" fill={String(fill)} />
          ))}
        </svg>
      );

    case 'party-memory-duel':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <rect x="28" y="18" width="44" height="56" rx="8" fill="#3F51B5" transform="rotate(-6 50 46)" />
          <rect x="88" y="18" width="44" height="56" rx="8" fill="#DB2777" transform="rotate(6 110 46)" className="art-float-slow" />
          <text x="50" y="52" textAnchor="middle" fill="#FFFFFF" fontSize="18">★</text>
          <text x="110" y="52" textAnchor="middle" fill="#FFFFFF" fontSize="18">★</text>
          <text x="80" y="51" textAnchor="middle" fill="var(--text-primary)" fontSize="11" fontWeight="900">VS</text>
        </svg>
      );

    case 'party-math-clash':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <rect x="18" y="20" width="38" height="52" rx="8" fill="#3F51B5" />
          <rect x="104" y="20" width="38" height="52" rx="8" fill="#DB2777" />
          <rect x="60" y="26" width="40" height="40" rx="8" fill="var(--bg-card)" stroke="#D97706" strokeWidth="2" />
          <text x="80" y="51" textAnchor="middle" fill="var(--text-primary)" fontSize="13" fontWeight="800" fontFamily="ui-monospace, monospace">7×8</text>
          <text x="37" y="50" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="800">56</text>
          <text x="123" y="50" textAnchor="middle" fill="#FFFFFF" fontSize="12" fontWeight="800">56</text>
        </svg>
      );

    case 'party-taboo-clue':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <rect x="44" y="12" width="72" height="68" rx="9" fill="var(--bg-card)" stroke="#DB2777" strokeWidth="2" />
          <rect x="44" y="12" width="72" height="22" rx="7" fill="#DB2777" />
          <text x="80" y="27" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="800">SECRET</text>
          <line x1="56" y1="47" x2="104" y2="47" stroke="#DC2626" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="56" y1="58" x2="96" y2="58" stroke="#DC2626" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
          <line x1="56" y1="69" x2="100" y2="69" stroke="#DC2626" strokeWidth="2.5" strokeLinecap="round" opacity="0.45" />
        </svg>
      );

    case 'party-color-slap':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <rect x="34" y="18" width="92" height="56" rx="12" fill="var(--bg-card)" stroke="#DB2777" strokeWidth="2" />
          <text x="80" y="53" textAnchor="middle" fill="#15803D" fontSize="18" fontWeight="900">GREEN</text>
          <circle cx="24" cy="46" r="10" fill="#3F51B5" className="art-pulse-core" />
          <circle cx="136" cy="46" r="10" fill="#DB2777" className="art-pulse-core" />
        </svg>
      );

    case 'party-nim-stones':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          {[68, 92].map((x) => <circle key={`r1-${x}`} cx={x} cy="24" r="7" fill="#3F51B5" />)}
          {[56, 80, 104].map((x) => <circle key={`r2-${x}`} cx={x} cy="46" r="7" fill="#DB2777" />)}
          {[44, 68, 92, 116].map((x, i) => (
            <circle key={`r3-${x}`} cx={x} cy="68" r="7" fill={i === 3 ? '#D97706' : '#3F51B5'} className={i === 3 ? 'art-pulse-core' : ''} />
          ))}
        </svg>
      );

    case 'party-bluff-dice':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <g transform="rotate(-8 56 46)">
            <rect x="32" y="22" width="44" height="44" rx="9" fill="var(--bg-card)" stroke="#3F51B5" strokeWidth="2.4" />
            <circle cx="44" cy="34" r="4" fill="#3F51B5" />
            <circle cx="54" cy="44" r="4" fill="#3F51B5" />
            <circle cx="64" cy="54" r="4" fill="#3F51B5" />
          </g>
          <g transform="rotate(8 104 46)" className="art-float-slow">
            <rect x="84" y="22" width="44" height="44" rx="9" fill="var(--bg-card)" stroke="#DB2777" strokeWidth="2.4" />
            <circle cx="96" cy="34" r="4" fill="#DB2777" />
            <circle cx="116" cy="34" r="4" fill="#DB2777" />
            <circle cx="96" cy="54" r="4" fill="#DB2777" />
            <circle cx="116" cy="54" r="4" fill="#DB2777" />
          </g>
        </svg>
      );

    case 'party-air-hockey':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <rect x="24" y="14" width="112" height="64" rx="12" fill="#0F172A" stroke="#334155" strokeWidth="2.5" />
          <line x1="80" y1="14" x2="80" y2="78" stroke="#64748B" strokeWidth="1.6" strokeDasharray="4 4" />
          <circle cx="80" cy="46" r="14" fill="none" stroke="#64748B" strokeWidth="1.5" />
          <circle cx="48" cy="46" r="12" fill="#3F51B5" stroke="#FFFFFF" strokeWidth="2.2" />
          <circle cx="112" cy="46" r="12" fill="#DB2777" stroke="#FFFFFF" strokeWidth="2.2" />
          <circle cx="78" cy="36" r="7" fill="#F59E0B" className="art-pulse-core" />
        </svg>
      );

    case 'party-ping-pong':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <rect x="24" y="14" width="112" height="64" rx="10" fill="#0B3B2E" stroke="#15803D" strokeWidth="2" />
          <line x1="80" y1="14" x2="80" y2="78" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="2" strokeDasharray="4 4" />
          <rect x="34" y="28" width="9" height="32" rx="4.5" fill="#3F51B5" />
          <rect x="117" y="34" width="9" height="32" rx="4.5" fill="#DB2777" />
          <circle cx="82" cy="44" r="6" fill="#FEF08A" className="art-float-slow" />
        </svg>
      );

    case 'party-spinner-war':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <circle cx="80" cy="46" r="34" fill="#1E293B" stroke="#F59E0B" strokeWidth="3" />
          <g className="art-float-slow">
            <circle cx="64" cy="44" r="13" fill="#3F51B5" stroke="#FFFFFF" strokeWidth="2" />
            <circle cx="64" cy="44" r="4" fill="#FEF08A" />
          </g>
          <circle cx="96" cy="48" r="13" fill="#DB2777" stroke="#FFFFFF" strokeWidth="2" />
          <circle cx="96" cy="48" r="4" fill="#FEF08A" />
          <path d="M77 38 L83 46 L76 53" fill="none" stroke="#FEF08A" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case 'party-sumo':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <circle cx="80" cy="46" r="34" fill="#E7D8C3" stroke="#92400E" strokeWidth="4" />
          <circle cx="63" cy="46" r="15" fill="#3F51B5" stroke="#FFFFFF" strokeWidth="2.2" />
          <circle cx="97" cy="46" r="15" fill="#DB2777" stroke="#FFFFFF" strokeWidth="2.2" />
          <circle cx="80" cy="46" r="5" fill="#F59E0B" className="art-pulse-core" />
        </svg>
      );

    case 'party-penalty-kicks':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <rect x="26" y="14" width="108" height="52" rx="5" fill="#15803D" fillOpacity="0.18" stroke="#15803D" strokeWidth="3.2" />
          <line x1="62" y1="14" x2="62" y2="66" stroke="#15803D" strokeOpacity="0.25" strokeWidth="1.5" />
          <line x1="98" y1="14" x2="98" y2="66" stroke="#15803D" strokeOpacity="0.25" strokeWidth="1.5" />
          <circle cx="110" cy="30" r="9" fill="#DB2777" fillOpacity="0.85" />
          <circle cx="52" cy="34" r="9" fill="#FFFFFF" stroke="#181715" strokeWidth="2.2" className="art-float-slow" />
          <rect x="20" y="66" width="120" height="14" rx="4" fill="#15803D" />
        </svg>
      );

    case 'party-snakes':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <rect x="24" y="14" width="112" height="64" rx="10" fill="#0F172A" />
          <polyline points="38,62 38,34 68,34" fill="none" stroke="#3F51B5" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
          <polyline points="122,30 122,58 92,58" fill="none" stroke="#DB2777" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="80" cy="46" r="6" fill="#F59E0B" className="art-pulse-core" />
        </svg>
      );

    case 'party-ultimate-ttt':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <g transform="translate(46 12)">
            <rect x="0" y="0" width="68" height="68" rx="8" fill="var(--bg-card)" stroke="#DB2777" strokeWidth="2" />
            <line x1="22.6" y1="4" x2="22.6" y2="64" stroke="var(--border-strong)" strokeWidth="2" />
            <line x1="45.3" y1="4" x2="45.3" y2="64" stroke="var(--border-strong)" strokeWidth="2" />
            <line x1="4" y1="22.6" x2="64" y2="22.6" stroke="var(--border-strong)" strokeWidth="2" />
            <line x1="4" y1="45.3" x2="64" y2="45.3" stroke="var(--border-strong)" strokeWidth="2" />
            <text x="11" y="16" textAnchor="middle" fill="#3F51B5" fontSize="14" fontWeight="900">X</text>
            <text x="34" y="39" textAnchor="middle" fill="#DB2777" fontSize="14" fontWeight="900" className="art-pulse-core">O</text>
            <text x="56" y="61" textAnchor="middle" fill="#3F51B5" fontSize="14" fontWeight="900">X</text>
          </g>
        </svg>
      );

    case 'party-guess-person':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          {/* Two flipped/active portrait cards */}
          <rect x="24" y="16" width="38" height="58" rx="8" fill="var(--bg-card)" stroke="#3F51B5" strokeWidth="2" />
          <circle cx="43" cy="36" r="10" fill="#F2C6A0" />
          <path d="M31 66 C31 54 55 54 55 66 Z" fill="#3F51B5" />
          <rect x="35" y="33" width="6.5" height="5" rx="1.5" fill="none" stroke="#0F172A" strokeWidth="1.5" />
          <rect x="44.5" y="33" width="6.5" height="5" rx="1.5" fill="none" stroke="#0F172A" strokeWidth="1.5" />

          <g className="art-float-slow">
            <rect x="98" y="16" width="38" height="58" rx="8" fill="#DB2777" />
            <text x="117" y="53" textAnchor="middle" fill="#FFFFFF" fontSize="26" fontWeight="900">?</text>
          </g>

          <circle cx="80" cy="46" r="11" fill="var(--bg-card)" stroke="#D97706" strokeWidth="2" className="art-pulse-core" />
          <text x="80" y="50" textAnchor="middle" fill="#D97706" fontSize="9.5" fontWeight="900">Y/N</text>
        </svg>
      );

    case 'party-guess-animal':
      return (
        <svg viewBox="0 0 160 92" className={cls} aria-hidden="true">
          <rect x="24" y="16" width="38" height="58" rx="8" fill="var(--bg-card)" stroke="#15803D" strokeWidth="2" />
          <polygon points="31,24 38,32 30,36" fill="#EA580C" />
          <polygon points="55,24 48,32 56,36" fill="#EA580C" />
          <circle cx="43" cy="45" r="13" fill="#F97316" />
          <circle cx="38.5" cy="43" r="2" fill="#181715" />
          <circle cx="47.5" cy="43" r="2" fill="#181715" />
          <circle cx="43" cy="49" r="2.2" fill="#181715" />

          <g className="art-float-slow">
            <rect x="98" y="16" width="38" height="58" rx="8" fill="#0369A1" />
            <text x="117" y="53" textAnchor="middle" fill="#FFFFFF" fontSize="26" fontWeight="900">?</text>
          </g>

          <circle cx="80" cy="46" r="11" fill="var(--bg-card)" stroke="#DB2777" strokeWidth="2" className="art-pulse-core" />
          <text x="80" y="50" textAnchor="middle" fill="#DB2777" fontSize="9.5" fontWeight="900">Y/N</text>
        </svg>
      );
  }
}

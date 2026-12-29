interface AvatarSpec {
  label: string;
  bg: string;
  fg: string;
  accent: string;
  shape: 'grid' | 'bolt' | 'compass' | 'owl' | 'orbit' | 'target' | 'star' | 'prism' | 'crown' | 'flame';
}

const AVATAR_MAP: Record<string, AvatarSpec> = {
  '🧠': { label: 'Mosaic Mind', bg: '#EEF0FB', fg: '#3F51B5', accent: '#181715', shape: 'grid' },
  '⚡': { label: 'Spark Pulse', bg: '#FEF5E6', fg: '#D97706', accent: '#181715', shape: 'bolt' },
  '🦊': { label: 'Wayfinder', bg: '#FDECEC', fg: '#DC2626', accent: '#181715', shape: 'compass' },
  '🦉': { label: 'Night Scholar', bg: '#E8F4FA', fg: '#0369A1', accent: '#181715', shape: 'owl' },
  '🚀': { label: 'Orbital', bg: '#EEF0FB', fg: '#4338CA', accent: '#0369A1', shape: 'orbit' },
  '🎯': { label: 'Bullseye', bg: '#EBF7EF', fg: '#15803D', accent: '#181715', shape: 'target' },
  '🌟': { label: 'North Star', bg: '#F5EEFC', fg: '#7E22CE', accent: '#D97706', shape: 'star' },
  '💎': { label: 'Facet Prism', bg: '#E8F4FA', fg: '#0369A1', accent: '#3F51B5', shape: 'prism' },
  '🐉': { label: 'Laurel Crown', bg: '#FEF5E6', fg: '#B45309', accent: '#181715', shape: 'crown' },
  '🔥': { label: 'Ember Streak', bg: '#FDECEC', fg: '#B91C1C', accent: '#D97706', shape: 'flame' },
};

export function getAvatarLabel(avatarKey: string): string {
  return AVATAR_MAP[avatarKey]?.label ?? 'Mosaic Mind';
}

interface AvatarEmblemProps {
  avatar: string;
  size?: number;
  className?: string;
}

/**
 * Editorial Bauhaus geometric avatar emblems — crisp flat vector art, no generic emoji or neon gradients.
 */
export function AvatarEmblem({ avatar, size = 34, className = '' }: AvatarEmblemProps) {
  const spec = AVATAR_MAP[avatar] ?? AVATAR_MAP['🧠'];

  return (
    <span
      className={`avatar-emblem ${className}`.trim()}
      style={{ backgroundColor: spec.bg }}
      aria-hidden="true"
    >
      <svg width={size} height={size} viewBox="0 0 36 36" fill="none">
        {spec.shape === 'grid' && (
          <>
            <rect x="6" y="6" width="10.5" height="10.5" rx="3" fill={spec.fg} />
            <circle cx="24.5" cy="11.25" r="5.25" fill={spec.accent} />
            <circle cx="11.25" cy="24.75" r="5.25" fill={spec.accent} fillOpacity="0.22" stroke={spec.fg} strokeWidth="2" />
            <rect x="19.5" y="19.5" width="10.5" height="10.5" rx="3" fill={spec.fg} />
          </>
        )}
        {spec.shape === 'bolt' && (
          <>
            <circle cx="18" cy="18" r="13" fill={spec.fg} fillOpacity="0.16" />
            <path d="M20.5 6.5L11 19.5H18L15.5 29.5L25 16.5H18L20.5 6.5Z" fill={spec.fg} />
          </>
        )}
        {spec.shape === 'compass' && (
          <>
            <circle cx="18" cy="18" r="12" stroke={spec.accent} strokeWidth="2" />
            <polygon points="18,8 22.5,18 18,28 13.5,18" fill={spec.fg} />
            <circle cx="18" cy="18" r="2.5" fill="#FFFFFF" />
          </>
        )}
        {spec.shape === 'owl' && (
          <>
            <circle cx="13" cy="16" r="5.5" fill="#FFFFFF" stroke={spec.fg} strokeWidth="2.2" />
            <circle cx="23" cy="16" r="5.5" fill="#FFFFFF" stroke={spec.fg} strokeWidth="2.2" />
            <circle cx="13" cy="16" r="2.2" fill={spec.accent} />
            <circle cx="23" cy="16" r="2.2" fill={spec.accent} />
            <polygon points="18,19 21,24 15,24" fill={spec.fg} />
          </>
        )}
        {spec.shape === 'orbit' && (
          <>
            <ellipse cx="18" cy="18" rx="13" ry="6.5" transform="rotate(-28 18 18)" stroke={spec.accent} strokeWidth="2" />
            <circle cx="18" cy="18" r="6" fill={spec.fg} />
            <circle cx="28" cy="12" r="3" fill={spec.accent} />
          </>
        )}
        {spec.shape === 'target' && (
          <>
            <circle cx="18" cy="18" r="12" stroke={spec.fg} strokeWidth="2.2" />
            <circle cx="18" cy="18" r="7" stroke={spec.accent} strokeWidth="2" />
            <circle cx="18" cy="18" r="3" fill={spec.fg} />
          </>
        )}
        {spec.shape === 'star' && (
          <path
            d="M18 5.5L21.3 14.7L30.5 18L21.3 21.3L18 30.5L14.7 21.3L5.5 18L14.7 14.7L18 5.5Z"
            fill={spec.fg}
          />
        )}
        {spec.shape === 'prism' && (
          <>
            <polygon points="18,6 29,18 18,30 7,18" fill={spec.fg} />
            <polygon points="18,6 29,18 18,18" fill={spec.accent} fillOpacity="0.35" />
            <polygon points="18,13 23,18 18,23 13,18" fill="#FFFFFF" fillOpacity="0.88" />
          </>
        )}
        {spec.shape === 'crown' && (
          <>
            <path d="M7 25L9.5 12L15 18L18 10L21 18L26.5 12L29 25H7Z" fill={spec.fg} />
            <rect x="8" y="26.5" width="20" height="2.8" rx="1.4" fill={spec.accent} />
          </>
        )}
        {spec.shape === 'flame' && (
          <>
            <path d="M18 6C22.5 11.5 26 15.5 26 20.5C26 25.5 22.4 29.5 18 29.5C13.6 29.5 10 25.5 10 20.5C10 16.5 12.2 13.8 14.3 11.5C14.1 14 15.3 15.3 16.5 15.3C15.8 12.2 16.7 8.5 18 6Z" fill={spec.fg} />
            <circle cx="18" cy="22.5" r="3.5" fill={spec.accent} />
          </>
        )}
      </svg>
    </span>
  );
}

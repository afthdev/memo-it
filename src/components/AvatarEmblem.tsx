import {
  Brain,
  Compass,
  Crown,
  Feather,
  Flame,
  Gem,
  Rocket,
  Sparkles,
  Target,
  Zap,
  type LucideIcon,
} from 'lucide-react';

interface AvatarConfig {
  label: string;
  Icon: LucideIcon;
  bg: string;
}

const AVATAR_MAP: Record<string, AvatarConfig> = {
  '🧠': {
    label: 'Mind Lab',
    Icon: Brain,
    bg: 'linear-gradient(135deg, #0D9488 0%, #0EA5E9 100%)',
  },
  '⚡': {
    label: 'Volt Pulse',
    Icon: Zap,
    bg: 'linear-gradient(135deg, #D97706 0%, #EA580C 100%)',
  },
  '🦊': {
    label: 'Navigator',
    Icon: Compass,
    bg: 'linear-gradient(135deg, #EA580C 0%, #F59E0B 100%)',
  },
  '🦉': {
    label: 'Night Owl',
    Icon: Feather,
    bg: 'linear-gradient(135deg, #4F46E5 0%, #0EA5E9 100%)',
  },
  '🚀': {
    label: 'Velocity',
    Icon: Rocket,
    bg: 'linear-gradient(135deg, #0284C7 0%, #2563EB 100%)',
  },
  '🎯': {
    label: 'Precision',
    Icon: Target,
    bg: 'linear-gradient(135deg, #059669 0%, #0D9488 100%)',
  },
  '🌟': {
    label: 'Nova Spark',
    Icon: Sparkles,
    bg: 'linear-gradient(135deg, #9333EA 0%, #EC4899 100%)',
  },
  '💎': {
    label: 'Prism Core',
    Icon: Gem,
    bg: 'linear-gradient(135deg, #0891B2 0%, #6366F1 100%)',
  },
  '🐉': {
    label: 'Apex Crown',
    Icon: Crown,
    bg: 'linear-gradient(135deg, #B45309 0%, #D97706 100%)',
  },
  '🔥': {
    label: 'Ignite Streak',
    Icon: Flame,
    bg: 'linear-gradient(135deg, #DC2626 0%, #EA580C 100%)',
  },
};

export function getAvatarLabel(avatarKey: string): string {
  return AVATAR_MAP[avatarKey]?.label ?? 'Mind Lab';
}

interface AvatarEmblemProps {
  avatar: string;
  size?: number;
  className?: string;
}

export function AvatarEmblem({ avatar, size = 28, className = '' }: AvatarEmblemProps) {
  const config = AVATAR_MAP[avatar] ?? AVATAR_MAP['🧠'];
  const { Icon } = config;
  return (
    <span
      className={`avatar-emblem ${className}`.trim()}
      style={{ background: config.bg }}
      aria-hidden="true"
    >
      <Icon size={size} strokeWidth={2.1} color="#FFFFFF" />
    </span>
  );
}

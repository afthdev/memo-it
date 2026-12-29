export type CategoryId =
  | 'memory'
  | 'math'
  | 'focus'
  | 'logic'
  | 'speed'
  | 'language';

export type GameId =
  // Memory (7)
  | 'pattern-matrix'
  | 'sequence-echo'
  | 'number-span'
  | 'memory-pairs'
  | 'n-back-pulse'
  | 'path-recall'
  | 'icon-vault'
  // Math (7)
  | 'speed-arithmetic'
  | 'number-balance'
  | 'missing-operator'
  | 'fraction-sprint'
  | 'target-sum'
  | 'percent-pulse'
  | 'estimate-rush'
  // Focus (7)
  | 'stroop-clash'
  | 'odd-signal'
  | 'flanker-arrows'
  | 'go-no-go'
  | 'visual-search'
  | 'orbit-track'
  | 'schulte-grid'
  // Logic (7)
  | 'pattern-sequence'
  | 'rule-switch'
  | 'matrix-logic'
  | 'syllogism-check'
  | 'mental-rotation'
  | 'tower-stack'
  | 'circuit-gates'
  // Speed (7)
  | 'flash-reflex'
  | 'symbol-sprint'
  | 'symbol-digit'
  | 'twin-check'
  | 'color-tap'
  | 'direction-dash'
  | 'sort-rush'
  // Language (7)
  | 'word-scramble'
  | 'synonym-clash'
  | 'word-analogy'
  | 'odd-word'
  | 'spelling-guard'
  | 'letter-link'
  | 'context-fill';

export type Difficulty = 'casual' | 'standard' | 'intense';

export type ThemeMode = 'dark' | 'light';

export interface CategoryMeta {
  id: CategoryId;
  name: string;
  shortName: string;
  description: string;
  skillLabel: string;
  color: string;
  colorLight: string;
  gradient: string;
}

export interface GameMeta {
  id: GameId;
  category: CategoryId;
  title: string;
  tagline: string;
  instructions: string[];
  estimatedSec: number;
  scoringHint: string;
}

export interface GameResultPayload {
  rawScore: number;
  normalizedScore: number; // 0 to 1000
  accuracy: number; // 0 to 100
  durationSec: number;
  bestStreak: number;
  roundsCompleted: number;
  summaryStatLabel: string;
  summaryStatValue: string;
}

export interface GameSession extends GameResultPayload {
  id: string;
  gameId: GameId;
  category: CategoryId;
  dateKey: string; // YYYY-MM-DD (local)
  playedAt: string; // ISO timestamp
  isDaily: boolean;
  difficulty: Difficulty;
}

export interface DailyGameEntry {
  gameId: GameId;
  category: CategoryId;
  score: number;
  accuracy: number;
  playedAt: string;
}

export interface DailyRecord {
  dateKey: string;
  workoutGameIds: GameId[];
  completedGameIds: GameId[];
  scoresByCategory: Partial<Record<CategoryId, number>>;
  entriesByGame: Partial<Record<GameId, DailyGameEntry>>;
  dailyScore: number; // 0 to 1000
  completedAt?: string;
}

export interface UserProfile {
  name: string;
  avatar: string;
  createdAt: string;
  soundEnabled: boolean;
  theme: ThemeMode;
}

export interface BrainStoreData {
  version: 1;
  profile: UserProfile;
  sessions: GameSession[];
  dailyRecords: Record<string, DailyRecord>;
}

export interface DailyGraphPoint {
  dateKey: string;
  label: string;
  fullDateLabel: string;
  dailyScore: number;
  gamesPlayed: number;
  byCategory: Partial<Record<CategoryId, number>>;
  games: {
    gameId: GameId;
    title: string;
    category: CategoryId;
    score: number;
  }[];
}

export interface TotalTrendPoint {
  dateKey: string;
  label: string;
  totalBrainScore: number;
  byCategory: Record<CategoryId, number>;
  sessionsCount: number;
}

export interface BrainTier {
  name: string;
  minScore: number;
  nextScore: number | null;
  color: string;
  description: string;
}

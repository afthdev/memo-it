export type BrainCategoryId =
  | 'memory'
  | 'math'
  | 'focus'
  | 'logic'
  | 'speed'
  | 'language'
  | 'spatial';

export type CategoryId = BrainCategoryId | 'party';

export type GameId =
  // Memory (13)
  | 'pattern-matrix'
  | 'sequence-echo'
  | 'number-span'
  | 'memory-pairs'
  | 'n-back-pulse'
  | 'path-recall'
  | 'icon-vault'
  | 'word-recall'
  | 'color-grid-memory'
  | 'story-order'
  | 'missing-tile'
  | 'dual-position'
  | 'face-name-match'
  // Math (12)
  | 'speed-arithmetic'
  | 'number-balance'
  | 'missing-operator'
  | 'fraction-sprint'
  | 'target-sum'
  | 'percent-pulse'
  | 'estimate-rush'
  | 'prime-hunter'
  | 'equation-builder'
  | 'roman-numerals'
  | 'ratio-scale'
  | 'clock-math'
  // Focus (12)
  | 'stroop-clash'
  | 'odd-signal'
  | 'flanker-arrows'
  | 'go-no-go'
  | 'visual-search'
  | 'orbit-track'
  | 'schulte-grid'
  | 'change-blink'
  | 'count-glimpse'
  | 'number-cancel'
  | 'split-watch'
  | 'trail-switch'
  // Logic (13 + 8 Almanac = 21)
  | 'pattern-sequence'
  | 'rule-switch'
  | 'matrix-logic'
  | 'syllogism-check'
  | 'mental-rotation'
  | 'tower-stack'
  | 'circuit-gates'
  | 'lights-flip'
  | 'scale-deduce'
  | 'knights-knaves'
  | 'mini-sudoku'
  | 'order-clues'
  | 'set-finder'
  | 'almanac-kings'
  | 'almanac-mambo'
  | 'almanac-tower'
  | 'almanac-lits'
  | 'almanac-mosaic'
  | 'almanac-bridges'
  | 'almanac-atoms'
  | 'almanac-sets'
  // Focus Almanac (1)
  | 'almanac-snap'
  // Spatial Almanac (4)
  | 'almanac-shikaku'
  | 'almanac-pipes'
  | 'almanac-kami'
  | 'almanac-plates'
  // Speed (12)
  | 'flash-reflex'
  | 'symbol-sprint'
  | 'symbol-digit'
  | 'twin-check'
  | 'color-tap'
  | 'direction-dash'
  | 'sort-rush'
  | 'parity-dash'
  | 'stop-zone'
  | 'quick-category'
  | 'key-sprint'
  | 'size-clash'
  // Language (12)
  | 'word-scramble'
  | 'synonym-clash'
  | 'word-analogy'
  | 'odd-word'
  | 'spelling-guard'
  | 'letter-link'
  | 'context-fill'
  | 'prefix-forge'
  | 'rhyme-rush'
  | 'idiom-decode'
  | 'letter-drop'
  | 'word-ladder'
  // Spatial & Visual (13)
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
  | 'area-judge'
  // Party — Local Multiplayer, Unscored (20)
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
  | 'party-ultimate-ttt';

export type Difficulty = 'casual' | 'standard' | 'intense';

export type ThemeMode = 'dark' | 'light';

export type PartyPlayMode = 'split-screen' | 'shared-board' | 'pass-and-play';

export type GameCollection = 'almanac' | 'two-player';

export type OpponentMode = '2p' | 'ai';

export interface CategoryMeta {
  id: CategoryId;
  name: string;
  shortName: string;
  radarLabel: string;
  description: string;
  skillLabel: string;
  color: string;
  colorLight: string;
  gradient: string;
  countsForBrainScore: boolean;
}

export interface GameMeta {
  id: GameId;
  category: CategoryId;
  title: string;
  tagline: string;
  instructions: string[];
  estimatedSec: number;
  scoringHint: string;
  playersLabel?: string;
  playMode?: PartyPlayMode;
  collection?: GameCollection;
  supportsAi?: boolean;
  cupEligible?: boolean;
  zenFriendly?: boolean;
}

export interface PartyStandingItem {
  name: string;
  value: string;
  color?: string;
  isWinner?: boolean;
}

export interface GameResultPayload {
  rawScore: number;
  normalizedScore: number; // 0 to 1000 (ignored for unscored Party games)
  accuracy: number; // 0 to 100
  durationSec: number;
  bestStreak: number;
  roundsCompleted: number;
  summaryStatLabel: string;
  summaryStatValue: string;
  partyHeadline?: string;
  partyStandings?: PartyStandingItem[];
  partyWinnerIndex?: 0 | 1 | 'draw';
}

export interface GameSession extends GameResultPayload {
  id: string;
  gameId: GameId;
  category: BrainCategoryId;
  dateKey: string; // YYYY-MM-DD (local)
  playedAt: string; // ISO timestamp
  isDaily: boolean;
  difficulty: Difficulty;
}

export interface DailyGameEntry {
  gameId: GameId;
  category: BrainCategoryId;
  score: number;
  accuracy: number;
  playedAt: string;
}

export interface DailyRecord {
  dateKey: string;
  workoutGameIds: GameId[];
  completedGameIds: GameId[];
  scoresByCategory: Partial<Record<BrainCategoryId, number>>;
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
  byCategory: Partial<Record<BrainCategoryId, number>>;
  games: {
    gameId: GameId;
    title: string;
    category: BrainCategoryId;
    score: number;
  }[];
}

export interface TotalTrendPoint {
  dateKey: string;
  label: string;
  totalBrainScore: number;
  byCategory: Record<BrainCategoryId, number>;
  sessionsCount: number;
}

export interface BrainTier {
  name: string;
  minScore: number;
  nextScore: number | null;
  color: string;
  description: string;
}

import { CATEGORY_IDS, GAMES_BY_ID } from '../data/categories';
import type {
  BrainStoreData,
  CategoryId,
  DailyRecord,
  GameId,
  GameSession,
  ThemeMode,
  UserProfile,
} from '../types/brain';
import {
  calculateDailyCompositeScore,
  clampScore,
  ensureDailyRecord,
  getDailyWorkoutGameIds,
  getDateKey,
} from './scoring';

const STORAGE_KEY = 'memo-it:store:v1';
const MAX_SESSIONS = 1500;
const ALLOWED_AVATARS = ['🧠', '⚡', '🦊', '🦉', '🚀', '🎯', '🌟', '💎', '🐉', '🔥'];

export { ALLOWED_AVATARS };

export function sanitizeDisplayName(raw: string): string {
  // Strip control characters and clamp length to prevent layout abuse
  const cleaned = raw.replace(/[\u0000-\u001F\u007F<>]/g, '').trim().slice(0, 28);
  return cleaned.length > 0 ? cleaned : 'Brain Explorer';
}

export function sanitizeAvatar(raw: string): string {
  return ALLOWED_AVATARS.includes(raw) ? raw : '🧠';
}

export function createDefaultStore(): BrainStoreData {
  return {
    version: 1,
    profile: {
      name: 'Brain Explorer',
      avatar: '🧠',
      createdAt: new Date().toISOString(),
      soundEnabled: true,
      theme: 'dark',
    },
    sessions: [],
    dailyRecords: {},
  };
}

function isValidCategory(val: unknown): val is CategoryId {
  return typeof val === 'string' && CATEGORY_IDS.includes(val as CategoryId);
}

function isValidGameId(val: unknown): val is GameId {
  return typeof val === 'string' && Object.prototype.hasOwnProperty.call(GAMES_BY_ID, val);
}

function isValidDateKey(val: unknown): val is string {
  return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val);
}

function sanitizeSession(raw: unknown): GameSession | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!isValidGameId(obj.gameId) || !isValidCategory(obj.category) || !isValidDateKey(obj.dateKey)) {
    return null;
  }
  const themeDifficulty =
    obj.difficulty === 'casual' || obj.difficulty === 'standard' || obj.difficulty === 'intense'
      ? obj.difficulty
      : 'standard';

  return {
    id: typeof obj.id === 'string' && obj.id.length <= 80 ? obj.id : `s-${Date.now()}-${Math.random()}`,
    gameId: obj.gameId,
    category: obj.category,
    dateKey: obj.dateKey,
    playedAt: typeof obj.playedAt === 'string' ? obj.playedAt : new Date().toISOString(),
    rawScore: typeof obj.rawScore === 'number' && Number.isFinite(obj.rawScore) ? Math.max(0, Math.round(obj.rawScore)) : 0,
    normalizedScore: clampScore(Number(obj.normalizedScore)),
    accuracy: Math.max(0, Math.min(100, Math.round(Number(obj.accuracy) || 0))),
    durationSec: Math.max(1, Math.min(3600, Math.round(Number(obj.durationSec) || 30))),
    bestStreak: Math.max(0, Math.round(Number(obj.bestStreak) || 0)),
    roundsCompleted: Math.max(0, Math.round(Number(obj.roundsCompleted) || 0)),
    summaryStatLabel: typeof obj.summaryStatLabel === 'string' ? obj.summaryStatLabel.slice(0, 32) : 'Accuracy',
    summaryStatValue: typeof obj.summaryStatValue === 'string' ? obj.summaryStatValue.slice(0, 32) : '0%',
    isDaily: Boolean(obj.isDaily),
    difficulty: themeDifficulty,
  };
}

function sanitizeDailyRecord(dateKey: string, raw: unknown): DailyRecord | null {
  if (!isValidDateKey(dateKey) || !raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const workoutGameIds = Array.isArray(obj.workoutGameIds)
    ? obj.workoutGameIds.filter(isValidGameId)
    : getDailyWorkoutGameIds(dateKey);

  const completedGameIds = Array.isArray(obj.completedGameIds)
    ? Array.from(new Set(obj.completedGameIds.filter(isValidGameId)))
    : [];

  const scoresByCategory: Partial<Record<CategoryId, number>> = {};
  if (obj.scoresByCategory && typeof obj.scoresByCategory === 'object') {
    for (const [k, v] of Object.entries(obj.scoresByCategory as Record<string, unknown>)) {
      if (isValidCategory(k) && typeof v === 'number' && Number.isFinite(v)) {
        scoresByCategory[k] = clampScore(v);
      }
    }
  }

  const entriesByGame: DailyRecord['entriesByGame'] = {};
  if (obj.entriesByGame && typeof obj.entriesByGame === 'object') {
    for (const [k, v] of Object.entries(obj.entriesByGame as Record<string, unknown>)) {
      if (isValidGameId(k) && v && typeof v === 'object') {
        const entryObj = v as Record<string, unknown>;
        entriesByGame[k] = {
          gameId: k,
          category: GAMES_BY_ID[k].category,
          score: clampScore(Number(entryObj.score)),
          accuracy: Math.max(0, Math.min(100, Math.round(Number(entryObj.accuracy) || 0))),
          playedAt: typeof entryObj.playedAt === 'string' ? entryObj.playedAt : new Date().toISOString(),
        };
      }
    }
  }

  const dailyScore =
    typeof obj.dailyScore === 'number' && Number.isFinite(obj.dailyScore)
      ? clampScore(obj.dailyScore)
      : calculateDailyCompositeScore(scoresByCategory);

  return {
    dateKey,
    workoutGameIds: workoutGameIds.length === 6 ? workoutGameIds : getDailyWorkoutGameIds(dateKey),
    completedGameIds,
    scoresByCategory,
    entriesByGame,
    dailyScore,
    completedAt: typeof obj.completedAt === 'string' ? obj.completedAt : undefined,
  };
}

export function validateStoreData(raw: unknown): BrainStoreData {
  const fallback = createDefaultStore();
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Record<string, unknown>;

  const rawProfile = (obj.profile ?? {}) as Record<string, unknown>;
  const theme: ThemeMode = rawProfile.theme === 'light' ? 'light' : 'dark';
  const profile: UserProfile = {
    name: typeof rawProfile.name === 'string' ? sanitizeDisplayName(rawProfile.name) : fallback.profile.name,
    avatar: typeof rawProfile.avatar === 'string' ? sanitizeAvatar(rawProfile.avatar) : fallback.profile.avatar,
    createdAt: typeof rawProfile.createdAt === 'string' ? rawProfile.createdAt : fallback.profile.createdAt,
    soundEnabled: typeof rawProfile.soundEnabled === 'boolean' ? rawProfile.soundEnabled : true,
    theme,
  };

  const sessions: GameSession[] = Array.isArray(obj.sessions)
    ? obj.sessions
        .map(sanitizeSession)
        .filter((s): s is GameSession => s !== null)
        .slice(-MAX_SESSIONS)
    : [];

  const dailyRecords: Record<string, DailyRecord> = {};
  if (obj.dailyRecords && typeof obj.dailyRecords === 'object') {
    for (const [k, v] of Object.entries(obj.dailyRecords as Record<string, unknown>)) {
      const cleaned = sanitizeDailyRecord(k, v);
      if (cleaned) dailyRecords[k] = cleaned;
    }
  }

  return {
    version: 1,
    profile,
    sessions,
    dailyRecords,
  };
}

export function loadStore(): BrainStoreData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultStore();
    return validateStoreData(JSON.parse(raw));
  } catch {
    return createDefaultStore();
  }
}

export function saveStore(data: BrainStoreData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function recordCompletedSession(
  store: BrainStoreData,
  sessionInput: Omit<GameSession, 'id' | 'dateKey' | 'playedAt'>,
  now: Date = new Date(),
): { nextStore: BrainStoreData; savedSession: GameSession } {
  const dateKey = getDateKey(now);
  const playedAt = now.toISOString();
  const id = `sess-${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`;

  const savedSession: GameSession = {
    ...sessionInput,
    id,
    dateKey,
    playedAt,
    normalizedScore: clampScore(sessionInput.normalizedScore),
    accuracy: Math.max(0, Math.min(100, Math.round(sessionInput.accuracy))),
  };

  const sessions = [...store.sessions, savedSession].slice(-MAX_SESSIONS);
  const daily = ensureDailyRecord(store.dailyRecords, dateKey);

  // Update daily record whenever the played game belongs to today's workout OR improves today's category score
  const isPartOfWorkout = daily.workoutGameIds.includes(savedSession.gameId);
  const completedGameIds =
    isPartOfWorkout && !daily.completedGameIds.includes(savedSession.gameId)
      ? [...daily.completedGameIds, savedSession.gameId]
      : daily.completedGameIds;

  const prevCategoryScore = daily.scoresByCategory[savedSession.category] ?? 0;
  const scoresByCategory: Partial<Record<CategoryId, number>> = {
    ...daily.scoresByCategory,
    [savedSession.category]: Math.max(prevCategoryScore, savedSession.normalizedScore),
  };

  const prevGameEntry = daily.entriesByGame[savedSession.gameId];
  const entriesByGame: DailyRecord['entriesByGame'] = {
    ...daily.entriesByGame,
    [savedSession.gameId]:
      !prevGameEntry || savedSession.normalizedScore >= prevGameEntry.score
        ? {
            gameId: savedSession.gameId,
            category: savedSession.category,
            score: savedSession.normalizedScore,
            accuracy: savedSession.accuracy,
            playedAt,
          }
        : prevGameEntry,
  };

  const dailyScore = calculateDailyCompositeScore(scoresByCategory);
  const allWorkoutDone = daily.workoutGameIds.every((idItem) =>
    completedGameIds.includes(idItem),
  );

  const updatedDaily: DailyRecord = {
    ...daily,
    completedGameIds,
    scoresByCategory,
    entriesByGame,
    dailyScore,
    completedAt: allWorkoutDone ? daily.completedAt ?? playedAt : daily.completedAt,
  };

  const nextStore: BrainStoreData = {
    ...store,
    sessions,
    dailyRecords: {
      ...store.dailyRecords,
      [dateKey]: updatedDaily,
    },
  };

  return { nextStore, savedSession };
}

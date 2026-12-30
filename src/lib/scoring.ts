import {
  BRAIN_CATEGORY_IDS,
  CATEGORIES,
  GAMES_BY_CATEGORY,
  GAMES_BY_ID,
  isBrainCategory,
} from '../data/categories';
import type {
  BrainCategoryId,
  BrainStoreData,
  BrainTier,
  DailyGraphPoint,
  DailyRecord,
  GameId,
  GameSession,
  TotalTrendPoint,
} from '../types/brain';

export const BRAIN_TIERS: BrainTier[] = [
  {
    name: 'Novice Spark',
    minScore: 0,
    nextScore: 250,
    color: '#94A3B8',
    description: 'Just warming up the neural pathways.',
  },
  {
    name: 'Sharp Thinker',
    minScore: 250,
    nextScore: 450,
    color: '#38BDF8',
    description: 'Building consistent daily cognitive momentum.',
  },
  {
    name: 'Agile Tactician',
    minScore: 450,
    nextScore: 650,
    color: '#34D399',
    description: 'Strong multi-domain recall, math, focus, and spatial insight.',
  },
  {
    name: 'Cognitive Savant',
    minScore: 650,
    nextScore: 800,
    color: '#818CF8',
    description: 'High precision across complex mental challenges.',
  },
  {
    name: 'Neural Luminary',
    minScore: 800,
    nextScore: 920,
    color: '#FBBF24',
    description: 'Elite fluency across all seven cognitive categories.',
  },
  {
    name: 'Grandmaster Mind',
    minScore: 920,
    nextScore: null,
    color: '#F43F5E',
    description: 'Peak mastery across memory, math, focus, logic, speed, language, and spatial vision.',
  },
];

export function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1000, Math.round(value)));
}

export function getDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const dt = parseDateKey(dateKey);
  dt.setDate(dt.getDate() + deltaDays);
  return getDateKey(dt);
}

export function formatShortDate(dateKey: string): string {
  const dt = parseDateKey(dateKey);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatWeekdayShort(dateKey: string): string {
  const dt = parseDateKey(dateKey);
  return dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function createSeededRng(seedStr: string): () => number {
  let state = hashString(seedStr) || 1;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates a deterministic 7-game Daily Brain Training workout (1 game per scored brain category).
 * Party games are strictly excluded because they are unscored and for local fun only.
 */
export function getDailyWorkoutGameIds(dateKey: string): GameId[] {
  const rng = createSeededRng(`memo-it-daily-${dateKey}`);
  const dayNumber = Math.floor(parseDateKey(dateKey).getTime() / 86_400_000);

  return BRAIN_CATEGORY_IDS.map((category, idx) => {
    const games = GAMES_BY_CATEGORY[category];
    const pickIndex = (dayNumber + idx + Math.floor(rng() * games.length)) % games.length;
    return games[Math.abs(pickIndex) % games.length].id;
  });
}

export function ensureDailyRecord(
  dailyRecords: Record<string, DailyRecord>,
  dateKey: string,
): DailyRecord {
  const existing = dailyRecords[dateKey];
  if (existing) return existing;
  return {
    dateKey,
    workoutGameIds: getDailyWorkoutGameIds(dateKey),
    completedGameIds: [],
    scoresByCategory: {},
    entriesByGame: {},
    dailyScore: 0,
  };
}

export function calculateDailyCompositeScore(
  scoresByCategory: Partial<Record<BrainCategoryId, number>>,
): number {
  const values = BRAIN_CATEGORY_IDS.map((cat) => scoresByCategory[cat]).filter(
    (v): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0,
  );
  if (values.length === 0) return 0;
  const avg = values.reduce((sum, v) => sum + v, 0) / values.length;
  // Reward completing more of the 7 cognitive categories while still giving meaningful partial scores
  const completionFactor = 0.65 + 0.35 * (values.length / BRAIN_CATEGORY_IDS.length);
  return clampScore(avg * completionFactor);
}

/**
 * Computes the user's current Brain Score (0-1000) per cognitive category from recent sessions.
 * Uses exponentially decayed weighting over the latest 12 sessions + a small peak bonus.
 */
export function computeCategoryScores(sessions: GameSession[]): Record<BrainCategoryId, number> {
  const result = {} as Record<BrainCategoryId, number>;

  for (const cat of BRAIN_CATEGORY_IDS) {
    const catSessions = sessions
      .filter((s) => s.category === cat)
      .sort((a, b) => b.playedAt.localeCompare(a.playedAt))
      .slice(0, 12);

    if (catSessions.length === 0) {
      result[cat] = 0;
      continue;
    }

    let weightedSum = 0;
    let totalWeight = 0;
    let peak = 0;

    catSessions.forEach((s, index) => {
      const weight = Math.pow(0.84, index);
      weightedSum += s.normalizedScore * weight;
      totalWeight += weight;
      if (s.normalizedScore > peak) peak = s.normalizedScore;
    });

    const recentAvg = weightedSum / totalWeight;
    const blended = recentAvg * 0.8 + peak * 0.2;
    result[cat] = clampScore(blended);
  }

  return result;
}

export function computeTotalBrainScore(categoryScores: Record<BrainCategoryId, number>): number {
  const scores = BRAIN_CATEGORY_IDS.map((cat) => categoryScores[cat]);
  const played = scores.filter((s) => s > 0);
  if (played.length === 0) return 0;

  const playedAvg = played.reduce((sum, s) => sum + s, 0) / played.length;
  const overallAvg = scores.reduce((sum, s) => sum + s, 0) / BRAIN_CATEGORY_IDS.length;
  // Blend active category average with whole-brain coverage so training all 7 categories lifts total score
  return clampScore(playedAvg * 0.45 + overallAvg * 0.55);
}

export function getBrainTier(totalScore: number): BrainTier {
  let current = BRAIN_TIERS[0];
  for (const tier of BRAIN_TIERS) {
    if (totalScore >= tier.minScore) {
      current = tier;
    }
  }
  return current;
}

export function computeStreaks(
  dailyRecords: Record<string, DailyRecord>,
  sessions: GameSession[],
  todayKey: string,
): { currentStreak: number; longestStreak: number; activeDays: number } {
  const activeSet = new Set<string>();

  for (const [dateKey, rec] of Object.entries(dailyRecords)) {
    if (rec.completedGameIds.length > 0 || rec.dailyScore > 0) {
      activeSet.add(dateKey);
    }
  }
  for (const s of sessions) {
    if (isBrainCategory(s.category)) {
      activeSet.add(s.dateKey);
    }
  }

  const sortedDates = Array.from(activeSet).sort();
  if (sortedDates.length === 0) {
    return { currentStreak: 0, longestStreak: 0, activeDays: 0 };
  }

  // Longest streak
  let longestStreak = 1;
  let running = 1;
  for (let i = 1; i < sortedDates.length; i += 1) {
    const expectedNext = shiftDateKey(sortedDates[i - 1], 1);
    if (sortedDates[i] === expectedNext) {
      running += 1;
      if (running > longestStreak) longestStreak = running;
    } else {
      running = 1;
    }
  }

  // Current streak (counting back from today, or yesterday if user hasn't played yet today)
  let cursor = todayKey;
  if (!activeSet.has(cursor)) {
    const yesterday = shiftDateKey(todayKey, -1);
    if (activeSet.has(yesterday)) {
      cursor = yesterday;
    } else {
      return { currentStreak: 0, longestStreak, activeDays: sortedDates.length };
    }
  }

  let currentStreak = 0;
  while (activeSet.has(cursor)) {
    currentStreak += 1;
    cursor = shiftDateKey(cursor, -1);
  }

  return { currentStreak, longestStreak, activeDays: sortedDates.length };
}

/**
 * Builds the Daily Score Graph series over the last `days` calendar days (cognitive categories only).
 */
export function buildDailyGraphSeries(
  dailyRecords: Record<string, DailyRecord>,
  sessions: GameSession[],
  days: number,
  todayKey: string,
): DailyGraphPoint[] {
  const points: DailyGraphPoint[] = [];

  for (let offset = -(days - 1); offset <= 0; offset += 1) {
    const dateKey = shiftDateKey(todayKey, offset);
    const daySessions = sessions.filter(
      (s) => s.dateKey === dateKey && isBrainCategory(s.category),
    );
    const record = dailyRecords[dateKey];

    const byCategory: Partial<Record<BrainCategoryId, number>> = {};
    const bestByGame = new Map<GameId, { score: number; category: BrainCategoryId }>();

    if (record) {
      for (const cat of BRAIN_CATEGORY_IDS) {
        const val = record.scoresByCategory[cat];
        if (typeof val === 'number' && val > 0) {
          byCategory[cat] = clampScore(val);
        }
      }
      for (const entry of Object.values(record.entriesByGame)) {
        if (entry && isBrainCategory(entry.category)) {
          bestByGame.set(entry.gameId, { score: entry.score, category: entry.category });
        }
      }
    }

    for (const s of daySessions) {
      const prevCat = byCategory[s.category] ?? 0;
      if (s.normalizedScore > prevCat) {
        byCategory[s.category] = s.normalizedScore;
      }
      const prevGame = bestByGame.get(s.gameId);
      if (!prevGame || s.normalizedScore > prevGame.score) {
        bestByGame.set(s.gameId, { score: s.normalizedScore, category: s.category });
      }
    }

    const dailyScore =
      record && record.dailyScore > 0
        ? Math.max(record.dailyScore, calculateDailyCompositeScore(byCategory))
        : calculateDailyCompositeScore(byCategory);

    const games = Array.from(bestByGame.entries()).map(([gameId, info]) => ({
      gameId,
      title: GAMES_BY_ID[gameId]?.title ?? gameId,
      category: info.category,
      score: info.score,
    }));

    points.push({
      dateKey,
      label: formatShortDate(dateKey),
      fullDateLabel: formatWeekdayShort(dateKey),
      dailyScore,
      gamesPlayed: daySessions.length || games.length,
      byCategory,
      games,
    });
  }

  return points;
}

/**
 * Builds the cumulative Total Brain Score progression over the last `days` days for Profile analytics.
 */
export function buildTotalScoreTrend(
  sessions: GameSession[],
  days: number,
  todayKey: string,
): TotalTrendPoint[] {
  const points: TotalTrendPoint[] = [];
  const sorted = sessions
    .filter((s) => isBrainCategory(s.category))
    .sort((a, b) => a.playedAt.localeCompare(b.playedAt));

  for (let offset = -(days - 1); offset <= 0; offset += 1) {
    const dateKey = shiftDateKey(todayKey, offset);
    const upToDay = sorted.filter((s) => s.dateKey <= dateKey);
    const byCategory = computeCategoryScores(upToDay);
    const totalBrainScore = computeTotalBrainScore(byCategory);
    const sessionsCount = sorted.filter((s) => s.dateKey === dateKey).length;

    points.push({
      dateKey,
      label: formatShortDate(dateKey),
      totalBrainScore,
      byCategory,
      sessionsCount,
    });
  }

  return points;
}

export function getPersonalBests(sessions: GameSession[]): Partial<Record<GameId, number>> {
  const bests: Partial<Record<GameId, number>> = {};
  for (const s of sessions) {
    if (!isBrainCategory(s.category)) continue;
    const current = bests[s.gameId] ?? 0;
    if (s.normalizedScore > current) {
      bests[s.gameId] = s.normalizedScore;
    }
  }
  return bests;
}

export function getProfileSummaryStats(data: BrainStoreData, todayKey: string) {
  const brainSessions = data.sessions.filter((s) => isBrainCategory(s.category));
  const categoryScores = computeCategoryScores(brainSessions);
  const totalBrainScore = computeTotalBrainScore(categoryScores);
  const tier = getBrainTier(totalBrainScore);
  const streaks = computeStreaks(data.dailyRecords, brainSessions, todayKey);
  const totalSessions = brainSessions.length;
  const totalMinutes = Math.round(
    brainSessions.reduce((sum, s) => sum + s.durationSec, 0) / 60,
  );
  const avgAccuracy =
    totalSessions > 0
      ? Math.round(
          brainSessions.reduce((sum, s) => sum + s.accuracy, 0) / totalSessions,
        )
      : 0;

  let strongestCategory: BrainCategoryId | null = null;
  let weakestCategory: BrainCategoryId | null = null;
  let maxVal = -1;
  let minVal = 1001;

  for (const cat of BRAIN_CATEGORY_IDS) {
    const val = categoryScores[cat];
    if (val > 0 && val > maxVal) {
      maxVal = val;
      strongestCategory = cat;
    }
    if (val > 0 && val < minVal) {
      minVal = val;
      weakestCategory = cat;
    }
  }

  return {
    categoryScores,
    totalBrainScore,
    tier,
    ...streaks,
    totalSessions,
    totalMinutes,
    avgAccuracy,
    strongestCategory: strongestCategory ? CATEGORIES[strongestCategory] : null,
    weakestCategory: weakestCategory ? CATEGORIES[weakestCategory] : null,
  };
}

/**
 * Generates 14 days of realistic sample brain-training data across all 7 cognitive domains.
 */
export function generateSampleHistory(todayKey: string): {
  sessions: GameSession[];
  dailyRecords: Record<string, DailyRecord>;
} {
  const rng = createSeededRng(`sample-${todayKey}`);
  const sessions: GameSession[] = [];
  const dailyRecords: Record<string, DailyRecord> = {};

  const baselines: Record<BrainCategoryId, number> = {
    memory: 540,
    math: 610,
    focus: 510,
    logic: 580,
    speed: 560,
    language: 530,
    spatial: 550,
  };

  for (let offset = -13; offset <= 0; offset += 1) {
    const dateKey = shiftDateKey(todayKey, offset);
    // Skip 1 day around day -9 to look realistic
    if (offset === -9) continue;

    const workoutGameIds = getDailyWorkoutGameIds(dateKey);
    const countToComplete = offset === 0 ? 5 : offset % 4 === 0 ? 6 : 7;
    const pickedGames = workoutGameIds.slice(0, countToComplete);

    const scoresByCategory: Partial<Record<BrainCategoryId, number>> = {};
    const entriesByGame: DailyRecord['entriesByGame'] = {};

    pickedGames.forEach((gameId, idx) => {
      const meta = GAMES_BY_ID[gameId];
      if (!isBrainCategory(meta.category)) return;
      const cat = meta.category;
      const progression = (offset + 13) * 14;
      const noise = Math.round((rng() - 0.35) * 140);
      const score = clampScore(baselines[cat] + progression + noise);
      const accuracy = Math.max(68, Math.min(99, Math.round(74 + (score / 1000) * 24)));
      const playedDate = parseDateKey(dateKey);
      playedDate.setHours(8 + idx, Math.floor(rng() * 55), 0, 0);
      const playedAt = playedDate.toISOString();

      sessions.push({
        id: `sample-${dateKey}-${gameId}`,
        gameId,
        category: cat,
        dateKey,
        playedAt,
        rawScore: Math.round(score * 1.4),
        normalizedScore: score,
        accuracy,
        durationSec: meta.estimatedSec,
        bestStreak: Math.max(3, Math.round(score / 75)),
        roundsCompleted: Math.max(6, Math.round(score / 60)),
        summaryStatLabel: 'Accuracy',
        summaryStatValue: `${accuracy}%`,
        isDaily: true,
        difficulty: 'standard',
      });

      scoresByCategory[cat] = score;
      entriesByGame[gameId] = {
        gameId,
        category: cat,
        score,
        accuracy,
        playedAt,
      };
    });

    const dailyScore = calculateDailyCompositeScore(scoresByCategory);
    dailyRecords[dateKey] = {
      dateKey,
      workoutGameIds,
      completedGameIds: pickedGames,
      scoresByCategory,
      entriesByGame,
      dailyScore,
      completedAt:
        pickedGames.length === workoutGameIds.length
          ? parseDateKey(dateKey).toISOString()
          : undefined,
    };
  }

  return { sessions, dailyRecords };
}

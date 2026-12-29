import { describe, expect, it } from 'vitest';
import { CATEGORY_IDS, GAMES, GAMES_BY_ID } from '../data/categories';
import {
  buildDailyGraphSeries,
  buildTotalScoreTrend,
  computeCategoryScores,
  computeStreaks,
  computeTotalBrainScore,
  generateSampleHistory,
  getDailyWorkoutGameIds,
  getProfileSummaryStats,
} from '../lib/scoring';
import {
  createDefaultStore,
  recordCompletedSession,
  sanitizeDisplayName,
  validateStoreData,
} from '../lib/storage';

describe('Memo-It catalog & daily workout generation', () => {
  it('provides 42 games spanning all 6 cognitive categories (7 per category)', () => {
    expect(GAMES).toHaveLength(42);
    for (const cat of CATEGORY_IDS) {
      const count = GAMES.filter((g) => g.category === cat).length;
      expect(count).toBe(7);
    }
  });

  it('builds a deterministic 6-game daily workout with 1 game per category', () => {
    const dayA = getDailyWorkoutGameIds('2026-12-07');
    const dayARepeat = getDailyWorkoutGameIds('2026-12-07');
    expect(dayA).toEqual(dayARepeat);
    expect(dayA).toHaveLength(6);

    const categoriesCovered = new Set(dayA.map((id) => GAMES_BY_ID[id].category));
    expect(categoriesCovered.size).toBe(6);
  });
});

describe('Daily scoring, category graphs & total brain score', () => {
  it('records daily sessions by category and computes daily & total brain scores', () => {
    let store = createDefaultStore();
    const day = new Date(2026, 11, 7, 9, 30, 0);
    const workout = getDailyWorkoutGameIds('2026-12-07');

    // Play 3 games from today's daily workout
    workout.slice(0, 3).forEach((gameId, idx) => {
      const cat = GAMES_BY_ID[gameId].category;
      const { nextStore } = recordCompletedSession(
        store,
        {
          gameId,
          category: cat,
          rawScore: 900 + idx * 100,
          normalizedScore: 700 + idx * 50,
          accuracy: 92,
          durationSec: 45,
          bestStreak: 8,
          roundsCompleted: 12,
          summaryStatLabel: 'Solved',
          summaryStatValue: '12',
          isDaily: true,
          difficulty: 'standard',
        },
        day,
      );
      store = nextStore;
    });

    const dailyRec = store.dailyRecords['2026-12-07'];
    expect(dailyRec.completedGameIds).toHaveLength(3);
    expect(dailyRec.dailyScore).toBeGreaterThan(500);

    const graph = buildDailyGraphSeries(store.dailyRecords, store.sessions, 7, '2026-12-07');
    expect(graph).toHaveLength(7);
    const todayPoint = graph[graph.length - 1];
    expect(todayPoint.dateKey).toBe('2026-12-07');
    expect(todayPoint.games).toHaveLength(3);
    expect(Object.keys(todayPoint.byCategory)).toHaveLength(3);

    const catScores = computeCategoryScores(store.sessions);
    const totalBrain = computeTotalBrainScore(catScores);
    expect(totalBrain).toBeGreaterThan(300);

    const trend = buildTotalScoreTrend(store.sessions, 7, '2026-12-07');
    expect(trend).toHaveLength(7);
    expect(trend[trend.length - 1].totalBrainScore).toBe(totalBrain);
  });

  it('calculates streaks and sample history accurately', () => {
    const sample = generateSampleHistory('2026-12-07');
    const streaks = computeStreaks(sample.dailyRecords, sample.sessions, '2026-12-07');
    expect(streaks.currentStreak).toBeGreaterThanOrEqual(8);
    expect(streaks.longestStreak).toBeGreaterThanOrEqual(streaks.currentStreak);

    const store = {
      ...createDefaultStore(),
      sessions: sample.sessions,
      dailyRecords: sample.dailyRecords,
    };
    const summary = getProfileSummaryStats(store, '2026-12-07');
    expect(summary.totalBrainScore).toBeGreaterThan(400);
    expect(summary.strongestCategory).not.toBeNull();
  });
});

describe('Security & input sanitization for local storage', () => {
  it('sanitizes profile display names and clamps untrusted imported scores', () => {
    expect(sanitizeDisplayName('  <script>alert(1)</script>  ')).toBe('scriptalert(1)/script');
    expect(sanitizeDisplayName('   ')).toBe('Brain Explorer');

    const validated = validateStoreData({
      profile: { name: '<b>Alice</b>', avatar: 'INVALID', theme: 'light' },
      sessions: [
        {
          id: '1',
          gameId: 'speed-arithmetic',
          category: 'math',
          dateKey: '2026-12-07',
          playedAt: '2026-12-07T09:00:00.000Z',
          rawScore: 9999,
          normalizedScore: 99999,
          accuracy: 150,
          durationSec: 45,
          bestStreak: 10,
          roundsCompleted: 10,
          isDaily: true,
          difficulty: 'standard',
        },
        {
          id: 'bad',
          gameId: 'not-a-real-game',
          category: 'math',
          dateKey: 'invalid-date',
        },
      ],
    });

    expect(validated.profile.avatar).toBe('🧠');
    expect(validated.profile.theme).toBe('light');
    expect(validated.sessions).toHaveLength(1);
    expect(validated.sessions[0].normalizedScore).toBe(1000);
    expect(validated.sessions[0].accuracy).toBe(100);
  });
});

import { describe, expect, it } from 'vitest';
import {
  BRAIN_CATEGORY_IDS,
  CATEGORIES,
  CATEGORY_IDS,
  CUP_ELIGIBLE_GAMES,
  GAMES,
  GAMES_BY_ID,
} from '../data/categories';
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
import type { CategoryId } from '../types/brain';

describe('Memo-It 122-game catalog across 8 existing genres, daily workouts & Cup eligibility', () => {
  it('provides 122 games distributed across only the 8 existing genres with no separate Almanac genre', () => {
    expect(GAMES).toHaveLength(122);
    expect(CATEGORY_IDS).toHaveLength(8);
    expect(BRAIN_CATEGORY_IDS).toHaveLength(7);
    expect(CUP_ELIGIBLE_GAMES.length).toBeGreaterThanOrEqual(13);

    const expectedCounts: Record<CategoryId, number> = {
      memory: 13,
      math: 15,
      focus: 14,
      logic: 17,
      speed: 12,
      language: 12,
      spatial: 17,
      party: 22,
    };

    for (const cat of CATEGORY_IDS) {
      const count = GAMES.filter((g) => g.category === cat).length;
      expect(count).toBe(expectedCounts[cat]);
    }

    // Verify Guess the Person & Guess the Animal are unscored Party games with AI & Cup support
    expect(GAMES_BY_ID['party-guess-person'].category).toBe('party');
    expect(GAMES_BY_ID['party-guess-person'].supportsAi).toBe(true);
    expect(GAMES_BY_ID['party-guess-person'].cupEligible).toBe(true);
    expect(GAMES_BY_ID['party-guess-animal'].category).toBe('party');
    expect(GAMES_BY_ID['party-guess-animal'].supportsAi).toBe(true);
    expect(GAMES_BY_ID['party-guess-animal'].cupEligible).toBe(true);

    // Verify Math/Focus/Logic/Spatial distribution of the 13 added puzzles
    expect(GAMES_BY_ID['almanac-mosaic'].category).toBe('math');
    expect(GAMES_BY_ID['almanac-bridges'].category).toBe('math');
    expect(GAMES_BY_ID['almanac-atoms'].category).toBe('math');
    expect(GAMES_BY_ID['almanac-snap'].category).toBe('focus');
    expect(GAMES_BY_ID['almanac-sets'].category).toBe('focus');
    expect(GAMES_BY_ID['almanac-kings'].category).toBe('logic');
    expect(GAMES_BY_ID['almanac-mambo'].category).toBe('logic');
    expect(GAMES_BY_ID['almanac-tower'].category).toBe('logic');
    expect(GAMES_BY_ID['almanac-lits'].category).toBe('logic');
    expect(GAMES_BY_ID['almanac-shikaku'].category).toBe('spatial');
    expect(GAMES_BY_ID['almanac-pipes'].category).toBe('spatial');
    expect(GAMES_BY_ID['almanac-kami'].category).toBe('spatial');
    expect(GAMES_BY_ID['almanac-plates'].category).toBe('spatial');

    expect(CATEGORIES.spatial.countsForBrainScore).toBe(true);
    expect(CATEGORIES.party.countsForBrainScore).toBe(false);
  });

  it('builds a deterministic 7-game daily workout covering all 7 cognitive domains and never Party', () => {
    const dayA = getDailyWorkoutGameIds('2026-12-07');
    const dayARepeat = getDailyWorkoutGameIds('2026-12-07');
    expect(dayA).toEqual(dayARepeat);
    expect(dayA).toHaveLength(7);

    const categoriesCovered = new Set(dayA.map((id) => GAMES_BY_ID[id].category));
    expect(categoriesCovered.size).toBe(7);
    expect(categoriesCovered.has('spatial')).toBe(true);
    expect(categoriesCovered.has('party')).toBe(false);
  });
});

describe('Daily scoring, category graphs & total brain score', () => {
  it('records daily sessions by category and computes daily & total brain scores including Spatial & Visual', () => {
    let store = createDefaultStore();
    const day = new Date(2026, 11, 7, 9, 30, 0);
    const workout = getDailyWorkoutGameIds('2026-12-07');

    // Play 4 games from today's daily workout (including Spatial & Visual at index 6)
    const picks = [workout[0], workout[1], workout[2], workout[6]];
    picks.forEach((gameId, idx) => {
      const cat = GAMES_BY_ID[gameId].category;
      const { nextStore, savedSession } = recordCompletedSession(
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
      expect(savedSession).not.toBeNull();
      store = nextStore;
    });

    const dailyRec = store.dailyRecords['2026-12-07'];
    expect(dailyRec.completedGameIds).toHaveLength(4);
    expect(dailyRec.scoresByCategory.spatial).toBeGreaterThan(700);
    expect(dailyRec.dailyScore).toBeGreaterThan(500);

    const graph = buildDailyGraphSeries(store.dailyRecords, store.sessions, 7, '2026-12-07');
    expect(graph).toHaveLength(7);
    const todayPoint = graph[graph.length - 1];
    expect(todayPoint.dateKey).toBe('2026-12-07');
    expect(todayPoint.games).toHaveLength(4);
    expect(Object.keys(todayPoint.byCategory)).toHaveLength(4);

    const catScores = computeCategoryScores(store.sessions);
    expect(catScores.spatial).toBeGreaterThan(700);
    const totalBrain = computeTotalBrainScore(catScores);
    expect(totalBrain).toBeGreaterThan(300);

    const trend = buildTotalScoreTrend(store.sessions, 7, '2026-12-07');
    expect(trend).toHaveLength(7);
    expect(trend[trend.length - 1].totalBrainScore).toBe(totalBrain);
  });

  it('never counts Party games toward Brain Score, sessions, streaks, or daily records', () => {
    const store = createDefaultStore();
    const day = new Date(2026, 11, 7, 19, 0, 0);

    const { nextStore, savedSession } = recordCompletedSession(
      store,
      {
        gameId: 'party-reaction-duel',
        category: 'party',
        rawScore: 500,
        normalizedScore: 950,
        accuracy: 100,
        durationSec: 60,
        bestStreak: 5,
        roundsCompleted: 5,
        summaryStatLabel: 'Final Score',
        summaryStatValue: '5 – 3',
        isDaily: false,
        difficulty: 'standard',
      },
      day,
    );

    expect(savedSession).toBeNull();
    expect(nextStore.sessions).toHaveLength(0);
    expect(Object.keys(nextStore.dailyRecords)).toHaveLength(0);

    const summary = getProfileSummaryStats(nextStore, '2026-12-07');
    expect(summary.totalBrainScore).toBe(0);
    expect(summary.currentStreak).toBe(0);
    expect(summary.totalSessions).toBe(0);
  });

  it('calculates streaks and 7-domain sample history accurately', () => {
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
    expect(summary.categoryScores.spatial).toBeGreaterThan(0);
    expect(summary.strongestCategory).not.toBeNull();
  });
});

describe('Security, migration & input sanitization for local storage', () => {
  it('sanitizes profile display names, strips party sessions, upgrades 6-game workouts, and clamps untrusted scores', () => {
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
          id: 'party-smuggled',
          gameId: 'party-connect-four',
          category: 'party',
          dateKey: '2026-12-07',
          playedAt: '2026-12-07T10:00:00.000Z',
          rawScore: 1000,
          normalizedScore: 1000,
          accuracy: 100,
          durationSec: 90,
          bestStreak: 0,
          roundsCompleted: 1,
          isDaily: false,
          difficulty: 'standard',
        },
        {
          id: 'bad',
          gameId: 'not-a-real-game',
          category: 'math',
          dateKey: 'invalid-date',
        },
      ],
      dailyRecords: {
        '2026-12-07': {
          dateKey: '2026-12-07',
          workoutGameIds: [
            'pattern-matrix',
            'speed-arithmetic',
            'stroop-clash',
            'pattern-sequence',
            'flash-reflex',
            'word-scramble',
          ],
          completedGameIds: ['speed-arithmetic'],
          scoresByCategory: { math: 820 },
          entriesByGame: {},
          dailyScore: 600,
        },
      },
    });

    expect(validated.profile.avatar).toBe('🧠');
    expect(validated.profile.theme).toBe('light');
    expect(validated.sessions).toHaveLength(1);
    expect(validated.sessions[0].normalizedScore).toBe(1000);
    expect(validated.sessions[0].accuracy).toBe(100);

    // Legacy 6-game workout automatically upgraded to include a Spatial & Visual game
    const upgraded = validated.dailyRecords['2026-12-07'];
    expect(upgraded.workoutGameIds).toHaveLength(7);
    expect(upgraded.completedGameIds).toEqual(['speed-arithmetic']);
    expect(
      upgraded.workoutGameIds.some((id) => GAMES_BY_ID[id].category === 'spatial'),
    ).toBe(true);
  });
});

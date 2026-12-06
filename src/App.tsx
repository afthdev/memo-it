import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Brain,
  CalendarCheck,
  Download,
  Flame,
  Gamepad2,
  Moon,
  Sun,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GameModal } from './components/GameModal';
import { GAMES_BY_ID } from './data/categories';
import {
  buildDailyGraphSeries,
  buildTotalScoreTrend,
  ensureDailyRecord,
  formatWeekdayShort,
  generateSampleHistory,
  getDateKey,
  getPersonalBests,
  getProfileSummaryStats,
} from './lib/scoring';
import { sound } from './lib/sound';
import {
  createDefaultStore,
  loadStore,
  recordCompletedSession,
  saveStore,
} from './lib/storage';
import type { BrainStoreData, Difficulty, GameId, GameResultPayload } from './types/brain';
import { DailyView } from './views/DailyView';
import { GamesView } from './views/GamesView';
import { ProfileView } from './views/ProfileView';

type TabId = 'daily' | 'games' | 'profile';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function App() {
  const [store, setStore] = useState<BrainStoreData>(() => loadStore());
  const [activeTab, setActiveTab] = useState<TabId>('daily');
  const [rangeDays, setRangeDays] = useState<7 | 14 | 30>(14);
  const [activeGame, setActiveGame] = useState<{ gameId: GameId; isDaily: boolean } | null>(
    null,
  );
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  const todayKey = getDateKey();
  const todayFormatted = formatWeekdayShort(todayKey);

  // Sync persistence, audio engine, and theme attribute
  useEffect(() => {
    saveStore(store);
  }, [store]);

  useEffect(() => {
    sound.setEnabled(store.profile.soundEnabled);
  }, [store.profile.soundEnabled]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', store.profile.theme);
  }, [store.profile.theme]);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const todayRecord = useMemo(
    () => ensureDailyRecord(store.dailyRecords, todayKey),
    [store.dailyRecords, todayKey],
  );

  const summary = useMemo(
    () => getProfileSummaryStats(store, todayKey),
    [store, todayKey],
  );

  const personalBests = useMemo(
    () => getPersonalBests(store.sessions),
    [store.sessions],
  );

  const dailyGraphPoints = useMemo(
    () => buildDailyGraphSeries(store.dailyRecords, store.sessions, rangeDays, todayKey),
    [store.dailyRecords, store.sessions, rangeDays, todayKey],
  );

  const totalTrendPoints = useMemo(
    () => buildTotalScoreTrend(store.sessions, rangeDays, todayKey),
    [store.sessions, rangeDays, todayKey],
  );

  const handleUpdateProfile = useCallback(
    (patch: Partial<BrainStoreData['profile']>) => {
      setStore((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...patch },
      }));
    },
    [],
  );

  const handleFinishSession = useCallback(
    (
      gameId: GameId,
      difficulty: Difficulty,
      isDaily: boolean,
      result: GameResultPayload,
    ) => {
      const meta = GAMES_BY_ID[gameId];
      setStore((prev) => {
        const { nextStore } = recordCompletedSession(prev, {
          ...result,
          gameId,
          category: meta.category,
          isDaily,
          difficulty,
        });
        return nextStore;
      });
    },
    [],
  );

  const handleLoadSampleData = useCallback(() => {
    const sample = generateSampleHistory(todayKey);
    setStore((prev) => ({
      ...prev,
      sessions: sample.sessions,
      dailyRecords: sample.dailyRecords,
    }));
  }, [todayKey]);

  const handleResetAllData = useCallback(() => {
    setStore((prev) => ({
      ...createDefaultStore(),
      profile: {
        ...prev.profile,
        createdAt: new Date().toISOString(),
      },
    }));
  }, []);

  const handleInstallApp = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const nextDailyGameId = useMemo(() => {
    if (!activeGame) return null;
    return (
      todayRecord.workoutGameIds.find(
        (id) => id !== activeGame.gameId && !todayRecord.completedGameIds.includes(id),
      ) ?? null
    );
  }, [activeGame, todayRecord]);

  return (
    <div className="app-shell">
      {/* Top Navigation Bar */}
      <header className="top-nav">
        <div className="top-nav-inner">
          <button
            type="button"
            className="brand-btn"
            onClick={() => setActiveTab('daily')}
          >
            <span className="brand-icon">
              <Brain size={20} color="#FFFFFF" />
            </span>
            <span className="brand-text">
              <strong>Memo-It</strong>
              <small>Brain Lab</small>
            </span>
          </button>

          {/* Desktop Center Nav */}
          <nav className="desktop-tabs" aria-label="Primary navigation">
            <button
              type="button"
              className={`nav-tab ${activeTab === 'daily' ? 'nav-tab-active' : ''}`}
              onClick={() => setActiveTab('daily')}
            >
              <CalendarCheck size={16} />
              <span>Daily Training</span>
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === 'games' ? 'nav-tab-active' : ''}`}
              onClick={() => setActiveTab('games')}
            >
              <Gamepad2 size={16} />
              <span>All Games</span>
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === 'profile' ? 'nav-tab-active' : ''}`}
              onClick={() => setActiveTab('profile')}
            >
              <User size={16} />
              <span>Profile</span>
            </button>
          </nav>

          {/* Right Quick Status & Actions */}
          <div className="top-nav-right">
            {installPrompt && (
              <button
                type="button"
                className="install-pill"
                onClick={() => void handleInstallApp()}
              >
                <Download size={14} />
                <span>Install</span>
              </button>
            )}

            <button
              type="button"
              className="stat-chip"
              onClick={() => setActiveTab('profile')}
              title="Total Brain Score"
            >
              <Brain size={15} color="#818CF8" />
              <span>{summary.totalBrainScore}</span>
            </button>

            <div className="stat-chip" title="Current Daily Streak">
              <Flame size={15} color="#F59E0B" />
              <span>{summary.currentStreak}d</span>
            </div>

            <button
              type="button"
              className="icon-btn"
              onClick={() =>
                handleUpdateProfile({ soundEnabled: !store.profile.soundEnabled })
              }
              aria-label={store.profile.soundEnabled ? 'Mute sound' : 'Unmute sound'}
            >
              {store.profile.soundEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
            </button>

            <button
              type="button"
              className="icon-btn"
              onClick={() =>
                handleUpdateProfile({
                  theme: store.profile.theme === 'dark' ? 'light' : 'dark',
                })
              }
              aria-label="Toggle color theme"
            >
              {store.profile.theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="main-container">
        {activeTab === 'daily' && (
          <DailyView
            todayRecord={todayRecord}
            todayFormatted={todayFormatted}
            currentStreak={summary.currentStreak}
            dailyGraphPoints={dailyGraphPoints}
            rangeDays={rangeDays}
            onRangeChange={setRangeDays}
            onLaunchGame={(gameId, isDaily) => setActiveGame({ gameId, isDaily })}
          />
        )}

        {activeTab === 'games' && (
          <GamesView
            categoryScores={summary.categoryScores}
            personalBests={personalBests}
            todayWorkoutIds={todayRecord.workoutGameIds}
            onLaunchGame={(gameId, isDaily) => setActiveGame({ gameId, isDaily })}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileView
            store={store}
            summary={summary}
            totalTrendPoints={totalTrendPoints}
            dailyGraphPoints={dailyGraphPoints}
            rangeDays={rangeDays}
            onRangeChange={setRangeDays}
            onUpdateProfile={handleUpdateProfile}
            onLoadSampleData={handleLoadSampleData}
            onResetAllData={handleResetAllData}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        <button
          type="button"
          className={`mobile-tab ${activeTab === 'daily' ? 'mobile-tab-active' : ''}`}
          onClick={() => setActiveTab('daily')}
        >
          <CalendarCheck size={20} />
          <span>Daily</span>
        </button>
        <button
          type="button"
          className={`mobile-tab ${activeTab === 'games' ? 'mobile-tab-active' : ''}`}
          onClick={() => setActiveTab('games')}
        >
          <Gamepad2 size={20} />
          <span>Games</span>
        </button>
        <button
          type="button"
          className={`mobile-tab ${activeTab === 'profile' ? 'mobile-tab-active' : ''}`}
          onClick={() => setActiveTab('profile')}
        >
          <User size={20} />
          <span>Profile</span>
        </button>
      </nav>

      {/* Active Game Arena Modal */}
      {activeGame && (
        <GameModal
          key={activeGame.gameId}
          gameId={activeGame.gameId}
          isDaily={activeGame.isDaily}
          personalBest={personalBests[activeGame.gameId] ?? 0}
          categoryScoreBefore={summary.categoryScores[GAMES_BY_ID[activeGame.gameId].category]}
          soundEnabled={store.profile.soundEnabled}
          nextDailyGameId={nextDailyGameId}
          onToggleSound={() =>
            handleUpdateProfile({ soundEnabled: !store.profile.soundEnabled })
          }
          onFinishSession={handleFinishSession}
          onNextDailyGame={(nextId) => setActiveGame({ gameId: nextId, isDaily: true })}
          onClose={() => setActiveGame(null)}
        />
      )}
    </div>
  );
}

export default App;

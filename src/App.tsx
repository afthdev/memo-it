import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  WifiOff,
  X,
} from 'lucide-react';
import { BrandMark } from './components/BrandMark';
import { GameModal, type CupSessionState } from './components/GameModal';
import { CATEGORIES, GAMES_BY_ID, isBrainCategory } from './data/categories';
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
import type {
  BrainStoreData,
  Difficulty,
  GameId,
  GameResultPayload,
  OpponentMode,
} from './types/brain';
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
  const [cupSession, setCupSession] = useState<CupSessionState | null>(null);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissInstall, setDismissInstall] = useState(false);
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false,
  );
  const lastFocusedRef = useRef<HTMLElement | null>(null);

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
    window.scrollTo(0, 0);
  }, [activeTab]);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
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

  const handleLaunchGame = useCallback((gameId: GameId, isDaily: boolean) => {
    lastFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setCupSession(null);
    setActiveGame({ gameId, isDaily });
  }, []);

  const handleStartCup = useCallback(
    (config: { gameIds: GameId[]; opponentMode: OpponentMode; faceToFace: boolean }) => {
      if (config.gameIds.length === 0) return;
      lastFocusedRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setCupSession({
        gameIds: config.gameIds,
        currentIndex: 0,
        scores: [0, 0],
        opponentMode: config.opponentMode,
        faceToFace: config.faceToFace,
        matchHistory: [],
      });
      setActiveGame({ gameId: config.gameIds[0], isDaily: false });
    },
    [],
  );

  const handleAdvanceCup = useCallback(() => {
    setCupSession((prev) => {
      if (!prev) return null;
      const nextIndex = prev.currentIndex + 1;
      if (nextIndex >= prev.gameIds.length) return prev;
      setActiveGame({ gameId: prev.gameIds[nextIndex], isDaily: false });
      return { ...prev, currentIndex: nextIndex };
    });
  }, []);

  const handleCloseGame = useCallback(() => {
    setActiveGame(null);
    setCupSession(null);
    window.requestAnimationFrame(() => {
      lastFocusedRef.current?.focus();
    });
  }, []);

  const handleFinishSession = useCallback(
    (
      gameId: GameId,
      difficulty: Difficulty,
      isDaily: boolean,
      result: GameResultPayload,
    ) => {
      const meta = GAMES_BY_ID[gameId];
      // Party games are local fun only and never count toward Brain Score or daily workouts.
      if (!CATEGORIES[meta.category].countsForBrainScore) {
        setCupSession((prev) => {
          if (!prev || prev.gameIds[prev.currentIndex] !== gameId) return prev;
          if (prev.matchHistory.length > prev.currentIndex) return prev;
          const winner: 0 | 1 | 'draw' = result.partyWinnerIndex ?? 'draw';
          const nextScores: [number, number] = [
            prev.scores[0] + (winner === 0 ? 1 : 0),
            prev.scores[1] + (winner === 1 ? 1 : 0),
          ];
          return {
            ...prev,
            scores: nextScores,
            matchHistory: [...prev.matchHistory, { gameId, winner }],
          };
        });
        return;
      }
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
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setInstallPrompt(null);
    }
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
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Top Navigation Bar */}
      <header className="top-nav">
        <div className="top-nav-inner">
          <button
            type="button"
            className="brand-btn"
            onClick={() => setActiveTab('daily')}
          >
            <BrandMark size={34} className="brand-mark" />
            <span className="brand-text">
              <strong>Memo-It</strong>
              <small>Daily Mind Training</small>
            </span>
          </button>

          {/* Desktop Center Nav */}
          <nav className="desktop-tabs" aria-label="Primary navigation">
            <button
              type="button"
              className={`nav-tab ${activeTab === 'daily' ? 'nav-tab-active' : ''}`}
              aria-current={activeTab === 'daily' ? 'page' : undefined}
              onClick={() => setActiveTab('daily')}
            >
              <CalendarCheck size={16} aria-hidden="true" />
              <span>Daily Training</span>
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === 'games' ? 'nav-tab-active' : ''}`}
              aria-current={activeTab === 'games' ? 'page' : undefined}
              onClick={() => setActiveTab('games')}
            >
              <Gamepad2 size={16} aria-hidden="true" />
              <span>All Games</span>
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === 'profile' ? 'nav-tab-active' : ''}`}
              aria-current={activeTab === 'profile' ? 'page' : undefined}
              onClick={() => setActiveTab('profile')}
            >
              <User size={16} aria-hidden="true" />
              <span>Profile</span>
            </button>
          </nav>

          {/* Right Quick Status & Actions */}
          <div className="top-nav-right">
            <button
              type="button"
              className="stat-chip stat-chip-score"
              onClick={() => setActiveTab('profile')}
              aria-label={`Total Brain Score: ${summary.totalBrainScore}. Open profile`}
              title="Total Brain Score"
            >
              <Brain size={15} className="chip-icon-accent" aria-hidden="true" />
              <span className="mono-num">{summary.totalBrainScore}</span>
            </button>

            <div
              className="stat-chip stat-chip-static"
              title="Current Daily Streak"
              aria-label={`Current streak: ${summary.currentStreak} days`}
            >
              <Flame size={15} className="chip-icon-streak" aria-hidden="true" />
              <span className="mono-num">{summary.currentStreak}d</span>
            </div>

            <button
              type="button"
              className="icon-btn"
              onClick={() =>
                handleUpdateProfile({ soundEnabled: !store.profile.soundEnabled })
              }
              aria-pressed={!store.profile.soundEnabled}
              aria-label={store.profile.soundEnabled ? 'Mute sound' : 'Unmute sound'}
            >
              {store.profile.soundEnabled ? (
                <Volume2 size={17} aria-hidden="true" />
              ) : (
                <VolumeX size={17} aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              className="icon-btn"
              onClick={() =>
                handleUpdateProfile({
                  theme: store.profile.theme === 'dark' ? 'light' : 'dark',
                })
              }
              aria-label={
                store.profile.theme === 'dark'
                  ? 'Switch to light theme'
                  : 'Switch to dark theme'
              }
            >
              {store.profile.theme === 'dark' ? (
                <Sun size={17} aria-hidden="true" />
              ) : (
                <Moon size={17} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {isOffline && (
          <div className="top-nav-subbar">
            <span className="offline-pill" role="status">
              <WifiOff size={13} aria-hidden="true" />
              <span>Offline</span>
            </span>
          </div>
        )}
      </header>

      {installPrompt && !dismissInstall && (
        <div className="install-banner" role="region" aria-label="Install Memo-It app">
          <span>Install Memo-It for offline daily training</span>
          <div className="install-banner-actions">
            <button
              type="button"
              className="install-banner-btn"
              onClick={() => void handleInstallApp()}
            >
              <Download size={14} aria-hidden="true" />
              <span>Install</span>
            </button>
            <button
              type="button"
              className="icon-btn install-banner-dismiss"
              onClick={() => setDismissInstall(true)}
              aria-label="Dismiss install banner"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main id="main-content" className="main-container" tabIndex={-1}>
        {activeTab === 'daily' && (
          <DailyView
            todayRecord={todayRecord}
            todayFormatted={todayFormatted}
            currentStreak={summary.currentStreak}
            totalBrainScore={summary.totalBrainScore}
            tierName={summary.tier.name}
            dailyGraphPoints={dailyGraphPoints}
            rangeDays={rangeDays}
            onRangeChange={setRangeDays}
            onLaunchGame={handleLaunchGame}
            onOpenProfile={() => setActiveTab('profile')}
          />
        )}

        {activeTab === 'games' && (
          <GamesView
            categoryScores={summary.categoryScores}
            personalBests={personalBests}
            todayWorkoutIds={todayRecord.workoutGameIds}
            onLaunchGame={handleLaunchGame}
            onStartCup={handleStartCup}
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

      <footer className="app-watermark">
        <span>Crafted by afthdev.ai</span>
      </footer>

      {/* Mobile Bottom Tab Bar */}
      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        <button
          type="button"
          className={`mobile-tab ${activeTab === 'daily' ? 'mobile-tab-active' : ''}`}
          aria-current={activeTab === 'daily' ? 'page' : undefined}
          onClick={() => setActiveTab('daily')}
        >
          <CalendarCheck size={20} aria-hidden="true" />
          <span>Daily</span>
        </button>
        <button
          type="button"
          className={`mobile-tab ${activeTab === 'games' ? 'mobile-tab-active' : ''}`}
          aria-current={activeTab === 'games' ? 'page' : undefined}
          onClick={() => setActiveTab('games')}
        >
          <Gamepad2 size={20} aria-hidden="true" />
          <span>Games</span>
        </button>
        <button
          type="button"
          className={`mobile-tab ${activeTab === 'profile' ? 'mobile-tab-active' : ''}`}
          aria-current={activeTab === 'profile' ? 'page' : undefined}
          onClick={() => setActiveTab('profile')}
        >
          <User size={20} aria-hidden="true" />
          <span>Profile</span>
        </button>
      </nav>

      {/* Active Game Arena Modal */}
      {activeGame && (
        <GameModal
          key={`${activeGame.gameId}-${cupSession ? cupSession.currentIndex : 'solo'}`}
          gameId={activeGame.gameId}
          isDaily={activeGame.isDaily}
          personalBest={personalBests[activeGame.gameId] ?? 0}
          categoryScoreBefore={(() => {
            const cat = GAMES_BY_ID[activeGame.gameId].category;
            return isBrainCategory(cat) ? summary.categoryScores[cat] : 0;
          })()}
          soundEnabled={store.profile.soundEnabled}
          nextDailyGameId={nextDailyGameId}
          cupSession={cupSession}
          onToggleSound={() =>
            handleUpdateProfile({ soundEnabled: !store.profile.soundEnabled })
          }
          onFinishSession={handleFinishSession}
          onNextDailyGame={(nextId) => setActiveGame({ gameId: nextId, isDaily: true })}
          onNextCupMatch={handleAdvanceCup}
          onClose={handleCloseGame}
        />
      )}
    </div>
  );
}

export default App;

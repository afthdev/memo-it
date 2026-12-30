import {
  ArrowRight,
  Award,
  Brain,
  Check,
  Flame,
  Play,
  Trophy,
} from 'lucide-react';
import { DailyConstellation } from '../components/DailyConstellation';
import { GameArtwork } from '../components/GameArtwork';
import { DailyCategoryGraph } from '../components/charts/DailyCategoryGraph';
import { CATEGORIES, GAMES_BY_ID } from '../data/categories';
import type { DailyGraphPoint, DailyRecord, GameId } from '../types/brain';

interface DailyViewProps {
  todayRecord: DailyRecord;
  todayFormatted: string;
  currentStreak: number;
  totalBrainScore: number;
  tierName: string;
  dailyGraphPoints: DailyGraphPoint[];
  rangeDays: 7 | 14 | 30;
  onRangeChange: (days: 7 | 14 | 30) => void;
  onLaunchGame: (gameId: GameId, isDaily: boolean) => void;
  onOpenProfile: () => void;
}

export function DailyView({
  todayRecord,
  todayFormatted,
  currentStreak,
  totalBrainScore,
  tierName,
  dailyGraphPoints,
  rangeDays,
  onRangeChange,
  onLaunchGame,
  onOpenProfile,
}: DailyViewProps) {
  const totalCount = todayRecord.workoutGameIds.length;
  const completedCount = todayRecord.completedGameIds.length;
  const isComplete = completedCount >= totalCount;

  const nextGameId =
    todayRecord.workoutGameIds.find((id) => !todayRecord.completedGameIds.includes(id)) ??
    todayRecord.workoutGameIds[0];
  const nextGame = GAMES_BY_ID[nextGameId];

  return (
    <div className="view-stack">
      {/* Editorial Daily Edition Hero (NYT Games + Brilliant minimalist rhythm) */}
      <section className="daily-hero-card" aria-label="Today's brain training overview">
        <div className="daily-hero-left">
          <div className="daily-edition-kicker">
            <span className="edition-dot" aria-hidden="true" />
            <span>Daily Brain Training</span>
            <span className="kicker-sep" aria-hidden="true">/</span>
            <time>{todayFormatted}</time>
          </div>

          <h1 className="daily-hero-title">
            {isComplete
              ? 'Daily Workout Complete'
              : completedCount === 0
                ? 'Today’s Mind Workout'
                : `${totalCount - completedCount} ${totalCount - completedCount === 1 ? 'game' : 'games'} left today`}
          </h1>

          <p className="daily-hero-desc">
            {isComplete
              ? 'All seven cognitive domains trained today. Replay any game below to sharpen your daily score.'
              : 'Seven bite-sized visual challenges across Memory, Math, Focus, Logic, Speed, Language, and Spatial & Visual.'}
          </p>

          <div className="daily-hero-actions">
            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={() => onLaunchGame(nextGameId, true)}
            >
              <Play size={16} fill="currentColor" aria-hidden="true" />
              {isComplete
                ? `Boost ${nextGame.title}`
                : completedCount === 0
                  ? 'Start Daily Training'
                  : `Continue · ${nextGame.title}`}
            </button>

            <div className="hero-inline-meta">
              <span className="inline-meta-item">
                <Flame size={15} className="chip-icon-streak" aria-hidden="true" />
                <strong className="mono-num">{currentStreak}d</strong>
                <span>streak</span>
              </span>
              <button
                type="button"
                className="inline-meta-link"
                onClick={onOpenProfile}
              >
                <Brain size={15} aria-hidden="true" />
                <strong className="mono-num">{totalBrainScore}</strong>
                <span aria-hidden="true">·</span>
                <Award size={14} aria-hidden="true" />
                <span>{tierName}</span>
              </button>
            </div>
          </div>

          {/* Compact 7-Domain Circuit Strip */}
          <div className="hero-domain-strip" aria-label="Today's 7 cognitive domains progress">
            {todayRecord.workoutGameIds.map((gameId) => {
              const game = GAMES_BY_ID[gameId];
              const cat = CATEGORIES[game.category];
              const done = todayRecord.completedGameIds.includes(gameId);
              const isNext = !isComplete && nextGameId === gameId;
              return (
                <button
                  key={gameId}
                  type="button"
                  className={`domain-chip ${done ? 'domain-chip-done' : ''} ${isNext ? 'domain-chip-next' : ''}`}
                  style={{ ['--cat-color' as string]: cat.color }}
                  onClick={() => onLaunchGame(gameId, true)}
                  aria-label={`${cat.name}: ${game.title}${done ? ' (completed)' : isNext ? ' (up next)' : ''}`}
                >
                  <span
                    className="domain-chip-dot"
                    style={{ backgroundColor: cat.color }}
                    aria-hidden="true"
                  />
                  <span>{cat.name}</span>
                  {done && <Check size={12} strokeWidth={2.8} aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </div>

        <DailyConstellation todayRecord={todayRecord} />
      </section>

      {/* Today's 7-Game Visual Circuit */}
      <section className="section-block">
        <div className="section-head">
          <div>
            <h2>Today&apos;s {totalCount}-Category Circuit</h2>
            <p>Visual daily drills curated across all {totalCount} cognitive domains</p>
          </div>
          {isComplete ? (
            <span className="complete-pill">
              <Trophy size={14} aria-hidden="true" /> All {totalCount} Completed
            </span>
          ) : (
            <span className="progress-pill mono-num">
              {completedCount} of {totalCount} done
            </span>
          )}
        </div>

        <div className="daily-circuit-grid">
          {todayRecord.workoutGameIds.map((gameId, idx) => {
            const game = GAMES_BY_ID[gameId];
            const cat = CATEGORIES[game.category];
            const done = todayRecord.completedGameIds.includes(gameId);
            const entry = todayRecord.entriesByGame[gameId];
            const isNext = !isComplete && nextGameId === gameId;

            return (
              <article
                key={gameId}
                role="button"
                tabIndex={0}
                className={`circuit-card stagger-item ${done ? 'circuit-card-done' : ''} ${isNext ? 'circuit-card-next' : ''}`}
                style={{
                  ['--cat-color' as string]: cat.color,
                  ['--cat-text' as string]: `var(--cat-${game.category}-text)`,
                  ['--cat-stage' as string]: `var(--cat-${game.category}-stage)`,
                  ['--stagger-index' as string]: idx,
                }}
                onClick={() => onLaunchGame(gameId, true)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onLaunchGame(gameId, true);
                  }
                }}
              >
                {/* Illustrated Game Stage Banner */}
                <div className="circuit-art-stage">
                  <span className="circuit-step-corner">
                    {done ? (
                      <span className="circuit-done-badge">
                        <Check size={12} strokeWidth={3} aria-hidden="true" /> Done
                      </span>
                    ) : isNext ? (
                      <span className="circuit-next-badge">Up Next</span>
                    ) : (
                      <span className="circuit-index-num mono-num">0{idx + 1}</span>
                    )}
                  </span>
                  <GameArtwork gameId={gameId} className="circuit-artwork" />
                </div>

                <div className="circuit-card-content">
                  <div className="circuit-card-body">
                    <span className="circuit-cat" style={{ color: `var(--cat-${game.category}-text)` }}>
                      {cat.name}
                    </span>
                    <h3 className="circuit-title">{game.title}</h3>
                    <p className="circuit-tagline">{game.tagline}</p>
                  </div>

                  <div className="circuit-card-foot">
                    {entry ? (
                      <span className="circuit-score-pill">
                        <strong className="mono-num">{entry.score}</strong> pts ·{' '}
                        <span className="mono-num">{entry.accuracy}%</span>
                      </span>
                    ) : (
                      <span className="circuit-meta-time mono-num">~{game.estimatedSec}s</span>
                    )}
                    <span className="circuit-cta" aria-hidden="true">
                      {entry ? 'Replay' : 'Play'}
                      <ArrowRight size={14} />
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Daily Score Graph by Category */}
      <section className="section-block">
        <DailyCategoryGraph
          points={dailyGraphPoints}
          rangeDays={rangeDays}
          onRangeChange={onRangeChange}
        />
      </section>
    </div>
  );
}

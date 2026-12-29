import {
  ArrowRight,
  Award,
  Brain,
  CheckCircle2,
  Flame,
  Play,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import { CategoryIcon } from '../components/CategoryIcon';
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
  const progressRatio = totalCount > 0 ? completedCount / totalCount : 0;
  const isComplete = completedCount >= totalCount;

  const nextGameId =
    todayRecord.workoutGameIds.find((id) => !todayRecord.completedGameIds.includes(id)) ??
    todayRecord.workoutGameIds[0];
  const nextGame = GAMES_BY_ID[nextGameId];

  // Progress Ring SVG math
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progressRatio);

  return (
    <div className="view-stack">
      {/* Daily Hero Command Card */}
      <section className="daily-hero-card" aria-label="Today's brain training overview">
        <div className="daily-hero-left">
          <div className="daily-hero-eyebrow">
            <Sparkles size={14} aria-hidden="true" />
            <span>Daily Brain Training · {todayFormatted}</span>
          </div>

          <h1 className="daily-hero-title">
            {isComplete
              ? 'Daily Workout Complete!'
              : completedCount === 0
                ? 'Ready for Today’s 6-Category Challenge?'
                : `Keep Going — ${totalCount - completedCount} Games Left Today`}
          </h1>

          <p className="daily-hero-desc">
            {isComplete
              ? 'You trained all six cognitive domains today. Replay any game to push your Daily Score even higher.'
              : 'Complete one curated game across Memory, Math, Focus, Logic, Speed, and Language to build your Daily Brain Score.'}
          </p>

          {/* 6-Domain Live Circuit Dots */}
          <div className="hero-domain-strip" aria-label="Today's 6 cognitive domains progress">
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
                    style={{ backgroundColor: done ? '#10B981' : cat.color }}
                    aria-hidden="true"
                  />
                  <span>{cat.shortName}</span>
                </button>
              );
            })}
          </div>

          <div className="daily-hero-actions">
            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={() => onLaunchGame(nextGameId, true)}
            >
              <Play size={18} aria-hidden="true" />
              {isComplete
                ? `Boost ${nextGame.title}`
                : completedCount === 0
                  ? 'Start Daily Training'
                  : `Continue: ${nextGame.title}`}
            </button>
            <div className="streak-pill-hero">
              <Flame size={17} className="chip-icon-streak" aria-hidden="true" />
              <span>
                <strong className="mono-num">{currentStreak}</strong> day streak
              </span>
            </div>
          </div>
        </div>

        <div className="daily-hero-ring-box" aria-label={`Daily score ${todayRecord.dailyScore}, ${completedCount} of ${totalCount} games done`}>
          <svg viewBox="0 0 120 120" className="progress-ring-svg" aria-hidden="true">
            <defs>
              <linearGradient id="dailyRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#14B8A6" />
                <stop offset="55%" stopColor="#0EA5E9" />
                <stop offset="100%" stopColor="#10B981" />
              </linearGradient>
            </defs>
            <circle cx="60" cy="60" r={radius} className="ring-track" />
            <circle
              cx="60"
              cy="60"
              r={radius}
              className="ring-fill"
              stroke="url(#dailyRingGrad)"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
            />
          </svg>
          <div className="ring-center">
            <span className="ring-label">TODAY</span>
            <span className="ring-score mono-num">{todayRecord.dailyScore}</span>
            <span className="ring-sub">
              {completedCount}/{totalCount} Done
            </span>
          </div>
        </div>
      </section>

      {/* Quick Telemetry Strip */}
      <section className="daily-telemetry-grid" aria-label="Key daily metrics">
        <div className="telemetry-tile">
          <span className="telemetry-icon telemetry-icon-teal" aria-hidden="true">
            <Target size={18} />
          </span>
          <div>
            <span className="telemetry-label">Circuit Progress</span>
            <strong className="telemetry-value mono-num">
              {completedCount} / {totalCount}
            </strong>
          </div>
        </div>

        <div className="telemetry-tile">
          <span className="telemetry-icon telemetry-icon-amber" aria-hidden="true">
            <Flame size={18} />
          </span>
          <div>
            <span className="telemetry-label">Active Streak</span>
            <strong className="telemetry-value mono-num">
              {currentStreak} {currentStreak === 1 ? 'day' : 'days'}
            </strong>
          </div>
        </div>

        <button
          type="button"
          className="telemetry-tile telemetry-tile-btn"
          onClick={onOpenProfile}
        >
          <span className="telemetry-icon telemetry-icon-sky" aria-hidden="true">
            <Brain size={18} />
          </span>
          <div>
            <span className="telemetry-label">Brain Index</span>
            <strong className="telemetry-value mono-num">{totalBrainScore}</strong>
          </div>
        </button>

        <button
          type="button"
          className="telemetry-tile telemetry-tile-btn"
          onClick={onOpenProfile}
        >
          <span className="telemetry-icon telemetry-icon-violet" aria-hidden="true">
            <Award size={18} />
          </span>
          <div>
            <span className="telemetry-label">Current Tier</span>
            <strong className="telemetry-value telemetry-value-text">{tierName}</strong>
          </div>
        </button>
      </section>

      {/* Today's 6-Game Daily Circuit */}
      <section className="section-block">
        <div className="section-head">
          <div>
            <h2>Today&apos;s 6-Category Circuit</h2>
            <p>Each game contributes directly to its category bar in your Daily Score Graph</p>
          </div>
          {isComplete ? (
            <span className="complete-pill">
              <Trophy size={14} aria-hidden="true" /> All 6 Completed
            </span>
          ) : (
            <span className="progress-pill mono-num">
              {completedCount} of {totalCount} complete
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
              <button
                key={gameId}
                type="button"
                className={`circuit-card stagger-item ${done ? 'circuit-card-done' : ''} ${isNext ? 'circuit-card-next' : ''}`}
                style={{
                  ['--cat-color' as string]: cat.color,
                  ['--cat-text' as string]: `var(--cat-${game.category}-text)`,
                  ['--stagger-index' as string]: idx,
                }}
                onClick={() => onLaunchGame(gameId, true)}
              >
                <div className="circuit-card-top">
                  <span
                    className="circuit-icon-wrap"
                    style={{
                      backgroundColor: `${cat.color}1F`,
                      color: `var(--cat-${game.category}-text)`,
                    }}
                    aria-hidden="true"
                  >
                    <CategoryIcon category={game.category} size={20} />
                  </span>
                  <span className="circuit-step">
                    {done ? (
                      <span className="circuit-done-badge">
                        <CheckCircle2 size={14} aria-hidden="true" /> Done
                      </span>
                    ) : isNext ? (
                      <span className="circuit-next-badge">Up Next</span>
                    ) : (
                      <span className="mono-num">0{idx + 1}</span>
                    )}
                  </span>
                </div>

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
                      Today: <strong className="mono-num">{entry.score}</strong> pts ·{' '}
                      <span className="mono-num">{entry.accuracy}%</span>
                    </span>
                  ) : (
                    <span className="circuit-meta-time">~{game.estimatedSec}s</span>
                  )}
                  <span className="circuit-cta" aria-hidden="true">
                    {entry ? 'Replay' : isNext ? 'Start' : 'Play'}
                    <ArrowRight size={14} />
                  </span>
                </div>
              </button>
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

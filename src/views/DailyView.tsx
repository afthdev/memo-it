import { CheckCircle2, Flame, Play, Sparkles, Trophy } from 'lucide-react';
import { CategoryIcon } from '../components/CategoryIcon';
import { DailyCategoryGraph } from '../components/charts/DailyCategoryGraph';
import { CATEGORIES, GAMES_BY_ID } from '../data/categories';
import type { DailyGraphPoint, DailyRecord, GameId } from '../types/brain';

interface DailyViewProps {
  todayRecord: DailyRecord;
  todayFormatted: string;
  currentStreak: number;
  dailyGraphPoints: DailyGraphPoint[];
  rangeDays: 7 | 14 | 30;
  onRangeChange: (days: 7 | 14 | 30) => void;
  onLaunchGame: (gameId: GameId, isDaily: boolean) => void;
}

export function DailyView({
  todayRecord,
  todayFormatted,
  currentStreak,
  dailyGraphPoints,
  rangeDays,
  onRangeChange,
  onLaunchGame,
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
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progressRatio);

  return (
    <div className="view-stack">
      {/* Daily Hero Banner */}
      <section className="daily-hero-card">
        <div className="daily-hero-left">
          <div className="daily-hero-eyebrow">
            <Sparkles size={15} />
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
              : 'Complete one curated game across Memory, Math, Focus, Logic, Speed, and Language to maximize your Daily Brain Score.'}
          </p>

          <div className="daily-hero-actions">
            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={() => onLaunchGame(nextGameId, true)}
            >
              <Play size={18} />
              {isComplete
                ? `Boost ${nextGame.title}`
                : completedCount === 0
                  ? 'Start Daily Training'
                  : `Continue: ${nextGame.title}`}
            </button>
            <div className="streak-pill-hero">
              <Flame size={18} color="#F59E0B" />
              <span>
                <strong>{currentStreak}</strong> day streak
              </span>
            </div>
          </div>
        </div>

        <div className="daily-hero-ring-box">
          <svg viewBox="0 0 112 112" className="progress-ring-svg" aria-hidden="true">
            <circle cx="56" cy="56" r={radius} className="ring-track" />
            <circle
              cx="56"
              cy="56"
              r={radius}
              className="ring-fill"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
            />
          </svg>
          <div className="ring-center">
            <span className="ring-score">{todayRecord.dailyScore}</span>
            <span className="ring-sub">
              {completedCount}/{totalCount} Done
            </span>
          </div>
        </div>
      </section>

      {/* Today's 6-Game Daily Circuit */}
      <section className="section-block">
        <div className="section-head">
          <div>
            <h2>Today&apos;s 6-Category Circuit</h2>
            <p>Each game contributes directly to its category bar in your Daily Score Graph</p>
          </div>
          {isComplete && (
            <span className="complete-pill">
              <Trophy size={14} /> All 6 Completed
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
                className={`circuit-card ${done ? 'circuit-card-done' : ''} ${isNext ? 'circuit-card-next' : ''}`}
                style={{ ['--cat-color' as string]: cat.color }}
                onClick={() => onLaunchGame(gameId, true)}
              >
                <div className="circuit-card-top">
                  <span
                    className="circuit-icon-wrap"
                    style={{ backgroundColor: `${cat.color}22`, color: cat.colorLight }}
                  >
                    <CategoryIcon category={game.category} size={20} />
                  </span>
                  <span className="circuit-step">
                    {done ? (
                      <CheckCircle2 size={18} color="#10B981" />
                    ) : (
                      `0${idx + 1}`
                    )}
                  </span>
                </div>

                <div className="circuit-card-body">
                  <span className="circuit-cat" style={{ color: cat.colorLight }}>
                    {cat.name}
                  </span>
                  <h3 className="circuit-title">{game.title}</h3>
                  <p className="circuit-tagline">{game.tagline}</p>
                </div>

                <div className="circuit-card-foot">
                  {entry ? (
                    <span className="circuit-score-pill">
                      Today: <strong>{entry.score}</strong> pts
                    </span>
                  ) : (
                    <span className="circuit-cta">
                      {isNext ? 'Up Next →' : 'Play →'}
                    </span>
                  )}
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

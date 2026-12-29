import { useMemo, useState } from 'react';
import { Clock, Play, RotateCcw, Search, Sparkles, Trophy, X } from 'lucide-react';
import { CategoryIcon } from '../components/CategoryIcon';
import { CATEGORIES, CATEGORY_IDS, GAMES } from '../data/categories';
import type { CategoryId, GameId } from '../types/brain';

interface GamesViewProps {
  categoryScores: Record<CategoryId, number>;
  personalBests: Partial<Record<GameId, number>>;
  todayWorkoutIds: GameId[];
  onLaunchGame: (gameId: GameId, isDaily: boolean) => void;
}

export function GamesView({
  categoryScores,
  personalBests,
  todayWorkoutIds,
  onLaunchGame,
}: GamesViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'all'>('all');
  const [query, setQuery] = useState('');

  const filteredGames = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GAMES.filter((game) => {
      if (selectedCategory !== 'all' && game.category !== selectedCategory) return false;
      if (!q) return true;
      const cat = CATEGORIES[game.category];
      return (
        game.title.toLowerCase().includes(q) ||
        game.tagline.toLowerCase().includes(q) ||
        cat.name.toLowerCase().includes(q) ||
        cat.skillLabel.toLowerCase().includes(q)
      );
    });
  }, [selectedCategory, query]);

  const hasFilters = selectedCategory !== 'all' || query.trim().length > 0;

  return (
    <div className="view-stack">
      <div className="catalog-header">
        <div>
          <div className="catalog-eyebrow">
            <Sparkles size={13} aria-hidden="true" />
            <span>
              {filteredGames.length} of {GAMES.length} cognitive games
            </span>
          </div>
          <h1>Brain Games Library</h1>
          <p>12 focused cognitive games across all 6 mental domains — train freely anytime.</p>
        </div>

        <label className="search-input-wrap">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value.slice(0, 40))}
            placeholder="Search games or skills..."
            aria-label="Search brain training games"
          />
          {query && (
            <button
              type="button"
              className="search-clear-btn"
              onClick={() => setQuery('')}
              aria-label="Clear search"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </label>
      </div>

      {/* Category Filter Pills */}
      <div className="category-strip" role="tablist" aria-label="Game categories">
        <button
          type="button"
          role="tab"
          aria-selected={selectedCategory === 'all'}
          className={`cat-tab ${selectedCategory === 'all' ? 'cat-tab-active' : ''}`}
          onClick={() => setSelectedCategory('all')}
        >
          <span>All Games</span>
          <span className="cat-tab-count mono-num">{GAMES.length}</span>
        </button>

        {CATEGORY_IDS.map((catId) => {
          const cat = CATEGORIES[catId];
          const active = selectedCategory === catId;
          return (
            <button
              key={catId}
              type="button"
              role="tab"
              aria-selected={active}
              className={`cat-tab ${active ? 'cat-tab-active' : ''}`}
              style={
                active
                  ? {
                      borderColor: cat.color,
                      backgroundColor: `${cat.color}1F`,
                      color: `var(--cat-${catId}-text)`,
                    }
                  : undefined
              }
              onClick={() => setSelectedCategory(catId)}
            >
              <CategoryIcon
                category={catId}
                size={15}
                color={`var(--cat-${catId}-text)`}
                aria-hidden="true"
              />
              <span>{cat.name}</span>
              <span className="cat-tab-score mono-num">{categoryScores[catId]}</span>
            </button>
          );
        })}
      </div>

      {/* Games Grid */}
      {filteredGames.length > 0 ? (
        <div className="games-catalog-grid">
          {filteredGames.map((game, idx) => {
            const cat = CATEGORIES[game.category];
            const best = personalBests[game.id] ?? 0;
            const inDaily = todayWorkoutIds.includes(game.id);

            return (
              <article
                key={game.id}
                className="game-card stagger-item"
                style={{
                  ['--cat-color' as string]: cat.color,
                  ['--stagger-index' as string]: idx,
                }}
              >
                <div className="game-card-accent" style={{ background: cat.gradient }} />
                <div className="game-card-body">
                  <div className="game-card-top">
                    <span
                      className="cat-badge"
                      style={{
                        backgroundColor: `${cat.color}1C`,
                        color: `var(--cat-${game.category}-text)`,
                        borderColor: `${cat.color}44`,
                      }}
                    >
                      <CategoryIcon category={game.category} size={13} aria-hidden="true" />
                      {cat.name}
                    </span>
                    {inDaily && <span className="daily-tag">In Today&apos;s Daily</span>}
                  </div>

                  <h3 className="game-card-title">{game.title}</h3>
                  <p className="game-card-tagline">{game.tagline}</p>

                  <div className="game-card-meta">
                    <span className="meta-chip">
                      <Clock size={13} aria-hidden="true" />
                      <span className="mono-num">~{game.estimatedSec}s</span>
                    </span>
                    <span className="meta-chip">
                      <Trophy size={13} aria-hidden="true" /> Best:{' '}
                      <strong className="mono-num">{best > 0 ? best : '—'}</strong>
                    </span>
                  </div>

                  <button
                    type="button"
                    className={`btn btn-block game-card-btn ${inDaily ? 'btn-accent-soft' : 'btn-secondary'}`}
                    onClick={() => onLaunchGame(game.id, inDaily)}
                  >
                    <Play size={15} aria-hidden="true" />
                    Play Now
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="empty-card">
          <p>
            No games match &ldquo;{query}&rdquo;. Try another keyword or switch category.
          </p>
          {hasFilters && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setQuery('');
                setSelectedCategory('all');
              }}
            >
              <RotateCcw size={14} aria-hidden="true" />
              Reset Filters
            </button>
          )}
        </div>
      )}
    </div>
  );
}

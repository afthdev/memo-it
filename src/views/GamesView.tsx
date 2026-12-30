import { useMemo, useState } from 'react';
import { Clock, Play, RotateCcw, Search, Sparkles, Trophy, Users, X } from 'lucide-react';
import { CategoryIcon } from '../components/CategoryIcon';
import { GameArtwork } from '../components/GameArtwork';
import {
  BRAIN_CATEGORY_IDS,
  CATEGORIES,
  CATEGORY_IDS,
  GAMES,
  GAMES_BY_CATEGORY,
  isBrainCategory,
} from '../data/categories';
import type { BrainCategoryId, CategoryId, GameId, GameMeta } from '../types/brain';

interface GamesViewProps {
  categoryScores: Record<BrainCategoryId, number>;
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

  const trimmedQuery = query.trim();

  const filteredGames = useMemo(() => {
    const q = trimmedQuery.toLowerCase();
    return GAMES.filter((game) => {
      if (selectedCategory !== 'all' && game.category !== selectedCategory) return false;
      if (!q) return true;
      const cat = CATEGORIES[game.category];
      return (
        game.title.toLowerCase().includes(q) ||
        game.tagline.toLowerCase().includes(q) ||
        cat.name.toLowerCase().includes(q) ||
        cat.skillLabel.toLowerCase().includes(q) ||
        (game.playersLabel?.toLowerCase().includes(q) ?? false) ||
        (!cat.countsForBrainScore && ('multiplayer fun party local'.includes(q)))
      );
    });
  }, [selectedCategory, trimmedQuery]);

  const hasFilters = selectedCategory !== 'all' || trimmedQuery.length > 0;
  const showGroupedByCategory = selectedCategory === 'all' && trimmedQuery.length === 0;

  const renderGameCard = (game: GameMeta, idx: number) => {
    const cat = CATEGORIES[game.category];
    const isParty = !cat.countsForBrainScore;
    const best = personalBests[game.id] ?? 0;
    const inDaily = !isParty && todayWorkoutIds.includes(game.id);

    return (
      <article
        key={game.id}
        className="game-card stagger-item"
        style={{
          ['--cat-color' as string]: cat.color,
          ['--cat-stage' as string]: `var(--cat-${game.category}-stage)`,
          ['--stagger-index' as string]: Math.min(idx, 6),
        }}
      >
        <div className="game-card-stage">
          {inDaily && <span className="daily-tag">Today&apos;s Daily</span>}
          {isParty && (
            <span className="party-fun-tag">
              <Sparkles size={11} aria-hidden="true" /> For Fun
            </span>
          )}
          <GameArtwork gameId={game.id} className="game-card-artwork" />
        </div>

        <div className="game-card-body">
          <span
            className="game-card-cat"
            style={{ color: `var(--cat-${game.category}-text)` }}
          >
            {cat.name} · {cat.skillLabel}
          </span>

          <h3 className="game-card-title">{game.title}</h3>
          <p className="game-card-tagline">{game.tagline}</p>

          <div className="game-card-meta">
            {isParty ? (
              <>
                <span className="meta-chip">
                  <Users size={13} aria-hidden="true" />
                  <span>{game.playersLabel ?? '2+ Players'}</span>
                </span>
                <span className="meta-chip">
                  <span>Unscored</span>
                </span>
              </>
            ) : (
              <>
                <span className="meta-chip">
                  <Clock size={13} aria-hidden="true" />
                  <span className="mono-num">~{game.estimatedSec}s</span>
                </span>
                <span className="meta-chip">
                  <Trophy size={13} aria-hidden="true" /> Best{' '}
                  <strong className="mono-num">{best > 0 ? best : '—'}</strong>
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            className={`btn btn-block game-card-btn ${inDaily ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => onLaunchGame(game.id, inDaily)}
          >
            <Play size={14} fill="currentColor" aria-hidden="true" />
            Play Now
          </button>
        </div>
      </article>
    );
  };

  return (
    <div className="view-stack">
      <div className="catalog-header">
        <div>
          <p className="catalog-kicker mono-num">
            {filteredGames.length} of {GAMES.length} visual drills &amp; party games
          </p>
          <h1>Brain Games Library</h1>
          <p className="catalog-subtitle">
            {GAMES.length} interactive games across {BRAIN_CATEGORY_IDS.length} cognitive domains
            plus local multiplayer Party mode.
          </p>
        </div>

        <label className="search-input-wrap">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value.slice(0, 40))}
            placeholder="Search games, skills, or party..."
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

      {/* Category Filter Pills (clean wrapping — zero awkward clipping) */}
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
          const gameCount = GAMES_BY_CATEGORY[catId].length;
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
                      backgroundColor: `var(--cat-${catId}-stage)`,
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
              <span className="cat-tab-count mono-num">{gameCount}</span>
            </button>
          );
        })}
      </div>

      {/* Active Category Domain Banner */}
      {selectedCategory !== 'all' && (
        <div
          className="category-focus-banner"
          style={{
            ['--cat-color' as string]: CATEGORIES[selectedCategory].color,
            ['--cat-stage' as string]: `var(--cat-${selectedCategory}-stage)`,
          }}
        >
          <div className="category-focus-left">
            <span
              className="category-focus-icon"
              style={{
                backgroundColor: `var(--cat-${selectedCategory}-stage)`,
                color: `var(--cat-${selectedCategory}-text)`,
              }}
              aria-hidden="true"
            >
              <CategoryIcon category={selectedCategory} size={18} />
            </span>
            <div>
              <h2>{CATEGORIES[selectedCategory].name}</h2>
              <p>{CATEGORIES[selectedCategory].description}</p>
            </div>
          </div>
          <div className="category-focus-score">
            {isBrainCategory(selectedCategory) ? (
              <>
                <span>Domain Rating</span>
                <strong
                  className="mono-num"
                  style={{ color: `var(--cat-${selectedCategory}-text)` }}
                >
                  {categoryScores[selectedCategory]}
                  <small> / 1000</small>
                </strong>
              </>
            ) : (
              <>
                <span>Just for Fun</span>
                <strong style={{ color: `var(--cat-${selectedCategory}-text)`, fontSize: '0.96rem' }}>
                  Not in Brain Score
                </strong>
              </>
            )}
          </div>
        </div>
      )}

      {/* Illustrated Games Grid (grouped cleanly by domain when viewing All) */}
      {filteredGames.length > 0 ? (
        showGroupedByCategory ? (
          <div className="catalog-groups">
            {CATEGORY_IDS.map((catId) => {
              const cat = CATEGORIES[catId];
              const catGames = GAMES_BY_CATEGORY[catId];
              return (
                <section
                  key={catId}
                  className="catalog-group-section"
                  aria-label={`${cat.name} games`}
                >
                  <div className="catalog-group-head">
                    <div className="catalog-group-title">
                      <span
                        className="catalog-group-icon"
                        style={{
                          backgroundColor: `var(--cat-${catId}-stage)`,
                          color: `var(--cat-${catId}-text)`,
                        }}
                        aria-hidden="true"
                      >
                        <CategoryIcon category={catId} size={17} />
                      </span>
                      <div>
                        <h2>{cat.name}</h2>
                        <p>{cat.description}</p>
                      </div>
                    </div>
                    <div className="catalog-group-meta">
                      <span className="progress-pill mono-num">{catGames.length} games</span>
                      {isBrainCategory(catId) ? (
                        <span
                          className="catalog-rating-pill mono-num"
                          style={{
                            backgroundColor: `var(--cat-${catId}-stage)`,
                            color: `var(--cat-${catId}-text)`,
                          }}
                        >
                          Score {categoryScores[catId]}
                        </span>
                      ) : (
                        <span
                          className="catalog-rating-pill"
                          style={{
                            backgroundColor: `var(--cat-${catId}-stage)`,
                            color: `var(--cat-${catId}-text)`,
                          }}
                        >
                          For Fun · Unscored
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="games-catalog-grid">
                    {catGames.map((game, idx) => renderGameCard(game, idx))}
                  </div>
                </section>
              );
            })}
          </div>
        ) : (
          <div className="games-catalog-grid">
            {filteredGames.map((game, idx) => renderGameCard(game, idx))}
          </div>
        )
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

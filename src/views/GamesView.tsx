import { useMemo, useState } from 'react';
import { Clock, Play, Search, Trophy } from 'lucide-react';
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
        cat.name.toLowerCase().includes(q)
      );
    });
  }, [selectedCategory, query]);

  return (
    <div className="view-stack">
      <div className="catalog-header">
        <div>
          <h1>Brain Games Library</h1>
          <p>12 focused cognitive games across all 6 mental domains — train freely anytime.</p>
        </div>

        <label className="search-input-wrap">
          <Search size={16} />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value.slice(0, 40))}
            placeholder="Search games or skills..."
            aria-label="Search brain training games"
          />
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
          <span className="cat-tab-count">{GAMES.length}</span>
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
                      backgroundColor: `${cat.color}22`,
                      color: cat.colorLight,
                    }
                  : undefined
              }
              onClick={() => setSelectedCategory(catId)}
            >
              <CategoryIcon category={catId} size={15} color={cat.colorLight} />
              <span>{cat.name}</span>
              <span className="cat-tab-score">{categoryScores[catId]}</span>
            </button>
          );
        })}
      </div>

      {/* Games Grid */}
      {filteredGames.length > 0 ? (
        <div className="games-catalog-grid">
          {filteredGames.map((game) => {
            const cat = CATEGORIES[game.category];
            const best = personalBests[game.id] ?? 0;
            const inDaily = todayWorkoutIds.includes(game.id);

            return (
              <article
                key={game.id}
                className="game-card"
                style={{ ['--cat-color' as string]: cat.color }}
              >
                <div className="game-card-accent" style={{ background: cat.gradient }} />
                <div className="game-card-body">
                  <div className="game-card-top">
                    <span
                      className="cat-badge"
                      style={{
                        backgroundColor: `${cat.color}1F`,
                        color: cat.colorLight,
                        borderColor: `${cat.color}44`,
                      }}
                    >
                      <CategoryIcon category={game.category} size={13} />
                      {cat.name}
                    </span>
                    {inDaily && <span className="daily-tag">In Today&apos;s Daily</span>}
                  </div>

                  <h3 className="game-card-title">{game.title}</h3>
                  <p className="game-card-tagline">{game.tagline}</p>

                  <div className="game-card-meta">
                    <span className="meta-chip">
                      <Clock size={13} /> ~{game.estimatedSec}s
                    </span>
                    <span className="meta-chip">
                      <Trophy size={13} /> Best: <strong>{best > 0 ? best : '—'}</strong>
                    </span>
                  </div>

                  <button
                    type="button"
                    className="btn btn-secondary btn-block game-card-btn"
                    onClick={() => onLaunchGame(game.id, inDaily)}
                  >
                    <Play size={15} />
                    Play Now
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="empty-card">
          <p>No games match &ldquo;{query}&rdquo;. Try another keyword or switch category.</p>
        </div>
      )}
    </div>
  );
}

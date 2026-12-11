import React, { useMemo, useState, useEffect } from 'react';
import GameCard from '../components/GameCard.jsx';
import SearchFilterBar from '../components/SearchFilterBar.jsx';
import { applySeo } from '../utils/seo.js';

export default function HomePage({
  games,
  initialCategory,
  favorites,
  recent,
  onToggleFavorite,
  onNavigate
}) {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(initialCategory || 'All');
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  useEffect(() => {
    setSelectedCategory(initialCategory || 'All');
  }, [initialCategory]);

  useEffect(() => {
    const title =
      selectedCategory && selectedCategory !== 'All'
        ? `${selectedCategory} Browser Games | PJ Game Studio`
        : 'PJ Game Studio — Play. Enjoy. Repeat.';
    applySeo({
      title,
      description:
        'Free HTML5 browser games by PJ Game Studio. Play PJ Color Rush, PJ Chicken Roads, PJ Limbo, PJ Mines, PJ Tic Tac Toe, and PJ Rock Paper Scissors instantly.',
      image: '/assets/og-banner.png',
      url: window.location.href
    });
  }, [selectedCategory]);

  const categories = useMemo(() => {
    const set = new Set(['All']);
    games.forEach((g) => set.add(g.category));
    return Array.from(set);
  }, [games]);

  const heroGame = useMemo(() => games.find((g) => g.featured) || games[0] || null, [games]);
  const featuredGames = useMemo(() => games.filter((g) => g.featured), [games]);
  const newReleases = useMemo(() => games.filter((g) => g.isNew), [games]);

  const recentGames = useMemo(() => {
    const bySlug = new Map(games.map((g) => [g.slug, g]));
    return recent.map((slug) => bySlug.get(slug)).filter(Boolean);
  }, [games, recent]);

  const filteredGames = useMemo(() => {
    const q = query.trim().toLowerCase();
    return games.filter((g) => {
      if (selectedCategory !== 'All' && g.category.toLowerCase() !== selectedCategory.toLowerCase()) {
        return false;
      }
      if (onlyFavorites && !favorites.includes(g.slug)) return false;
      if (!q) return true;
      return (
        g.title.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q)
      );
    });
  }, [games, query, selectedCategory, onlyFavorites, favorites]);

  const openGame = (game) => onNavigate(`/games/${game.slug}`);
  const isFilteredView = Boolean(query.trim() || selectedCategory !== 'All' || onlyFavorites);

  return (
    <>
      {!isFilteredView && heroGame && (
        <section className="hero-banner" aria-label="Featured spotlight">
          <div>
            <span className="hero-eyebrow">PJ Game Studio · Free Browser Arcade</span>
            <h1>Play. Enjoy. Repeat.</h1>
            <p>
              Six original and upgraded HTML5 games built for desktop, Android, and iPhone Safari—instant loading,
              accessible controls, and zero installs. Featured spotlight: <strong>{heroGame.title}</strong>.
            </p>
            <div className="hero-actions">
              <button type="button" className="btn primary" onClick={() => openGame(heroGame)}>
                Play {heroGame.title}
              </button>
              <a
                href="#all-games"
                className="btn"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('all-games')?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                Browse All {games.length} Games
              </a>
            </div>
          </div>
          <div className="hero-media">
            <img
              src={heroGame.thumbnail}
              alt={`${heroGame.title} showcase banner`}
              width="640"
              height="360"
              fetchPriority="high"
            />
          </div>
        </section>
      )}

      <SearchFilterBar
        query={query}
        onQueryChange={setQuery}
        categories={categories}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        onlyFavorites={onlyFavorites}
        onToggleOnlyFavorites={() => setOnlyFavorites((v) => !v)}
      />

      {!isFilteredView && recentGames.length > 0 && (
        <section className="section-block" aria-label="Recently Played">
          <div className="section-head">
            <h2>Recently Played</h2>
          </div>
          <div className="cards-grid">
            {recentGames.map((g) => (
              <GameCard
                key={g.id}
                game={g}
                isFavorite={favorites.includes(g.slug)}
                onToggleFavorite={onToggleFavorite}
                onPlay={openGame}
              />
            ))}
          </div>
        </section>
      )}

      {!isFilteredView && featuredGames.length > 0 && (
        <section className="section-block" aria-label="Featured Games">
          <div className="section-head">
            <h2>Featured Games</h2>
          </div>
          <div className="cards-grid">
            {featuredGames.map((g) => (
              <GameCard
                key={g.id}
                game={g}
                isFavorite={favorites.includes(g.slug)}
                onToggleFavorite={onToggleFavorite}
                onPlay={openGame}
              />
            ))}
          </div>
        </section>
      )}

      {!isFilteredView && newReleases.length > 0 && (
        <section className="section-block" aria-label="New Releases">
          <div className="section-head">
            <h2>New Releases</h2>
          </div>
          <div className="cards-grid">
            {newReleases.map((g) => (
              <GameCard
                key={g.id}
                game={g}
                isFavorite={favorites.includes(g.slug)}
                onToggleFavorite={onToggleFavorite}
                onPlay={openGame}
              />
            ))}
          </div>
        </section>
      )}

      <section className="section-block" id="all-games" aria-label="All Games Catalogue">
        <div className="section-head">
          <h2>
            {selectedCategory !== 'All' ? `${selectedCategory} Games` : 'All Games'} ({filteredGames.length})
          </h2>
        </div>
        {filteredGames.length === 0 ? (
          <div className="info-panel">
            <p style={{ margin: 0 }}>No games matched your current filter. Clear your search or switch categories.</p>
          </div>
        ) : (
          <div className="cards-grid">
            {filteredGames.map((g) => (
              <GameCard
                key={g.id}
                game={g}
                isFavorite={favorites.includes(g.slug)}
                onToggleFavorite={onToggleFavorite}
                onPlay={openGame}
              />
            ))}
          </div>
        )}
      </section>
    </>
  );
}

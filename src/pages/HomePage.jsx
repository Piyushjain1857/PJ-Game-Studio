import React from 'react';
import GameCard from '../components/GameCard.jsx';

export default function HomePage({ games, onNavigate, isDev }) {
  const publishedGames = games.filter((g) => g.status === 'published');
  const devOnlyGames = games.filter((g) => g.status !== 'published');

  function openGame(slug) {
    onNavigate(`/games/${encodeURIComponent(slug)}`);
  }

  return (
    <div>
      <section className="hero-banner" aria-label="PJ Game Studio Introduction">
        <h1>PJ Game Studio</h1>
        <p>Play. Enjoy. Repeat. — Phase 1 multi-game HTML5 platform featuring independent browser titles.</p>
      </section>

      <section aria-labelledby="heading-published">
        <div className="section-header">
          <h2 id="heading-published">Published Games ({publishedGames.length})</h2>
        </div>

        {publishedGames.length === 0 ? (
          <div className="status-panel">
            <p>No published games are currently available in the catalogue.</p>
          </div>
        ) : (
          <div className="games-grid">
            {publishedGames.map((game) => (
              <GameCard key={game.id} game={game} onPlay={openGame} />
            ))}
          </div>
        )}
      </section>

      {isDev && devOnlyGames.length > 0 && (
        <section className="dev-preview-panel" aria-labelledby="heading-dev-preview">
          <div className="section-header" style={{ marginTop: 0 }}>
            <h2 id="heading-dev-preview">Development Preview — Unpublished &amp; Restricted ({devOnlyGames.length})</h2>
          </div>
          <p style={{ marginBottom: '1rem', color: 'var(--pj-color-text-muted)' }}>
            Visible in development only. Non-published and restricted titles are excluded automatically from the public catalogue and production <code>dist/</code> builds.
          </p>
          <div className="games-grid">
            {devOnlyGames.map((game) => (
              <GameCard key={game.id} game={game} onPlay={openGame} showDevStatus />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

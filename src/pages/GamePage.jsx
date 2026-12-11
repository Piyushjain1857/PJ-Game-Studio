import React, { useEffect, useMemo, useRef, useState } from 'react';
import GameCard from '../components/GameCard.jsx';
import { applySeo } from '../utils/seo.js';

export default function GamePage({
  slug,
  games,
  favorites,
  onToggleFavorite,
  onRecordRecent,
  onNavigate
}) {
  const game = useMemo(() => games.find((g) => g.slug === slug), [games, slug]);
  const stageRef = useRef(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    if (!game) return;
    onRecordRecent(game.slug);
    applySeo({
      title: `${game.title} — Play Free on PJ Game Studio`,
      description: game.description,
      image: game.thumbnail,
      url: window.location.href,
      structuredData: {
        '@context': 'https://schema.org',
        '@type': 'VideoGame',
        name: game.title,
        description: game.description,
        genre: game.category,
        applicationCategory: 'Game',
        operatingSystem: 'Web Browser',
        author: { '@type': 'Organization', name: 'PJ Game Studio' },
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }
      }
    });
  }, [game, onRecordRecent]);

  // Listen strictly to same-origin messages from embedded game iframe
  useEffect(() => {
    const onMsg = (e) => {
      if (e.origin !== window.location.origin) return;
      // Validated telemetry event from embedded PJ Game Studio game
      if (e.data && e.data.source === 'pj-game-studio') {
        // Hook available for future portal session coordination
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, []);

  if (!game) {
    return (
      <article className="prose-card">
        <h1>Game Not Found</h1>
        <p>The game you requested does not exist or is not published yet.</p>
        <button type="button" className="btn primary" onClick={() => onNavigate('/')}>
          Back to All Games
        </button>
      </article>
    );
  }

  const related = games.filter((g) => g.slug !== game.slug).slice(0, 3);
  const isFav = favorites.includes(game.slug);

  const handleFullscreen = () => {
    const el = stageRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        document.exitFullscreen?.();
      } else {
        el.requestFullscreen?.() || el.webkitRequestFullscreen?.();
      }
    } catch {
      // Ignore fullscreen denial
    }
  };

  return (
    <>
      <div style={{ marginBottom: '12px' }}>
        <a
          href="/"
          className="btn"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
        >
          ← All Games
        </a>
      </div>

      <section className="play-stage-card" ref={stageRef} aria-label={`${game.title} game player`}>
        <div className="play-toolbar">
          <div>
            <h1 style={{ margin: 0, fontSize: '1.25rem' }}>{game.title}</h1>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
              {game.category} · v{game.version} · {game.supportedDevices?.join(', ')}
            </span>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn"
              aria-pressed={isFav}
              onClick={() => onToggleFavorite(game.slug)}
            >
              {isFav ? '♥ Favourited' : '♡ Favourite'}
            </button>
            <button type="button" className="btn" onClick={() => setReloadNonce((n) => n + 1)}>
              Restart Frame
            </button>
            <button type="button" className="btn primary" onClick={handleFullscreen}>
              Fullscreen
            </button>
          </div>
        </div>

        <div className="iframe-box">
          <iframe
            key={`${game.slug}-${reloadNonce}`}
            src={game.entryPath}
            title={`${game.title} playable game`}
            sandbox="allow-scripts allow-same-origin"
            allow="fullscreen"
          />
        </div>
      </section>

      <section className="game-info-grid" aria-label="Game details and instructions">
        <div className="info-panel">
          <h2>About {game.title}</h2>
          <p style={{ color: 'var(--text-muted)' }}>{game.description}</p>
          <h3>How to Play</h3>
          <ol>
            {(game.instructions || []).map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        </div>

        <div className="info-panel">
          <h2>Controls &amp; Details</h2>
          <ul>
            {(game.controls || []).map((ctrl, i) => (
              <li key={i}>{ctrl}</li>
            ))}
          </ul>
          <hr style={{ borderColor: 'var(--border)', margin: '14px 0' }} />
          <p style={{ margin: '0 0 6px', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            <strong>License Model:</strong> Free-to-play (no real-money wagering)
          </p>
          <p style={{ margin: '0 0 6px', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            <strong>Source:</strong> {game.sourceRepository}
          </p>
          <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-dim)', overflowWrap: 'anywhere' }}>
            <strong>Imported Commit:</strong> {game.importedCommitSha}
          </p>
        </div>
      </section>

      <section className="section-block" aria-label="Related Games">
        <div className="section-head">
          <h2>More Games from PJ Game Studio</h2>
        </div>
        <div className="cards-grid">
          {related.map((g) => (
            <GameCard
              key={g.id}
              game={g}
              isFavorite={favorites.includes(g.slug)}
              onToggleFavorite={onToggleFavorite}
              onPlay={(picked) => onNavigate(`/games/${picked.slug}`)}
            />
          ))}
        </div>
      </section>
    </>
  );
}

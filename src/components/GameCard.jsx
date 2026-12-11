import React from 'react';

export default function GameCard({ game, isFavorite, onToggleFavorite, onPlay }) {
  const handleLink = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    onPlay(game);
  };

  return (
    <article className="game-card">
      <div className="card-thumb-wrap">
        <a href={`/games/${game.slug}`} onClick={handleLink} aria-label={`Play ${game.title}`}>
          <img
            src={game.thumbnail}
            alt={`${game.title} gameplay preview`}
            width="640"
            height="360"
            loading="lazy"
          />
        </a>
        <div className="card-badges">
          {game.featured && <span className="tag feat">Featured</span>}
          {game.isNew && <span className="tag new">New</span>}
        </div>
        <button
          type="button"
          className="fav-btn"
          aria-pressed={isFavorite}
          aria-label={isFavorite ? `Remove ${game.title} from favourites` : `Add ${game.title} to favourites`}
          onClick={() => onToggleFavorite(game.slug)}
        >
          {isFavorite ? '♥' : '♡'}
        </button>
      </div>

      <div className="card-body">
        <div className="card-meta">
          <span>{game.category}</span>
          <span>v{game.version}</span>
        </div>
        <h3>{game.title}</h3>
        <p>{game.shortDescription || game.description}</p>
        <div className="card-actions">
          <a
            href={`/games/${game.slug}`}
            onClick={handleLink}
            className="btn primary"
            style={{ flex: '1 1 auto' }}
          >
            Play Now
          </a>
        </div>
      </div>
    </article>
  );
}

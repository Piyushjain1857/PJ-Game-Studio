import React from 'react';

export default function GameCard({ game, onPlay, showDevStatus = false }) {
  const isRestricted = game.status === 'restricted';

  return (
    <article className={`game-card${isRestricted ? ' game-card-restricted' : ''}`}>
      <img
        src={game.thumbnailUrl}
        alt={`${game.title} thumbnail`}
        className="game-thumb"
        width="640"
        height="360"
        loading="lazy"
      />
      <div className="game-card-body">
        <div className="game-card-meta">
          <span className="badge">{game.category}</span>
          {showDevStatus && (
            <span className={`badge${isRestricted ? ' badge-restricted' : ''}`}>
              {game.status.toUpperCase()}
            </span>
          )}
        </div>
        <h3>{game.title}</h3>
        <p>{game.description}</p>
        <button
          type="button"
          className={`btn${isRestricted ? '' : ' btn-primary'}`}
          onClick={() => onPlay(game.slug)}
        >
          {isRestricted ? 'Inspect (Dev Preview)' : 'Play Now'}
        </button>
      </div>
    </article>
  );
}

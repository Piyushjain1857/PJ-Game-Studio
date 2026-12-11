import React from 'react';

export default function GameCard({ game, onPlay, showDevStatus = false }) {
  const isRestricted = game.status === 'restricted';
  const isDraft = game.status === 'draft';

  return (
    <article className={`game-card${isRestricted || isDraft ? ' game-card-restricted' : ''}`}>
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
            <span className={`badge${isRestricted || !game.commercialUseVerified ? ' badge-restricted' : ''}`}>
              {game.status.toUpperCase()}
            </span>
          )}
        </div>
        <h3>{game.title}</h3>
        <p>{game.description}</p>
        {showDevStatus && (
          <div className="dev-meta-list">
            <div><strong>License:</strong> {game.license || '—'} ({game.licenseStatus || 'pending'})</div>
            <div><strong>Assets:</strong> {game.assetLicenseStatus || 'pending'}</div>
            <div><strong>Import:</strong> {game.importStatus || game.status} · <strong>Compat:</strong> {game.compatibilityStatus || 'verified'}</div>
            <div><strong>Custom:</strong> {game.customizationStatus || 'pending'}</div>
          </div>
        )}
        <button
          type="button"
          className={`btn${isRestricted || isDraft ? '' : ' btn-primary'}`}
          onClick={() => onPlay(game.slug)}
        >
          {isRestricted || isDraft ? 'Inspect (Dev Preview)' : 'Play Now'}
        </button>
      </div>
    </article>
  );
}

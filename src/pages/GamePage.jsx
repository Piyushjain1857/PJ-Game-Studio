import React, { useCallback, useEffect, useRef, useState } from 'react';
import { supportsFullscreen, toggleFullscreen } from '../utils/fullscreen.js';

export default function GamePage({ games, slug, onNavigate, isDev }) {
  const game = games.find((g) => g.slug === slug);
  const arenaRef = useRef(null);
  const frameRef = useRef(null);
  const [frameLoaded, setFrameLoaded] = useState(false);
  const [frameError, setFrameError] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const canFullscreen = supportsFullscreen();

  const stopEmbeddedGame = useCallback(() => {
    const frame = frameRef.current;
    if (!frame) return;
    try {
      if (frame.contentWindow && game) {
        frame.contentWindow.postMessage(
          { type: 'pjgs:stop', slug: game.slug },
          window.location.origin
        );
      }
      frame.src = 'about:blank';
    } catch {
      // Ignore cleanup errors on already-detached frames
    }
  }, [game]);

  useEffect(() => {
    setFrameLoaded(false);
    setFrameError('');
    if (game) {
      document.title = `${game.title} | PJ Game Studio`;
    }
    return () => {
      stopEmbeddedGame();
      document.title = 'PJ Game Studio — Play. Enjoy. Repeat.';
    };
  }, [game, stopEmbeddedGame]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement || document.webkitFullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange);
    };
  }, []);

  function handleBackHome() {
    stopEmbeddedGame();
    onNavigate('/');
  }

  async function handleToggleFullscreen() {
    await toggleFullscreen(arenaRef.current);
  }

  if (!game || (!isDev && game.status !== 'published')) {
    return (
      <section className="status-panel" aria-label="Game Not Available">
        <h1>Game Not Available</h1>
        <p>The requested game does not exist or is not published for public play.</p>
        <button type="button" className="btn btn-primary" onClick={() => onNavigate('/')}>
          Back to Home
        </button>
      </section>
    );
  }

  return (
    <div>
      <div className="game-toolbar">
        <div>
          <h1>{game.title}</h1>
          <p style={{ margin: '0.25rem 0 0', color: 'var(--pj-color-text-muted)' }}>
            Category: {game.category} · Version {game.version} · Standalone Entry: <code>{game.entryUrl}</code>
          </p>
        </div>

        <div className="toolbar-actions">
          <button type="button" className="btn" onClick={handleBackHome}>
            ← Back to Home
          </button>
          <a href={game.entryUrl} target="_blank" rel="noopener noreferrer" className="btn">
            Open Direct Entry
          </a>
          {canFullscreen && (
            <button type="button" className="btn btn-primary" onClick={handleToggleFullscreen}>
              {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            </button>
          )}
        </div>
      </div>

      {game.status === 'restricted' && (
        <div className="alert-banner" role="alert">
          <strong>Restricted Game (Dev Preview Only):</strong> {game.restrictionReason || 'Excluded from public portal and production builds pending Phase 2 skill-based conversion.'}
        </div>
      )}

      {frameError ? (
        <div className="status-panel" role="alert">
          <h2>Unable to Load Game</h2>
          <p>{frameError}</p>
          <button type="button" className="btn btn-primary" onClick={handleBackHome}>
            Back to Home
          </button>
        </div>
      ) : (
        <div className="arena-frame-wrap" ref={arenaRef}>
          {!frameLoaded && (
            <div className="arena-loading" role="status" aria-live="polite">
              Loading {game.title}...
            </div>
          )}
          <iframe
            ref={frameRef}
            key={game.slug}
            src={game.entryUrl}
            title={game.title}
            className="arena-frame"
            allow="fullscreen"
            referrerPolicy="no-referrer"
            onLoad={() => setFrameLoaded(true)}
            onError={() => setFrameError(`Failed to load ${game.title} frame.`)}
          />
        </div>
      )}
    </div>
  );
}

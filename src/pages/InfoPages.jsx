import React from 'react';

export function AboutPage({ onNavigate }) {
  return (
    <section className="status-panel">
      <h1>About PJ Game Studio</h1>
      <p>
        <strong>PJ Game Studio</strong> (<em>Play. Enjoy. Repeat.</em>) is a browser gaming platform built by Piyush Jain (@Piyushjain1857) using React, Vite, HTML5 Canvas, Web Audio, and modular LocalStorage isolation.
      </p>
      <p style={{ color: 'var(--pj-color-text-muted)' }}>
        Phase 1 focuses on clean architecture, existing repository migration, commercial publishing safety checks, and independent game isolation before Phase 2 UI and gameplay upgrades.
      </p>
      <button type="button" className="btn btn-primary" onClick={() => onNavigate('/')}>
        Back to Home
      </button>
    </section>
  );
}

export function NotFoundPage({ onNavigate }) {
  return (
    <section className="status-panel">
      <h1>404 — Page Not Found</h1>
      <p>The page or game route you requested could not be found.</p>
      <button type="button" className="btn btn-primary" onClick={() => onNavigate('/')}>
        Return to Games
      </button>
    </section>
  );
}

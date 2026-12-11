import React, { useEffect } from 'react';
import { applySeo } from '../utils/seo.js';

export function AboutPage({ onNavigate }) {
  useEffect(() => {
    applySeo({
      title: 'About PJ Game Studio | Piyush Jain',
      description: 'Learn about PJ Game Studio, developer Piyush Jain, and our lightweight free-to-play HTML5 browser games.',
      url: window.location.href
    });
  }, []);

  return (
    <article className="prose-card">
      <h1>About PJ Game Studio</h1>
      <p>
        <strong>PJ Game Studio</strong> (<em>Play. Enjoy. Repeat.</em>) is an independent browser gaming studio created
        by <strong>Piyush Jain</strong> (<code>@Piyushjain1857</code>). Our focus is fast, responsive, zero-install
        HTML5 Canvas and Web Audio games that run cleanly across desktop browsers, Android Chrome, and iPhone Safari.
      </p>
      <h2>Our Principles</h2>
      <ul>
        <li><strong>Skill &amp; Fun First:</strong> Every game on our platform is free-to-play, with zero real-money betting, loot boxes, or pay-to-win traps.</li>
        <li><strong>Accessibility Built In:</strong> High-contrast colors paired with geometric symbols, keyboard controls, and touch ergonomics.</li>
        <li><strong>Multi-Portal Ready:</strong> Each game runs standalone and exports cleanly into self-contained portal bundles.</li>
      </ul>
      <button type="button" className="btn primary" onClick={() => onNavigate('/')}>
        Explore All Games
      </button>
    </article>
  );
}

export function ContactPage() {
  useEffect(() => {
    applySeo({
      title: 'Contact | PJ Game Studio',
      description: 'Contact PJ Game Studio and developer Piyush Jain for game licensing, portal publishing, or bug reports.',
      url: window.location.href
    });
  }, []);

  return (
    <article className="prose-card">
      <h1>Contact PJ Game Studio</h1>
      <p>
        For game licensing inquiries, gaming portal partnerships, bug reports, or feedback, reach out to
        <strong> Piyush Jain</strong> through our official developer repository:
      </p>
      <ul>
        <li><strong>Developer:</strong> Piyush Jain</li>
        <li><strong>GitHub Profile:</strong> <a href="https://github.com/Piyushjain1857" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--cyan)' }}>github.com/Piyushjain1857</a></li>
        <li><strong>Platform Repository:</strong> <code>Piyushjain1857/PJ-Game-Studio</code></li>
      </ul>
      <p>
        When reporting an issue with a specific game, please mention the game title, your browser/OS version, and steps to reproduce the behavior.
      </p>
    </article>
  );
}

export function PrivacyPage() {
  useEffect(() => {
    applySeo({
      title: 'Privacy Policy | PJ Game Studio',
      description: 'Privacy Policy for PJ Game Studio and all hosted browser games.',
      url: window.location.href
    });
  }, []);

  return (
    <article className="prose-card">
      <h1>Privacy Policy</h1>
      <p><strong>Effective Date:</strong> December 11, 2026</p>
      <p>
        PJ Game Studio respects player privacy. Our website and games run directly in your browser without requiring
        accounts, login credentials, or personal data submission.
      </p>
      <h2>Local Storage</h2>
      <p>
        Game progress (high scores, virtual coins/stars, unlocked skins/themes, missions, and audio preferences) and portal
        preferences (favourites and recently played history) are stored locally in your browser via <code>localStorage</code> under
        namespaced <code>pjgs.*</code> keys. You can clear this data at any time via browser settings or individual game reset controls.
      </p>
      <h2>Third-Party Portal SDKs</h2>
      <p>
        Standalone and PJ Game Studio portal builds do not collect personal analytics profiles. When an individual game is
        exported and played on a third-party gaming portal (CrazyGames, GameDistribution, or GameMonetize), only that
        hosting portal&apos;s official SDK operates under that portal&apos;s privacy policy.
      </p>
    </article>
  );
}

export function TermsPage() {
  useEffect(() => {
    applySeo({
      title: 'Terms of Use | PJ Game Studio',
      description: 'Terms of Use for PJ Game Studio browser games and platform.',
      url: window.location.href
    });
  }, []);

  return (
    <article className="prose-card">
      <h1>Terms of Use</h1>
      <p><strong>Effective Date:</strong> December 11, 2026</p>
      <ul>
        <li><strong>Free Entertainment:</strong> All games on PJ Game Studio are provided free-to-play for personal entertainment. Virtual coins, stars, and cosmetics hold zero monetary value and cannot be exchanged or withdrawn.</li>
        <li><strong>Intellectual Property:</strong> Original game source code, procedural graphics, and synthesized audio belong to PJ Game Studio (Piyush Jain).</li>
        <li><strong>Fair Use:</strong> Automated scraping, unauthorized repackaging, or deceptive ad-injection into exported bundles is prohibited.</li>
      </ul>
    </article>
  );
}

export function NotFoundPage({ onNavigate }) {
  useEffect(() => {
    applySeo({
      title: '404 Page Not Found | PJ Game Studio',
      description: 'Page not found on PJ Game Studio.',
      url: window.location.href
    });
  }, []);

  return (
    <article className="prose-card" style={{ textAlign: 'center' }}>
      <h1>404 — Level Not Found</h1>
      <p style={{ marginInline: 'auto' }}>
        Looks like you hopped past the boundary! Head back to the arcade lobby to pick a game.
      </p>
      <button type="button" className="btn primary" onClick={() => onNavigate('/')}>
        Return to PJ Game Studio
      </button>
    </article>
  );
}

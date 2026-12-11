import React from 'react';
import devAuditRows from 'virtual:pjgs-dev-audit';
import GameCard from '../components/GameCard.jsx';
import { isEligibleForPublic } from '../services/catalogueService.js';

export default function HomePage({ games, onNavigate, isDev }) {
  const publishedGames = games.filter((g) => isEligibleForPublic(g));
  const devOnlyGames = games.filter((g) => !isEligibleForPublic(g));

  function openGame(slug) {
    onNavigate(`/games/${encodeURIComponent(slug)}`);
  }

  return (
    <div>
      <section className="hero-banner" aria-label="PJ Game Studio Introduction">
        <h1>PJ Game Studio</h1>
        <p>Play. Enjoy. Repeat. — Phase 1.5 multi-game HTML5 platform with license-audited open-source expansion.</p>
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

      {isDev && (devOnlyGames.length > 0 || (Array.isArray(devAuditRows) && devAuditRows.length > 0)) && (
        <section className="dev-preview-panel" aria-labelledby="heading-dev-preview">
          <div className="section-header" style={{ marginTop: 0 }}>
            <h2 id="heading-dev-preview">
              Development Preview — Draft, Conditional &amp; Restricted ({devOnlyGames.length} playable in dev)
            </h2>
          </div>
          <p style={{ marginBottom: '1rem', color: 'var(--pj-color-text-muted)' }}>
            Visible in development only. Draft, conditional-asset, restricted, and blocked titles are excluded automatically from public routes and production <code>dist/</code> builds.
          </p>

          {devOnlyGames.length > 0 && (
            <div className="games-grid">
              {devOnlyGames.map((game) => (
                <GameCard key={game.id} game={game} onPlay={openGame} showDevStatus />
              ))}
            </div>
          )}

          {Array.isArray(devAuditRows) && devAuditRows.length > 0 && (
            <div style={{ marginTop: '1.5rem' }}>
              <h3>Phase 1.5 Open-Source Expansion Audit Matrix (10 Candidates)</h3>
              <div className="audit-table-wrap">
                <table className="audit-table">
                  <thead>
                    <tr>
                      <th>PJ Title</th>
                      <th>Source</th>
                      <th>License</th>
                      <th>Import</th>
                      <th>Compat / Custom</th>
                      <th>Known Issues &amp; Required Improvements</th>
                    </tr>
                  </thead>
                  <tbody>
                    {devAuditRows.map((row) => (
                      <tr key={row.slug}>
                        <td><strong>{row.pjName}</strong></td>
                        <td>
                          <a href={row.sourceRepository} target="_blank" rel="noopener noreferrer">
                            {row.originalName}
                          </a>
                        </td>
                        <td>
                          <span className={`badge${row.licenseStatus === 'blocked' || row.assetLicenseStatus === 'blocked' ? ' badge-restricted' : ''}`}>
                            {row.licenseStatus} / {row.assetLicenseStatus}
                          </span>
                          <div className="audit-sub">{row.sourceLicense}</div>
                        </td>
                        <td>{row.importStatus}</td>
                        <td>{row.compatibilityStatus} / {row.customizationStatus}</td>
                        <td>
                          <div>{row.knownIssues}</div>
                          <div className="audit-sub">{row.publicationRestrictions}</div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const AUDIT_VIRTUAL_ID = 'virtual:pjgs-dev-audit';
const RESOLVED_AUDIT_ID = '\0' + AUDIT_VIRTUAL_ID;

/**
 * Exposes docs/open-source-audit.json exclusively in Vite dev server (`serve`),
 * compiling to an empty array in production builds (`dist/`).
 */
function devAuditVirtualPlugin() {
  let isServe = false;
  return {
    name: 'pjgs-dev-audit-virtual',
    configResolved(config) {
      isServe = config.command === 'serve';
    },
    resolveId(id) {
      if (id === AUDIT_VIRTUAL_ID) return RESOLVED_AUDIT_ID;
      return null;
    },
    load(id) {
      if (id !== RESOLVED_AUDIT_ID) return null;
      if (!isServe) return 'export default [];\n';
      const auditPath = path.resolve(__dirname, 'docs', 'open-source-audit.json');
      const data = fs.existsSync(auditPath) ? fs.readFileSync(auditPath, 'utf8') : '[]';
      return `export default ${data};\n`;
    }
  };
}

/**
 * Strips restricted and unpublished games (status !== 'published' or unverified rights)
 * from Vite's production dist/ output while keeping them inspectable under `vite dev`.
 */
function excludeNonPublishedGamesPlugin() {
  return {
    name: 'pjgs-exclude-non-published-games',
    apply: 'build',
    closeBundle() {
      const distDir = path.resolve(__dirname, 'dist');
      const catPath = path.join(distDir, 'games.json');
      if (!fs.existsSync(catPath)) return;

      const games = JSON.parse(fs.readFileSync(catPath, 'utf8'));
      const published = [];

      for (const game of games) {
        const isAllowedInProd =
          game.status === 'published' &&
          game.licenseStatus === 'approved' &&
          game.assetLicenseStatus === 'approved' &&
          game.commercialUseVerified === true;

        if (isAllowedInProd) {
          published.push(game);
        } else {
          const excludedGameDir = path.join(distDir, 'games', game.slug);
          if (fs.existsSync(excludedGameDir)) {
            fs.rmSync(excludedGameDir, { recursive: true, force: true });
          }
          if (game.thumbnail) {
            const excludedThumb = path.join(distDir, game.thumbnail.replace(/^\/+/, ''));
            if (fs.existsSync(excludedThumb)) {
              fs.rmSync(excludedThumb, { force: true });
            }
          }
        }
      }

      fs.writeFileSync(catPath, JSON.stringify(published, null, 2) + '\n', 'utf8');
      console.log(`Production filter: kept ${published.length} published games; excluded ${games.length - published.length} non-published games from dist/.`);
    }
  };
}

export default defineConfig({
  plugins: [react(), devAuditVirtualPlugin(), excludeNonPublishedGamesPlugin()],
  server: {
    port: 5173,
    strictPort: false
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true
  }
});

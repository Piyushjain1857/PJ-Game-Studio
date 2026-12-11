import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Strips restricted and unpublished games (status !== 'published') from
 * Vite's production dist/ output while keeping them inspectable under `vite dev`.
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
        if (game.status === 'published') {
          published.push(game);
        } else {
          const excludedGameDir = path.join(distDir, 'games', game.slug);
          if (fs.existsSync(excludedGameDir)) {
            fs.rmSync(excludedGameDir, { recursive: true, force: true });
          }
        }
      }

      fs.writeFileSync(catPath, JSON.stringify(published, null, 2) + '\n', 'utf8');
      console.log(`Production filter: kept ${published.length} published games; excluded ${games.length - published.length} non-published games from dist/.`);
    }
  };
}

export default defineConfig({
  plugins: [react(), excludeNonPublishedGamesPlugin()],
  server: {
    port: 5173,
    strictPort: false
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true
  }
});

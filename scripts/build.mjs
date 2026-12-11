#!/usr/bin/env node
/**
 * Build isolated per-platform distribution folders and ZIP archives in dist/.
 * Ensures only ONE platform adapter and SDK tag exist in each build.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

const PLATFORMS = [
  {
    name: 'standalone',
    gameId: '',
    headTag: '',
    adapterFile: 'adapter-standalone.js'
  },
  {
    name: 'crazygames',
    gameId: '',
    headTag: '<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>',
    adapterFile: 'adapter-crazygames.js'
  },
  {
    name: 'gamedistribution',
    gameId: 'YOUR_GD_GAME_ID',
    headTag: '<!-- GameDistribution SDK loads dynamically via adapter-gamedistribution.js once gameId is set -->',
    adapterFile: 'adapter-gamedistribution.js'
  },
  {
    name: 'gamemonetize',
    gameId: 'YOUR_GM_GAME_ID',
    headTag: '<!-- GameMonetize SDK loads dynamically via adapter-gamemonetize.js once gameId is set -->',
    adapterFile: 'adapter-gamemonetize.js'
  }
];

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

function buildPlatform(p) {
  const outDir = path.join(DIST, p.name);
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  copyDir(path.join(ROOT, 'css'), path.join(outDir, 'css'));
  copyDir(path.join(ROOT, 'js'), path.join(outDir, 'js'));
  fs.mkdirSync(path.join(outDir, 'assets'), { recursive: true });
  fs.copyFileSync(path.join(ROOT, 'assets', 'icon.svg'), path.join(outDir, 'assets', 'icon.svg'));

  const sdkDir = path.join(outDir, 'sdk');
  fs.mkdirSync(sdkDir, { recursive: true });
  fs.copyFileSync(path.join(ROOT, 'sdk', 'ad-manager.js'), path.join(sdkDir, 'ad-manager.js'));
  fs.copyFileSync(path.join(ROOT, 'sdk', p.adapterFile), path.join(sdkDir, p.adapterFile));

  const cfgJs = [
    '/* Auto-generated platform build configuration */',
    'window.PJ_PLATFORM_CONFIG = {',
    `  platform: '${p.name}',`,
    `  gameId: '${p.gameId}',`,
    '  debug: false',
    '};',
    ''
  ].join('\n');
  fs.writeFileSync(path.join(sdkDir, 'platform-config.js'), cfgJs, 'utf8');

  let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  html = html.replace('<!-- PLATFORM_SDK_HEAD -->', p.headTag);
  html = html.replace(
    /<!-- PLATFORM_ADAPTER_SCRIPTS -->[\s\S]*?<!-- \/PLATFORM_ADAPTER_SCRIPTS -->/,
    `<script defer src="./sdk/${p.adapterFile}"></script>`
  );
  fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');

  const zipName = `pj-color-rush-${p.name}.zip`;
  const zipPath = path.join(DIST, zipName);
  fs.rmSync(zipPath, { force: true });
  execFileSync('zip', ['-rq', zipPath, '.'], { cwd: outDir });

  const zipBytes = fs.statSync(zipPath).size;
  console.log(`Built ${p.name}: ${outDir} | ZIP: ${zipName} (${zipBytes} bytes)`);
}

function main() {
  fs.mkdirSync(DIST, { recursive: true });
  for (const p of PLATFORMS) {
    buildPlatform(p);
  }
}

main();

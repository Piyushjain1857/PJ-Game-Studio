#!/usr/bin/env node
/**
 * PJ Game Studio — Phase 1 Catalogue & Workspace Validator
 * Command: npm run game:validate
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const CAT_PATH = path.join(PUBLIC_DIR, 'games.json');
const DIST_DIR = path.join(ROOT, 'dist');

const VALID_STATUSES = new Set(['draft', 'testing', 'published', 'maintenance', 'restricted']);
const REQUIRED_FIELDS = [
  'id',
  'slug',
  'title',
  'category',
  'description',
  'entry',
  'thumbnail',
  'version',
  'status',
  'featured',
  'mobileSupported',
  'desktopSupported',
  'monetizationEnabled'
];

const errors = [];
const warnings = [];

function checkNestedGitDirs(dir, isRoot = true) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    if (entry.name === 'node_modules' || entry.name === '.backups') continue;
    const full = path.join(dir, entry.name);
    if (entry.name === '.git' && !isRoot) {
      errors.push(`Nested .git repository detected: ${path.relative(ROOT, full)}`);
      continue;
    }
    checkNestedGitDirs(full, false);
  }
}

function collectFiles(dir, extFilter) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectFiles(full, extFilter));
    } else if (!extFilter || extFilter(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

function validateRelativeAssets(htmlPath, slug) {
  const html = fs.readFileSync(htmlPath, 'utf8');
  const dir = path.dirname(htmlPath);
  const refs = new Set();

  for (const m of html.matchAll(/\b(?:src|href)=["']([^"'#?]+)/gi)) {
    refs.add(m[1]);
  }

  for (const ref of refs) {
    if (/^(?:https?:|data:|mailto:|javascript:)/i.test(ref)) {
      if (/^https?:/i.test(ref)) {
        errors.push(`[${slug}] External URL found in ${path.relative(ROOT, htmlPath)}: ${ref}`);
      }
      continue;
    }
    const resolved = path.resolve(dir, ref);
    if (!fs.existsSync(resolved)) {
      errors.push(`[${slug}] Broken local asset reference "${ref}" in ${path.relative(ROOT, htmlPath)}`);
    }
  }

  // Also check CSS @import / url() references inside the game
  for (const cssFile of collectFiles(dir, (n) => n.endsWith('.css'))) {
    const cssText = fs.readFileSync(cssFile, 'utf8');
    if (/https?:\/\/fonts\.googleapis\.com|cdn\.jsdelivr\.net/i.test(cssText)) {
      errors.push(`[${slug}] External CDN URL in CSS: ${path.relative(ROOT, cssFile)}`);
    }
    for (const m of cssText.matchAll(/url\(["']?([^"')#?]+)["']?\)/gi)) {
      const ref = m[1].trim();
      if (!ref || /^(?:data:|https?:|%23)/i.test(ref)) continue;
      const resolved = path.resolve(path.dirname(cssFile), ref);
      if (!fs.existsSync(resolved)) {
        errors.push(`[${slug}] Broken CSS url("${ref}") in ${path.relative(ROOT, cssFile)}`);
      }
    }
  }
}

// 1. Validate nested .git repos across project (except root .git)
checkNestedGitDirs(ROOT, true);

// 2. Parse games.json
if (!fs.existsSync(CAT_PATH)) {
  errors.push('Missing public/games.json catalogue file.');
}

let catalogue = [];
if (errors.length === 0) {
  try {
    catalogue = JSON.parse(fs.readFileSync(CAT_PATH, 'utf8'));
    if (!Array.isArray(catalogue)) {
      errors.push('public/games.json must export a JSON array.');
    }
  } catch (err) {
    errors.push(`Invalid JSON in public/games.json: ${err.message}`);
  }
}

// 3. Validate each catalogue entry
const seenIds = new Set();
const seenSlugs = new Set();

for (const g of catalogue) {
  const label = g.slug || g.id || '(unknown)';

  for (const field of REQUIRED_FIELDS) {
    if (g[field] === undefined || g[field] === null || g[field] === '') {
      if (typeof g[field] === 'boolean') continue;
      errors.push(`[${label}] Missing required metadata field: "${field}"`);
    }
  }

  if (typeof g.featured !== 'boolean' || typeof g.mobileSupported !== 'boolean' || typeof g.desktopSupported !== 'boolean' || typeof g.monetizationEnabled !== 'boolean') {
    errors.push(`[${label}] Boolean fields (featured, mobileSupported, desktopSupported, monetizationEnabled) must be booleans.`);
  }

  if (g.id) {
    if (seenIds.has(g.id)) errors.push(`Duplicate game id: "${g.id}"`);
    seenIds.add(g.id);
  }
  if (g.slug) {
    if (seenSlugs.has(g.slug)) errors.push(`Duplicate slug: "${g.slug}"`);
    seenSlugs.add(g.slug);
  }

  if (!VALID_STATUSES.has(g.status)) {
    errors.push(`[${label}] Invalid publication status "${g.status}". Allowed: ${Array.from(VALID_STATUSES).join(', ')}`);
  }

  if (g.status === 'restricted' && g.monetizationEnabled !== false) {
    errors.push(`[${label}] Restricted game MUST have monetizationEnabled === false.`);
  }

  const gameDir = path.join(PUBLIC_DIR, 'games', g.slug || '');
  if (!g.slug || !fs.existsSync(gameDir)) {
    errors.push(`[${label}] Missing game directory: public/games/${g.slug}`);
  }

  if (!g.entry || !g.entry.startsWith(`games/${g.slug}/`) || !g.entry.endsWith('index.html')) {
    errors.push(`[${label}] Invalid entry path "${g.entry}". Expected "games/${g.slug}/index.html".`);
  } else {
    const entryFull = path.join(PUBLIC_DIR, g.entry);
    if (!fs.existsSync(entryFull)) {
      errors.push(`[${label}] Missing entry index.html: ${entryFull}`);
    } else {
      validateRelativeAssets(entryFull, label);
    }
  }

  if (g.thumbnail) {
    const thumbFull = path.join(PUBLIC_DIR, g.thumbnail.replace(/^\/+/, ''));
    if (!fs.existsSync(thumbFull)) {
      errors.push(`[${label}] Missing thumbnail file: public/${g.thumbnail}`);
    }
  }

  for (const jsFile of collectFiles(gameDir, (n) => n.endsWith('.js'))) {
    try {
      execFileSync('node', ['--check', jsFile], { stdio: 'pipe' });
    } catch (err) {
      errors.push(`[${label}] JS syntax error in ${path.relative(ROOT, jsFile)}: ${err.stderr?.toString() || err.message}`);
    }
  }
}

// 4. Verify production build output excludes restricted & non-published games when dist/ exists
if (fs.existsSync(DIST_DIR)) {
  const distCatPath = path.join(DIST_DIR, 'games.json');
  if (!fs.existsSync(distCatPath)) {
    errors.push('dist/ exists but dist/games.json is missing.');
  } else {
    try {
      const distGames = JSON.parse(fs.readFileSync(distCatPath, 'utf8'));
      for (const dg of distGames) {
        if (dg.status !== 'published') {
          errors.push(`dist/games.json contains non-published game "${dg.slug}" (status: ${dg.status}).`);
        }
      }
      for (const g of catalogue) {
        if (g.status !== 'published') {
          const leakedDir = path.join(DIST_DIR, 'games', g.slug);
          if (fs.existsSync(leakedDir)) {
            errors.push(`Restricted/non-published game directory leaked into dist/: dist/games/${g.slug}`);
          }
        }
      }
    } catch (err) {
      errors.push(`Invalid dist/games.json: ${err.message}`);
    }
  }
} else {
  warnings.push('dist/ does not exist yet; run `npm run build` then re-run `npm run game:validate` to verify production exclusion.');
}

if (warnings.length > 0) {
  warnings.forEach((w) => console.warn(`WARN: ${w}`));
}

if (errors.length > 0) {
  console.error(`Validation FAILED with ${errors.length} error(s):`);
  errors.forEach((e) => console.error(`  - ${e}`));
  process.exit(1);
}

const pubCount = catalogue.filter((g) => g.status === 'published').length;
const resCount = catalogue.filter((g) => g.status === 'restricted').length;
console.log(
  `Validation PASS: ${catalogue.length} catalogued games (${pubCount} published, ${resCount} restricted) verified clean.`
);

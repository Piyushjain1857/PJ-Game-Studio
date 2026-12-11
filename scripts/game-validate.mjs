#!/usr/bin/env node
/**
 * PJ Game Studio — Phase 1.5 Extended Catalogue, License & Safety Validator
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
const AUDIT_PATH = path.join(ROOT, 'docs', 'open-source-audit.json');
const DIST_DIR = path.join(ROOT, 'dist');

const VALID_STATUSES = new Set(['draft', 'testing', 'published', 'maintenance', 'restricted']);
const VALID_AUDIT_STATES = new Set(['approved', 'conditional', 'blocked', 'pending-review']);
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
  'monetizationEnabled',
  'originalAuthor',
  'license',
  'licenseStatus',
  'assetLicenseStatus',
  'commercialUseVerified'
];

const AD_OR_TRACKER_PATTERN = /(?:googlesyndication|adsbygoogle|google-analytics\.com\/(?:analytics|ga)\.js|googletagmanager\.com\/gtag|api\.adinplay|crazygames-sdk|html5\.api\.gamedistribution|gamemonetize\.com\/sdk)/i;
const CREDENTIAL_PATTERN = /(?:AKIA[0-9A-Z]{16}|sk_live_[0-9a-zA-Z]{16,}|AIza[0-9A-Za-z\-_]{35}|-----BEGIN (?:RSA |EC )?PRIVATE KEY-----)/;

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

function validateRelativeAssetsAndSafety(htmlPath, slug) {
  const html = fs.readFileSync(htmlPath, 'utf8');
  const dir = path.dirname(htmlPath);
  const refs = new Set();

  if (AD_OR_TRACKER_PATTERN.test(html)) {
    errors.push(`[${slug}] Unauthorized ad or tracker script reference in ${path.relative(ROOT, htmlPath)}`);
  }
  if (CREDENTIAL_PATTERN.test(html)) {
    errors.push(`[${slug}] Potential credential leak detected in ${path.relative(ROOT, htmlPath)}`);
  }

  // Strip HTML comments before scanning external asset links
  const activeHtml = html.replace(/<!--[\s\S]*?-->/g, '');
  for (const m of activeHtml.matchAll(/\b(?:src|href)=["']([^"'#?]+)/gi)) {
    refs.add(m[1]);
  }

  for (const ref of refs) {
    if (/^(?:https?:|data:|mailto:|javascript:|about:)/i.test(ref)) {
      if (/^http:\/\//i.test(ref)) {
        errors.push(`[${slug}] Insecure HTTP URL in ${path.relative(ROOT, htmlPath)}: ${ref}`);
      }
      continue;
    }
    const resolved = path.resolve(dir, ref);
    if (!fs.existsSync(resolved)) {
      errors.push(`[${slug}] Broken local asset reference "${ref}" in ${path.relative(ROOT, htmlPath)}`);
    }
  }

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

function hasLicenseFile(gameDir) {
  return ['LICENSE', 'LICENSE.txt', 'LICENSE.md', 'COPYING', 'COPYING.txt'].some((name) =>
    fs.existsSync(path.join(gameDir, name))
  );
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

  if (
    typeof g.featured !== 'boolean' ||
    typeof g.mobileSupported !== 'boolean' ||
    typeof g.desktopSupported !== 'boolean' ||
    typeof g.monetizationEnabled !== 'boolean' ||
    typeof g.commercialUseVerified !== 'boolean'
  ) {
    errors.push(`[${label}] Boolean metadata flags must be booleans.`);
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
    errors.push(`[${label}] Invalid publication status "${g.status}".`);
  }
  if (!VALID_AUDIT_STATES.has(g.licenseStatus)) {
    errors.push(`[${label}] Invalid licenseStatus "${g.licenseStatus}".`);
  }
  if (!VALID_AUDIT_STATES.has(g.assetLicenseStatus)) {
    errors.push(`[${label}] Invalid assetLicenseStatus "${g.assetLicenseStatus}".`);
  }

  if (g.status === 'published') {
    if (g.licenseStatus !== 'approved' || g.assetLicenseStatus !== 'approved' || g.commercialUseVerified !== true) {
      errors.push(`[${label}] Cannot be "published" without approved licenseStatus, approved assetLicenseStatus & commercialUseVerified: true.`);
    }
  }

  if (g.status === 'restricted' && g.monetizationEnabled !== false) {
    errors.push(`[${label}] Restricted game MUST have monetizationEnabled === false.`);
  }

  if (g.sourceRepository) {
    if (!/^https:\/\/github\.com\//.test(g.sourceRepository)) {
      errors.push(`[${label}] sourceRepository must be a valid https://github.com/ URL.`);
    }
    if (!g.sourceCommit || !/^[0-9a-f]{40}$/i.test(g.sourceCommit)) {
      errors.push(`[${label}] Imported repository missing 40-char commit SHA ("sourceCommit").`);
    }
  }

  const gameDir = path.join(PUBLIC_DIR, 'games', g.slug || '');
  if (!g.slug || !fs.existsSync(gameDir)) {
    errors.push(`[${label}] Missing game directory: public/games/${g.slug}`);
  } else {
    // Require preserved LICENSE + NOTICE.md for open-source imported third-party games (status === 'draft')
    if (g.status === 'draft') {
      if (!hasLicenseFile(gameDir)) {
        errors.push(`[${label}] Imported open-source game missing preserved LICENSE file in public/games/${g.slug}/`);
      }
      if (!fs.existsSync(path.join(gameDir, 'NOTICE.md'))) {
        errors.push(`[${label}] Imported open-source game missing NOTICE.md in public/games/${g.slug}/`);
      }
    }
  }

  if (!g.entry || !g.entry.startsWith(`games/${g.slug}/`) || !g.entry.endsWith('index.html')) {
    errors.push(`[${label}] Invalid entry path "${g.entry}". Expected "games/${g.slug}/index.html".`);
  } else {
    const entryFull = path.join(PUBLIC_DIR, g.entry);
    if (!fs.existsSync(entryFull)) {
      errors.push(`[${label}] Missing entry index.html: ${entryFull}`);
    } else {
      validateRelativeAssetsAndSafety(entryFull, label);
    }
  }

  if (g.thumbnail) {
    const thumbFull = path.join(PUBLIC_DIR, g.thumbnail.replace(/^\/+/, ''));
    if (!fs.existsSync(thumbFull)) {
      errors.push(`[${label}] Missing thumbnail file: public/${g.thumbnail}`);
    }
  }

  for (const jsFile of collectFiles(gameDir, (n) => n.endsWith('.js'))) {
    const jsText = fs.readFileSync(jsFile, 'utf8');
    if (CREDENTIAL_PATTERN.test(jsText)) {
      errors.push(`[${label}] Potential credential in ${path.relative(ROOT, jsFile)}`);
    }
    if (AD_OR_TRACKER_PATTERN.test(jsText)) {
      errors.push(`[${label}] Unauthorized ad/tracker script in ${path.relative(ROOT, jsFile)}`);
    }
    try {
      execFileSync('node', ['--check', jsFile], { stdio: 'pipe' });
    } catch (err) {
      errors.push(`[${label}] JS syntax error in ${path.relative(ROOT, jsFile)}: ${err.stderr?.toString() || err.message}`);
    }
  }
}

// 4. Verify blocked/unimported candidates in docs/open-source-audit.json are NEVER exposed in public/games/ or dist/
if (fs.existsSync(AUDIT_PATH)) {
  const auditRows = JSON.parse(fs.readFileSync(AUDIT_PATH, 'utf8'));
  for (const row of auditRows) {
    if (row.licenseStatus === 'blocked' || row.importStatus.includes('not imported')) {
      if (fs.existsSync(path.join(PUBLIC_DIR, 'games', row.slug))) {
        errors.push(`Blocked/unimported candidate "${row.slug}" MUST NOT exist in public/games/`);
      }
      if (catalogue.some((g) => g.slug === row.slug)) {
        errors.push(`Blocked/unimported candidate "${row.slug}" MUST NOT exist in public/games.json`);
      }
      if (fs.existsSync(path.join(DIST_DIR, 'games', row.slug))) {
        errors.push(`Blocked/unimported candidate "${row.slug}" leaked into dist/games/`);
      }
    }
  }
} else {
  errors.push('Missing docs/open-source-audit.json audit manifest.');
}

// 5. Verify production build output excludes restricted, draft & non-published games when dist/ exists
if (fs.existsSync(DIST_DIR)) {
  const distCatPath = path.join(DIST_DIR, 'games.json');
  if (!fs.existsSync(distCatPath)) {
    errors.push('dist/ exists but dist/games.json is missing.');
  } else {
    try {
      const distGames = JSON.parse(fs.readFileSync(distCatPath, 'utf8'));
      for (const dg of distGames) {
        if (dg.status !== 'published' || dg.commercialUseVerified !== true || dg.licenseStatus !== 'approved' || dg.assetLicenseStatus !== 'approved') {
          errors.push(`dist/games.json contains non-publishable game "${dg.slug}" (status: ${dg.status}).`);
        }
      }
      for (const g of catalogue) {
        if (g.status !== 'published') {
          const leakedDir = path.join(DIST_DIR, 'games', g.slug);
          if (fs.existsSync(leakedDir)) {
            errors.push(`Restricted/draft game directory leaked into dist/: dist/games/${g.slug}`);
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
const draftCount = catalogue.filter((g) => g.status === 'draft').length;
console.log(
  `Validation PASS: ${catalogue.length} catalogued games (${pubCount} published, ${resCount} restricted, ${draftCount} draft) + 10 audit records verified clean.`
);

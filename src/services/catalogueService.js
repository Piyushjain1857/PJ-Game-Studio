const VALID_STATUSES = new Set(['draft', 'testing', 'published', 'maintenance', 'restricted']);

export function normalizeAssetPath(relPath) {
  if (!relPath || typeof relPath !== 'string') return '';
  if (/^(?:https?:|data:|javascript:)/i.test(relPath)) return '';
  return '/' + relPath.replace(/^\/+/, '');
}

export function isEligibleForPublic(item) {
  return (
    item &&
    item.status === 'published' &&
    item.licenseStatus === 'approved' &&
    item.assetLicenseStatus === 'approved' &&
    item.commercialUseVerified === true
  );
}

export function filterCatalogueGames(rawGames, options = {}) {
  const { includeDevPreview = false } = options;
  if (!Array.isArray(rawGames)) return [];

  return rawGames
    .filter((item) => item && typeof item.slug === 'string' && VALID_STATUSES.has(item.status))
    .map((item) => ({
      ...item,
      entryUrl: normalizeAssetPath(item.entry),
      thumbnailUrl: normalizeAssetPath(item.thumbnail)
    }))
    .filter((item) => item.entryUrl && item.thumbnailUrl)
    .filter((item) => (includeDevPreview ? true : isEligibleForPublic(item)));
}

export async function fetchCatalogue(options = {}) {
  const response = await fetch('/games.json', { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`Unable to load catalogue (HTTP ${response.status})`);
  }
  const raw = await response.json();
  return filterCatalogueGames(raw, options);
}

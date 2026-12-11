const REQUIRED_KEYS = ['id', 'title', 'slug', 'category', 'description', 'thumbnail', 'entryPath', 'version', 'status'];

export function validateGameRecord(game) {
  if (!game || typeof game !== 'object') return { valid: false, reason: 'Invalid object' };
  for (const key of REQUIRED_KEYS) {
    if (typeof game[key] !== 'string' || !game[key].trim()) {
      return { valid: false, reason: `Missing required field: ${key}` };
    }
  }
  if (!game.entryPath.startsWith('/games/') || !game.entryPath.endsWith('.html')) {
    return { valid: false, reason: `Invalid entryPath: ${game.entryPath}` };
  }
  if (!game.thumbnail.startsWith('/assets/')) {
    return { valid: false, reason: `Invalid thumbnail path: ${game.thumbnail}` };
  }
  return { valid: true };
}

export async function fetchPublishedGames() {
  const res = await fetch('/games.json', { cache: 'no-cache' });
  if (!res.ok) {
    throw new Error(`Failed to load games catalogue (${res.status})`);
  }
  const data = await res.json();
  if (!Array.isArray(data)) {
    throw new Error('Catalogue format must be an array');
  }
  return data.filter((g) => g.status === 'published' && validateGameRecord(g).valid);
}

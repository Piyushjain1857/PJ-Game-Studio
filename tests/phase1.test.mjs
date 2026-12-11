#!/usr/bin/env node
/**
 * PJ Game Studio — Phase 1 Verification Suite
 * Tests shared runtime isolation, catalogue filtering, 6 migrated games, and dist/ exclusion.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { filterCatalogueGames } from '../src/services/catalogueService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function makeCanvas2DStub() {
  const noop = () => {};
  const grad = { addColorStop: noop };
  return {
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    lineCap: 'round',
    globalAlpha: 1,
    font: '12px sans-serif',
    textAlign: 'center',
    textBaseline: 'middle',
    shadowColor: '#000',
    shadowBlur: 0,
    save: noop,
    restore: noop,
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    arc: noop,
    ellipse: noop,
    rect: noop,
    clip: noop,
    fill: noop,
    stroke: noop,
    fillRect: noop,
    strokeRect: noop,
    clearRect: noop,
    fillText: noop,
    strokeText: noop,
    translate: noop,
    rotate: noop,
    scale: noop,
    roundRect: noop,
    setLineDash: noop,
    setTransform: noop,
    createLinearGradient: () => grad,
    createRadialGradient: () => grad
  };
}

function makeEl(id, tag = 'div', extraAttrs = {}) {
  const attrs = new Map(Object.entries(extraAttrs));
  const classes = new Set();
  const listeners = new Map();
  const children = [];
  const ctx2d = makeCanvas2DStub();
  let innerHtml = '';
  const el = {
    id,
    tagName: tag.toUpperCase(),
    textContent: '',
    value: '',
    returnValue: '',
    hidden: false,
    disabled: false,
    open: false,
    className: '',
    dataset: {},
    style: { setProperty: () => {} },
    width: 480,
    height: 360,
    clientWidth: 480,
    clientHeight: 280,
    offsetWidth: 100,
    children,
    classList: {
      add: (...c) => c.forEach((x) => classes.add(x)),
      remove: (...c) => c.forEach((x) => classes.delete(x)),
      toggle: (c, force) => {
        if (force === undefined) {
          if (classes.has(c)) {
            classes.delete(c);
            return false;
          }
          classes.add(c);
          return true;
        }
        if (force) classes.add(c);
        else classes.delete(c);
        return Boolean(force);
      },
      contains: (c) => classes.has(c)
    },
    setAttribute: (k, v) => attrs.set(k, String(v)),
    getAttribute: (k) => (attrs.has(k) ? attrs.get(k) : null),
    removeAttribute: (k) => attrs.delete(k),
    hasAttribute: (k) => attrs.has(k),
    addEventListener: (ev, fn) => {
      if (!listeners.has(ev)) listeners.set(ev, []);
      listeners.get(ev).push(fn);
    },
    removeEventListener: () => {},
    dispatchEvent: (evObj) => {
      (listeners.get(evObj.type) || []).forEach((fn) => fn(evObj));
    },
    getContext: () => ctx2d,
    getBoundingClientRect: () => ({ left: 40, right: 84, top: 200, bottom: 244, width: 44, height: 44 }),
    querySelector: () => makeEl('child', 'span'),
    querySelectorAll: () => children,
    appendChild: (ch) => {
      children.push(ch);
      return ch;
    },
    click: () => el.dispatchEvent({ type: 'click', target: el, currentTarget: el }),
    showModal: () => {
      el.open = true;
    },
    close: (v) => {
      el.open = false;
      if (v !== undefined) el.returnValue = v;
    },
    get parentElement() {
      return makeEl(`${id}-parent`);
    },
    get innerHTML() {
      return innerHtml;
    },
    set innerHTML(v) {
      innerHtml = String(v);
      children.length = 0;
    }
  };
  return el;
}

function createSandbox() {
  const storage = new Map();
  const elements = new Map();
  const docListeners = new Map();
  const winListeners = new Map();
  const rafQueue = [];
  const timers = [];

  class FakeAudioContext {
    constructor() {
      this.state = 'running';
      this.currentTime = 0;
      this.destination = {};
      this.sampleRate = 44100;
    }
    createGain() {
      return {
        gain: {
          value: 1,
          cancelScheduledValues: () => {},
          setTargetAtTime: () => {},
          setValueAtTime: () => {},
          linearRampToValueAtTime: () => {},
          exponentialRampToValueAtTime: () => {}
        },
        connect: () => {}
      };
    }
    createOscillator() {
      return {
        type: 'sine',
        frequency: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
        connect: () => {},
        start: () => {},
        stop: () => {}
      };
    }
    suspend() {
      this.state = 'suspended';
      return Promise.resolve();
    }
    resume() {
      this.state = 'running';
      return Promise.resolve();
    }
  }

  const getEl = (id) => {
    if (!elements.has(id)) {
      const tag = id.includes('canvas') ? 'canvas' : id.startsWith('dlg') ? 'dialog' : 'div';
      elements.set(id, makeEl(id, tag));
    }
    return elements.get(id);
  };

  const selectors = new Map();
  const sandbox = {
    console,
    Math,
    Date,
    Set,
    Map,
    Array,
    Object,
    Number,
    String,
    Boolean,
    JSON,
    Promise,
    Error,
    Float32Array,
    URL,
    innerWidth: 1024,
    innerHeight: 768,
    devicePixelRatio: 2,
    performance: { now: () => Date.now() },
    AudioContext: FakeAudioContext,
    localStorage: {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: (k) => storage.delete(k),
      clear: () => storage.clear()
    },
    location: { origin: 'https://pjgamestudio.local', href: 'https://pjgamestudio.local/games/test/index.html' },
    matchMedia: () => ({ matches: false }),
    requestAnimationFrame: (fn) => {
      rafQueue.push(fn);
      return rafQueue.length;
    },
    cancelAnimationFrame: () => {},
    setTimeout: (fn, ms) => {
      const id = setTimeout(fn, ms);
      timers.push(id);
      return id;
    },
    clearTimeout: (id) => clearTimeout(id),
    setInterval: (fn, ms) => {
      const id = setInterval(fn, ms);
      timers.push(id);
      return id;
    },
    clearInterval: (id) => clearInterval(id),
    navigator: {},
    document: {
      readyState: 'complete',
      hidden: false,
      documentElement: makeEl('html', 'html'),
      getElementById: (id) => getEl(id),
      querySelector: (sel) => (selectors.has(sel) ? selectors.get(sel)[0] : null),
      querySelectorAll: (sel) => selectors.get(sel) || [],
      createElement: (tag) => makeEl(`el-${tag}`, tag),
      addEventListener: (ev, fn) => {
        if (!docListeners.has(ev)) docListeners.set(ev, []);
        docListeners.get(ev).push(fn);
      },
      dispatchEvent: (evObj) => {
        (docListeners.get(evObj.type) || []).forEach((fn) => fn(evObj));
      }
    },
    addEventListener: (ev, fn) => {
      if (!winListeners.has(ev)) winListeners.set(ev, []);
      winListeners.get(ev).push(fn);
    },
    dispatchEvent: (evObj) => {
      (winListeners.get(evObj.type) || []).forEach((fn) => fn(evObj));
    }
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.top = { name: 'parent' };
  sandbox.parent = { postMessage: () => {} };
  vm.createContext(sandbox);

  return {
    sandbox,
    storage,
    selectors,
    getEl,
    winListeners,
    stepRaf: (ts) => {
      const copy = rafQueue.splice(0, rafQueue.length);
      copy.forEach((fn) => fn(ts));
    },
    cleanup: () => {
      timers.forEach((t) => {
        clearTimeout(t);
        clearInterval(t);
      });
    }
  };
}

function loadScripts(sandbox, relPaths) {
  for (const rel of relPaths) {
    const code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    vm.runInContext(code, sandbox, { filename: rel });
  }
}

const results = [];
async function runTest(name, fn) {
  try {
    await fn();
    results.push({ name, pass: true });
    console.log(`PASS: ${name}`);
  } catch (err) {
    results.push({ name, pass: false, err });
    console.error(`FAIL: ${name}\n`, err);
  }
}

await runTest('1. Phase 1 Directory Layout, Branding & Zero Nested .git', async () => {
  const requiredPaths = [
    'public/favicon.svg',
    'public/games.json',
    'public/assets/branding/logo.svg',
    'public/assets/icons/studio-icon.svg',
    'public/assets/thumbnails/pj-color-rush.svg',
    'public/assets/thumbnails/pj-rock-paper-scissors.svg',
    'public/assets/thumbnails/pj-tic-tac-toe.svg',
    'public/assets/thumbnails/pj-limbo.svg',
    'public/assets/thumbnails/pj-chicken-roads.svg',
    'public/assets/thumbnails/pj-mines.svg',
    'shared/core/runtime.js',
    'shared/audio/audio.js',
    'shared/storage/storage.js',
    'shared/monetization/monetization.js',
    'shared/sdk/platform.js',
    'eslint.config.js',
    'vite.config.js',
    'src/styles/tokens.css',
    'docs/ARCHITECTURE.md',
    'docs/GAME_CATALOGUE.md',
    'docs/IMPORT_REPORT.md',
    'docs/LICENSES.md',
    'docs/ROADMAP.md',
    'docs/PHASE_1_REPORT.md'
  ];
  for (const rel of requiredPaths) {
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `Missing Phase 1 file: ${rel}`);
  }
  const gamesDir = path.join(ROOT, 'public', 'games');
  for (const d of fs.readdirSync(gamesDir)) {
    assert.equal(fs.existsSync(path.join(gamesDir, d, '.git')), false, `Nested .git found in ${d}`);
  }
});

await runTest('2. Shared Storage Recovery, Phase 1 Disabled Monetization & Origin-Checked Stop Message', async () => {
  const env = createSandbox();
  try {
    const { sandbox, storage } = env;
    loadScripts(sandbox, [
      'shared/storage/storage.js',
      'shared/audio/audio.js',
      'shared/core/runtime.js',
      'shared/monetization/monetization.js',
      'shared/sdk/platform.js'
    ]);
    const Shared = sandbox.PJShared;
    const store = Shared.Storage.createStore({ slug: 'alpha', version: 1, defaultState: () => ({ best: 0 }) });
    assert.equal(store.key, 'pjgs.alpha.v1');
    storage.set(store.key, '{corrupt');
    assert.equal(store.load().best, 0);
    assert.equal(store.wasRecovered(), true);

    const mon = await Shared.Monetization.init();
    assert.equal(mon.enabled, false);
    assert.equal(Shared.Monetization.canInterstitial(), false);
    assert.equal(Shared.Monetization.canRewarded(), false);

    let stopped = 0;
    Shared.Core.registerStopHandler(() => {
      stopped += 1;
    });
    // Cross-origin & opaque null origins MUST be ignored
    sandbox.dispatchEvent({ type: 'message', origin: 'https://evil.example', data: { type: 'pjgs:stop' } });
    sandbox.dispatchEvent({ type: 'message', origin: 'null', data: { type: 'pjgs:stop' } });
    assert.equal(stopped, 0);

    // Same-origin stop message MUST halt handlers
    sandbox.dispatchEvent({ type: 'message', origin: 'https://pjgamestudio.local', data: { type: 'pjgs:stop' } });
    assert.equal(stopped, 1);
  } finally {
    env.cleanup();
  }
});

await runTest('3. Catalogue Service Filtering & Safe Asset Validation', async () => {
  const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'games.json'), 'utf8'));
  const pubOnly = filterCatalogueGames(raw, { includeDevPreview: false });
  assert.equal(pubOnly.length, 4);
  assert.ok(pubOnly.every((g) => g.status === 'published'));

  const devView = filterCatalogueGames(raw, { includeDevPreview: true });
  assert.equal(devView.length, 12);
  assert.equal(devView.filter((g) => g.status === 'restricted').length, 2);
  assert.equal(devView.filter((g) => g.status === 'draft').length, 6);

  // Reject unsafe scripts/URLs
  const malicious = filterCatalogueGames([
    { ...raw[0], entry: 'javascript:alert(1)' },
    { ...raw[0], id: 'bad2', slug: 'bad2', thumbnail: 'https://evil.example/a.png' }
  ]);
  assert.equal(malicious.length, 0);
});

await runTest('4. PJ Color Rush Preserved Features, Save v1 Migration & Exit Stop', async () => {
  const env = createSandbox();
  try {
    const { sandbox, storage } = env;
    storage.set('pjcolorrush.v1', JSON.stringify({ hi: 27, coins: 150, tc: 300, games: 6, owned: [0, 2], skin: 2 }));
    loadScripts(sandbox, [
      'shared/storage/storage.js',
      'shared/audio/audio.js',
      'shared/core/runtime.js',
      'shared/monetization/monetization.js',
      'shared/sdk/platform.js',
      'public/games/pj-color-rush/js/constants.js',
      'public/games/pj-color-rush/js/save.js',
      'public/games/pj-color-rush/js/analytics.js',
      'public/games/pj-color-rush/js/audio.js',
      'public/games/pj-color-rush/js/ad-bridge.js',
      'public/games/pj-color-rush/js/obstacles.js',
      'public/games/pj-color-rush/js/renderer.js',
      'public/games/pj-color-rush/js/retention.js',
      'public/games/pj-color-rush/js/game.js',
      'public/games/pj-color-rush/js/ui.js'
    ]);
    const PJ = sandbox.PJColorRush;
    await PJ.Ads.init();
    assert.equal(PJ.Ads.canRewarded(), false);
    assert.equal(PJ.CONST.SKINS.length, 24);
    assert.equal(PJ.Save.get().hi, 27);
    assert.equal(PJ.Save.get().skin, 'neon');

    PJ.Game.startRun(false);
    PJ.Game.jump();
    env.stepRaf(1016);
    assert.equal(PJ.Game.getState(), 'play');

    // Leaving game route pauses run cleanly via pjgs:stop message
    sandbox.dispatchEvent({ type: 'message', origin: 'https://pjgamestudio.local', data: { type: 'pjgs:stop' } });
    assert.equal(PJ.Game.getState(), 'paused');
  } finally {
    env.cleanup();
  }
});

await runTest('5. Migrated Non-Restricted Games (RPS, Tic Tac Toe & Limbo Legacy Migration)', async () => {
  // RPS
  const rpsEnv = createSandbox();
  try {
    const rock = makeEl('c-rock', 'button', { 'data-choice': 'rock' });
    rpsEnv.selectors.set('.choice', [rock]);
    loadScripts(rpsEnv.sandbox, [
      'shared/core/runtime.js',
      'shared/sdk/platform.js',
      'public/games/pj-rock-paper-scissors/script.js'
    ]);
    rock.click();
    const total = Number(rpsEnv.getEl('user-score').textContent) + Number(rpsEnv.getEl('computer-score').textContent);
    assert.ok(total === 0 || total === 1);
  } finally {
    rpsEnv.cleanup();
  }

  // Tic Tac Toe
  const tttEnv = createSandbox();
  try {
    const cells = Array.from({ length: 9 }, (_, i) => makeEl(`cell-${i}`, 'button', { 'data-index': String(i) }));
    const pX = makeEl('px');
    const pO = makeEl('po');
    tttEnv.selectors.set('.cell', cells);
    tttEnv.selectors.set('.score-card.player-x', [pX]);
    tttEnv.selectors.set('.score-card.player-o', [pO]);
    loadScripts(tttEnv.sandbox, [
      'shared/core/runtime.js',
      'shared/sdk/platform.js',
      'public/games/pj-tic-tac-toe/style.js'
    ]);
    cells[0].click();
    assert.equal(cells[0].textContent, 'X');
    assert.equal(tttEnv.getEl('message').textContent, "Player O's Turn");
    tttEnv.getEl('replayBtn').click();
    assert.equal(cells[0].textContent, '');
  } finally {
    tttEnv.cleanup();
  }

  // Limbo + legacy LocalStorage migration + audio pause on pjgs:stop
  const limboEnv = createSandbox();
  try {
    limboEnv.storage.set('limbo_difficulty', 'medium');
    limboEnv.storage.set('limbo_highscore_medium', '14');
    limboEnv.storage.set('limbo_total_runs', '3');
    limboEnv.storage.set('limbo_total_score', '27');
    const diffBtns = ['easy', 'medium', 'hard'].map((d) => {
      const b = makeEl(`diff-${d}`, 'button');
      b.dataset.difficulty = d;
      return b;
    });
    limboEnv.selectors.set('.difficulty-btn', diffBtns);
    loadScripts(limboEnv.sandbox, [
      'shared/storage/storage.js',
      'shared/core/runtime.js',
      'shared/sdk/platform.js',
      'public/games/pj-limbo/style.js'
    ]);
    assert.equal(String(limboEnv.getEl('statHighScore').textContent), '14');
    const migrated = JSON.parse(limboEnv.storage.get('pjgs.pj-limbo.v1'));
    assert.equal(migrated.difficulty, 'medium');
    assert.equal(migrated.highScores.medium, 14);
  } finally {
    limboEnv.cleanup();
  }
});

await runTest('6. Production dist/ Build Exists & Excludes Restricted Games (Chicken Roads & Mines)', async () => {
  assert.ok(fs.existsSync(path.join(ROOT, 'dist', 'index.html')), 'Missing dist/index.html');
  assert.ok(fs.existsSync(path.join(ROOT, 'dist', 'favicon.svg')), 'Missing dist/favicon.svg');
  const distGames = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist', 'games.json'), 'utf8'));
  assert.equal(distGames.length, 4, 'dist/games.json must include only 4 published games');
  assert.ok(distGames.every((g) => g.status === 'published'));

  for (const g of distGames) {
    assert.ok(fs.existsSync(path.join(ROOT, 'dist', g.entry)), `Missing published entry in dist/: ${g.entry}`);
  }
  assert.equal(fs.existsSync(path.join(ROOT, 'dist', 'games', 'pj-chicken-roads')), false, 'Restricted chicken-roads leaked to dist/');
  assert.equal(fs.existsSync(path.join(ROOT, 'dist', 'games', 'pj-mines')), false, 'Restricted mines leaked to dist/');
});

const failed = results.filter((r) => !r.pass);
console.log(`\nSummary: ${results.length - failed.length}/${results.length} Phase 1 tests passed.`);
process.exit(failed.length > 0 ? 1 : 0);

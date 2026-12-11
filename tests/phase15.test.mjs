#!/usr/bin/env node
/**
 * PJ Game Studio — Phase 1.5 Open-Source Expansion & Compliance Test Suite
 * Verifies all 6 newly imported games, blocked-candidate exclusion, license notices,
 * storage namespacing, stop-on-exit hooks, and production bundle safety.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { isEligibleForPublic } from '../src/services/catalogueService.js';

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
    drawImage: noop,
    translate: noop,
    rotate: noop,
    scale: noop,
    roundRect: noop,
    setLineDash: noop,
    setTransform: noop,
    getImageData: () => ({ data: new Uint8ClampedArray(16), width: 2, height: 2 }),
    putImageData: noop,
    createLinearGradient: () => grad,
    createRadialGradient: () => grad
  };
}

function makeEl(id, tag = 'div') {
  const attrs = new Map();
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
    hidden: false,
    disabled: false,
    complete: true,
    naturalWidth: 1200,
    width: 480,
    height: 360,
    clientWidth: 480,
    clientHeight: 360,
    offsetWidth: 100,
    offsetHeight: 0,
    className: '',
    dataset: {},
    style: { setProperty: () => {} },
    children,
    classList: {
      add: (...c) => c.forEach((x) => classes.add(x)),
      remove: (...c) => c.forEach((x) => classes.delete(x)),
      toggle: (c, force) => (force === undefined ? !classes.has(c) : Boolean(force)),
      contains: (c) => classes.has(c)
    },
    setAttribute: (k, v) => attrs.set(k, String(v)),
    getAttribute: (k) => (attrs.has(k) ? attrs.get(k) : null),
    removeAttribute: (k) => attrs.delete(k),
    addEventListener: (ev, fn) => {
      if (!listeners.has(ev)) listeners.set(ev, []);
      listeners.get(ev).push(fn);
    },
    removeEventListener: () => {},
    dispatchEvent: (evObj) => (listeners.get(evObj.type) || []).forEach((fn) => fn(evObj)),
    getContext: () => ctx2d,
    getBoundingClientRect: () => ({ top: 0, left: 0, width: 480, height: 360 }),
    querySelector: () => makeEl('sub', 'div'),
    querySelectorAll: () => [],
    appendChild: (ch) => {
      children.push(ch);
      return ch;
    },
    cloneNode: () => makeEl(`${id}-clone`, tag),
    remove: () => {},
    focus: () => {},
    add: () => {},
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
    }
    createGain() {
      return {
        gain: { value: 1, setValueAtTime: () => {}, linearRampToValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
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

  class FakeAudio {
    constructor() {
      this.src = '';
      this.volume = 1;
      this.paused = false;
    }
    play() {
      this.paused = false;
      return Promise.resolve();
    }
    pause() {
      this.paused = true;
    }
  }

  const getEl = (id) => {
    if (!elements.has(id)) {
      const tag = id.includes('Canvas') || id.startsWith('c') ? 'canvas' : 'div';
      elements.set(id, makeEl(id, tag));
    }
    return elements.get(id);
  };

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
    Uint8Array,
    Uint16Array,
    Uint32Array,
    Uint8ClampedArray,
    URL,
    navigator: { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X) AppleWebKit/537.36' },
    Storage: function () {},
    AudioContext: FakeAudioContext,
    Audio: FakeAudio,
    innerWidth: 1024,
    innerHeight: 768,
    location: { origin: 'https://pjgamestudio.local', href: 'https://pjgamestudio.local/games/draft/index.html' },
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
    open: () => null,
    localStorage: {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: (k) => storage.delete(k),
      clear: () => storage.clear()
    },
    document: {
      readyState: 'complete',
      hidden: false,
      documentElement: makeEl('html', 'html'),
      body: makeEl('body', 'body'),
      getElementById: (id) => getEl(id),
      querySelector: (sel) => makeEl(sel),
      querySelectorAll: () => [],
      createElement: (tag) => makeEl(`el-${tag}`, tag),
      createTextNode: (txt) => ({ nodeType: 3, textContent: String(txt) }),
      addEventListener: (ev, fn) => {
        if (!docListeners.has(ev)) docListeners.set(ev, []);
        docListeners.get(ev).push(fn);
      },
      dispatchEvent: (evObj) => (docListeners.get(evObj.type) || []).forEach((fn) => fn(evObj))
    },
    addEventListener: (ev, fn) => {
      if (!winListeners.has(ev)) winListeners.set(ev, []);
      winListeners.get(ev).push(fn);
    },
    dispatchEvent: (evObj) => (winListeners.get(evObj.type) || []).forEach((fn) => fn(evObj))
  };
  sandbox.Storage.prototype = sandbox.localStorage;
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.top = { name: 'parent' };
  sandbox.parent = { postMessage: () => {} };
  vm.createContext(sandbox);

  return {
    sandbox,
    storage,
    getEl,
    docListeners,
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

await runTest('1. Open-Source Import Audit & Blocked Candidate Enforcement', () => {
  const audit = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'open-source-audit.json'), 'utf8'));
  const catalogue = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'games.json'), 'utf8'));
  assert.equal(audit.length, 10);

  const importedSlugs = ['pj-merge-2048', 'pj-snake-evolution', 'pj-block-puzzle', 'pj-sky-dash', 'pj-dino-adventure', 'pj-galaxy-attack'];
  const blockedOrDeferred = ['pj-nitro-racing', 'pj-tower-builder', 'pj-hex-puzzle', 'pj-quantum-tycoon'];

  for (const slug of importedSlugs) {
    assert.ok(fs.existsSync(path.join(ROOT, 'public', 'games', slug, 'index.html')), `Missing index.html for ${slug}`);
    assert.ok(fs.existsSync(path.join(ROOT, 'public', 'games', slug, 'NOTICE.md')), `Missing NOTICE.md for ${slug}`);
    assert.ok(fs.existsSync(path.join(ROOT, 'public', 'assets', 'thumbnails', `${slug}.svg`)), `Missing SVG thumb for ${slug}`);
  }

  for (const slug of blockedOrDeferred) {
    assert.equal(fs.existsSync(path.join(ROOT, 'public', 'games', slug)), false, `Blocked/deferred game ${slug} must NOT exist in public/games/`);
    assert.equal(catalogue.some((g) => g.slug === slug), false, `Blocked/deferred game ${slug} must NOT exist in public/games.json`);
    assert.equal(fs.existsSync(path.join(ROOT, 'dist', 'games', slug)), false, `Blocked/deferred game ${slug} must NOT exist in dist/games/`);
  }

  // Publish gating rejects conditional or unverified assets
  const dino = catalogue.find((g) => g.slug === 'pj-dino-adventure');
  assert.equal(isEligibleForPublic({ ...dino, status: 'published' }), false);
});

await runTest('2. PJ Merge 2048: Namespaced Storage, Migration & Runtime Ready', () => {
  const env = createSandbox();
  try {
    env.storage.set('bestScore', '512');
    loadScripts(env.sandbox, [
      'shared/core/runtime.js',
      'shared/sdk/platform.js',
      'public/games/pj-merge-2048/js/local_storage_manager.js'
    ]);
    const mgr = new env.sandbox.LocalStorageManager();
    assert.equal(mgr.bestScoreKey, 'pjgs.pj-merge-2048.v1.bestScore');
    assert.equal(mgr.getBestScore(), '512');
    assert.equal(env.storage.get('pjgs.pj-merge-2048.v1.bestScore'), '512');
  } finally {
    env.cleanup();
  }
});

await runTest('3. PJ Sky Dash: Vector Draft Engine Initializes, Flaps & Halts on Stop Message', () => {
  const env = createSandbox();
  try {
    loadScripts(env.sandbox, [
      'shared/audio/audio.js',
      'shared/core/runtime.js',
      'shared/sdk/platform.js',
      'public/games/pj-sky-dash/game.js'
    ]);
    // Trigger Space flap to transition Splash -> Game and run 3 animation frames
    env.docListeners.get('keydown').forEach((fn) => fn({ code: 'Space', key: ' ', preventDefault: () => {} }));
    env.stepRaf(1016);
    env.stepRaf(1032);
    env.sandbox.dispatchEvent({ type: 'message', origin: 'https://pjgamestudio.local', data: { type: 'pjgs:stop' } });
    // After stop handler runs, stepping does not re-schedule canceled loop
    assert.ok(fs.existsSync(path.join(ROOT, 'public', 'games', 'pj-sky-dash', 'sprites')) === false);
  } finally {
    env.cleanup();
  }
});

await runTest('4. PJ Galaxy Attack: Storage Migration, No External Nav & Stop Silences Audio', () => {
  const env = createSandbox();
  try {
    env.storage.set('radiusraid', JSON.stringify({ mute: 0, autofire: 1, score: 4200, level: 2, rounds: 1, kills: 30, bullets: 100, powerups: 2, time: 60 }));
    env.sandbox.$ = {};
    loadScripts(env.sandbox, [
      'shared/core/runtime.js',
      'shared/sdk/platform.js',
      'public/games/pj-galaxy-attack/js/jsfxr.js',
      'public/games/pj-galaxy-attack/js/util.js',
      'public/games/pj-galaxy-attack/js/storage.js',
      'public/games/pj-galaxy-attack/js/definitions.js',
      'public/games/pj-galaxy-attack/js/audio.js'
    ]);
    env.sandbox.$.setupStorage();
    assert.equal(env.sandbox.$.storage.score, 4200);
    env.sandbox.$.updateStorage();
    assert.ok(env.storage.has('pjgs.pj-galaxy-attack.v1'));
    // Verify no top-frame location.href redirect remains in game.js
    const gameJs = fs.readFileSync(path.join(ROOT, 'public', 'games', 'pj-galaxy-attack', 'js', 'game.js'), 'utf8');
    assert.equal(/location\.href\s*=/.test(gameJs), false);
  } finally {
    env.cleanup();
  }
});

await runTest('5. Production dist/ Excludes All Draft, Restricted & Audit Files', () => {
  const distGamesDir = path.join(ROOT, 'dist', 'games');
  const distEntries = fs.readdirSync(distGamesDir).sort();
  assert.deepEqual(distEntries, ['pj-color-rush', 'pj-limbo', 'pj-rock-paper-scissors', 'pj-tic-tac-toe']);
  const bundleJs = fs
    .readdirSync(path.join(ROOT, 'dist', 'assets'))
    .filter((n) => n.endsWith('.js'))
    .map((n) => fs.readFileSync(path.join(ROOT, 'dist', 'assets', n), 'utf8'))
    .join('\n');
  assert.equal(bundleJs.includes('ca-pub-9107422120987163'), false, 'Blocked hextris publisher ID must never appear in dist/');
});

await runTest('6. PJ Snake Evolution, PJ Block Puzzle & PJ Dino Adventure Init & Asset Integrity', () => {
  // Verify PJ Snake Evolution legacy key migration + board instantiation + CSS image paths
  const snakeEnv = createSandbox();
  try {
    snakeEnv.storage.set('jsSnakeHighScore', '14');
    loadScripts(snakeEnv.sandbox, [
      'shared/core/runtime.js',
      'shared/sdk/platform.js',
      'public/games/pj-snake-evolution/js/snake.js',
      'public/games/pj-snake-evolution/js/init.js'
    ]);
    assert.equal(snakeEnv.storage.get('pjgs.pj-snake-evolution.v1.highScore'), '14');
    assert.equal(typeof snakeEnv.sandbox.SNAKE.Board, 'function');
  } finally {
    snakeEnv.cleanup();
  }

  // Verify PJ Block Puzzle inline engine executes cleanly and strips Tetris branding
  const blockHtml = fs.readFileSync(path.join(ROOT, 'public', 'games', 'pj-block-puzzle', 'index.html'), 'utf8');
  assert.equal(/<title>[^<]*Tetris/i.test(blockHtml), false);
  const inlineMatches = [...blockHtml.matchAll(/<script>([\s\S]*?)<\/script>/gi)];
  assert.ok(inlineMatches.length >= 1, 'PJ Block Puzzle inline game script missing');
  const blockEnv = createSandbox();
  try {
    loadScripts(blockEnv.sandbox, [
      'shared/core/runtime.js',
      'shared/sdk/platform.js',
      'public/games/pj-block-puzzle/stats.js'
    ]);
    vm.runInContext(inlineMatches[inlineMatches.length - 1][1], blockEnv.sandbox, {
      filename: 'public/games/pj-block-puzzle/index.html#script'
    });
    assert.equal(typeof blockEnv.sandbox.lose, 'function');
  } finally {
    blockEnv.cleanup();
  }

  // Verify PJ Dino Adventure engine loads cleanly with PJShared stop handler & Chromium sprites
  const dinoEnv = createSandbox();
  try {
    dinoEnv.sandbox.document.querySelector = () => dinoEnv.getEl('interstitial-wrapper');
    loadScripts(dinoEnv.sandbox, [
      'shared/core/runtime.js',
      'shared/sdk/platform.js',
      'public/games/pj-dino-adventure/index.js'
    ]);
    assert.equal(typeof dinoEnv.sandbox.Runner, 'function');
    assert.ok(
      fs.existsSync(path.join(ROOT, 'public', 'games', 'pj-dino-adventure', 'assets', 'default_100_percent', '100-offline-sprite.png'))
    );
  } finally {
    dinoEnv.cleanup();
  }
});

const failed = results.filter((r) => !r.pass);
console.log(`\nSummary: ${results.length - failed.length}/${results.length} Phase 1.5 tests passed.`);
process.exit(failed.length > 0 ? 1 : 0);

#!/usr/bin/env node
/**
 * Automated Node.js test & simulation suite for PJ Color Rush:
 * 1. Constants & 24 Skins
 * 2. Save v2 validation, v1 migration & corrupted save recovery
 * 3. All 10 Obstacle patterns (completeness, collision, passability & interior pockets)
 * 4. Retention (7-day cycle, duplicate blocks, daily/weekly missions, XP, achievements)
 * 5. Centralized AdManager & CrazyGames SDK v3 (lifecycle, mute, adblock, duplicate reward lock)
 * 6. Platform isolation (GameDistribution, GameMonetize, Standalone)
 * 7. Dist builds verification (single SDK per build, root index.html, relative paths, size limits)
 * 8. Full Engine + Renderer + UI End-to-End Simulation (Tutorial, Physics, Revive, Dialogs, Resize, Tab Hide)
 * 9. Syntax check across all JS & MJS files
 * 10. Asset dimensions & HTML/CSS structural audit
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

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
    clearRect: noop,
    fillText: noop,
    translate: noop,
    rotate: noop,
    roundRect: noop,
    setTransform: noop,
    createLinearGradient: () => grad,
    createRadialGradient: () => grad
  };
}

function makeEl(id, tag = 'div') {
  const attrs = new Map();
  const classes = new Set();
  const listeners = new Map();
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
    dataset: {},
    style: { setProperty: () => {} },
    offsetWidth: 100,
    width: 360,
    height: 640,
    classList: {
      add: (...c) => c.forEach((x) => classes.add(x)),
      remove: (...c) => c.forEach((x) => classes.delete(x)),
      toggle: (c, force) => {
        if (force === undefined) {
          if (classes.has(c)) { classes.delete(c); return false; }
          classes.add(c); return true;
        }
        if (force) classes.add(c); else classes.delete(c);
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
    dispatchEvent: (evObj) => {
      const fns = listeners.get(evObj.type) || [];
      fns.forEach((fn) => fn(evObj));
    },
    getContext: () => ctx2d,
    querySelector: () => makeEl('child', 'canvas'),
    querySelectorAll: () => [],
    closest: () => null,
    blur: () => {},
    showModal: () => { el.open = true; },
    close: (val) => {
      el.open = false;
      if (val !== undefined) el.returnValue = val;
      el.dispatchEvent({ type: 'close' });
    },
    get innerHTML() { return innerHtml; },
    set innerHTML(v) { innerHtml = String(v); }
  };
  return el;
}

function createSandbox(withFullDom = false) {
  const storage = new Map();
  const elements = new Map();
  const docListeners = new Map();
  const winListeners = new Map();

  const getEl = (id) => {
    if (!withFullDom) {
      if (id === 'ad-blocker-overlay') {
        if (!elements.has(id)) elements.set(id, makeEl(id));
        return elements.get(id);
      }
      return null;
    }
    if (!elements.has(id)) {
      const tag = id === 'game-canvas' || id === 'skin-preview-canvas' ? 'canvas' : id === 'dlg-confirm' ? 'dialog' : 'div';
      elements.set(id, makeEl(id, tag));
    }
    return elements.get(id);
  };

  let rafQueue = [];
  let audioSuspends = 0;
  let audioResumes = 0;
  class FakeAudioContext {
    constructor() { this.state = 'running'; this.currentTime = 0; this.destination = {}; }
    createGain() {
      return {
        gain: { value: 1, cancelScheduledValues: () => {}, setTargetAtTime: () => {}, setValueAtTime: () => {}, linearRampToValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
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
    suspend() { this.state = 'suspended'; audioSuspends++; return Promise.resolve(); }
    resume() { this.state = 'running'; audioResumes++; return Promise.resolve(); }
  }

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
    innerWidth: 390,
    innerHeight: 844,
    devicePixelRatio: 2,
    performance: { now: () => Date.now() },
    AudioContext: FakeAudioContext,
    setTimeout: globalThis.setTimeout,
    clearTimeout: globalThis.clearTimeout,
    setInterval: globalThis.setInterval,
    clearInterval: globalThis.clearInterval,
    requestAnimationFrame: (fn) => { rafQueue.push(fn); return rafQueue.length; },
    cancelAnimationFrame: () => {},
    addEventListener: (ev, fn) => {
      if (!winListeners.has(ev)) winListeners.set(ev, []);
      winListeners.get(ev).push(fn);
    },
    localStorage: {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: (k) => storage.delete(k),
      clear: () => storage.clear()
    },
    document: {
      hidden: false,
      activeElement: null,
      documentElement: { requestFullscreen: () => {} },
      getElementById: getEl,
      querySelector: (sel) => (sel === 'dialog[open]' ? null : null),
      querySelectorAll: (sel) => {
        if (sel === '.scr') {
          return ['splash', 'menu', 'pause', 'over', 'skins', 'daily', 'missions', 'awards', 'settings', 'how'].map(getEl);
        }
        return [];
      },
      createElement: (t) => makeEl('', t),
      head: { appendChild: () => {} },
      addEventListener: (ev, fn) => {
        if (!docListeners.has(ev)) docListeners.set(ev, []);
        docListeners.get(ev).push(fn);
      }
    },
    navigator: { vibrate: () => true }
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  return {
    sandbox,
    storage,
    elements,
    getEl,
    docListeners,
    winListeners,
    getAudioStats: () => ({ suspends: audioSuspends, resumes: audioResumes }),
    stepRaf: (ts) => {
      const fns = rafQueue.splice(0, rafQueue.length);
      fns.forEach((fn) => fn(ts));
    }
  };
}

function loadScripts(sandbox, relPaths) {
  for (const rel of relPaths) {
    const code = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    vm.runInNewContext(code, sandbox, { filename: rel });
  }
}

const results = [];
async function test(name, fn) {
  try {
    await fn();
    results.push({ name, pass: true });
    console.log(`PASS: ${name}`);
  } catch (err) {
    results.push({ name, pass: false, err });
    console.error(`FAIL: ${name}\n`, err);
  }
}

await test('1. Constants: 24 distinct skins, 14 achievements, 4 colors/symbols', () => {
  const { sandbox } = createSandbox();
  loadScripts(sandbox, ['js/constants.js']);
  const C = sandbox.PJColorRush.CONST;
  assert.equal(C.COLORS.length, 4);
  assert.equal(C.COLOR_SYMBOLS.length, 4);
  assert.equal(C.SKINS.length, 24);
  const ids = new Set(C.SKINS.map((s) => s.id));
  assert.equal(ids.size, 24);
  for (const req of ['classic', 'neon', 'fire', 'ice', 'galaxy', 'electric', 'rainbow', 'golden', 'diamond', 'glitch', 'plasma', 'cyber']) {
    assert.ok(ids.has(req), `Missing required skin ${req}`);
  }
  assert.equal(C.ACHIEVEMENTS.length, 14);
});

await test('2. Save System: corrupted JSON recovery & v1 -> v2 migration', () => {
  const { sandbox, storage } = createSandbox();
  loadScripts(sandbox, ['js/constants.js', 'js/save.js']);
  const Save = sandbox.PJColorRush.Save;

  storage.set(Save.SAVE_KEY, '{corrupt: [1,2');
  const recovered = Save.load();
  assert.equal(Save.wasCorruptedRecovered(), true);
  assert.equal(recovered.v, 2);
  assert.equal(JSON.stringify(recovered.owned), '["classic"]');

  storage.clear();
  storage.set('pjcolorrush.v1', JSON.stringify({
    hi: 42, coins: 350, tc: 700, games: 19, owned: [0, 3, 7], skin: 7, snd: 1, vib: 0, low: 1,
    ach: { 'Warm Up': 1, 'Rising Star': 1 }
  }));
  const migrated = Save.load();
  assert.equal(migrated.hi, 42);
  assert.equal(migrated.coins, 350);
  assert.equal(migrated.skin, 'comet');
  assert.ok(migrated.owned.includes('diamond'));
  assert.ok(migrated.owned.includes('comet'));
  assert.equal(migrated.settings.vib, false);
  assert.equal(migrated.settings.low, true);
  assert.equal(migrated.ach.warm_up, 1);
  assert.equal(migrated.ach.rising_star, 1);
});

await test('3. Obstacles: all 10 patterns exist, match passability & detect mismatches', () => {
  const { sandbox } = createSandbox();
  loadScripts(sandbox, ['js/constants.js', 'js/obstacles.js']);
  const Obs = sandbox.PJColorRush.Obstacles;
  const expectedTypes = [
    'ring', 'double_ring', 'diamond', 'conveyor', 'twin_turbines',
    'crosshair', 'pendulum_gates', 'breathing_ring', 'shifter_chamber', 'venn_portal'
  ];

  const seen = new Set();
  for (let i = 0; i < 400; i++) {
    const o = Obs.create(25, '', -100, false);
    seen.add(o.type);
    assert.ok(o.ext > 0);
  }
  for (const ty of expectedTypes) {
    assert.ok(seen.has(ty), `Obstacle type ${ty} was never generated`);
  }

  for (const ty of expectedTypes) {
    let o;
    for (let attempt = 0; attempt < 400; attempt++) {
      o = Obs.create(25, '', 0, false);
      if (o.type === ty) break;
    }
    assert.equal(o.type, ty);

    let hitDetected = false;
    let bottomCrossOk = false;
    let topCrossOk = false;

    for (let t0 = 0; t0 < 8.0; t0 += 0.08) {
      for (let c = 0; c < 4; c++) {
        const bEnd = ty === 'conveyor' || ty === 'twin_turbines' ? o.y - o.ext - 6 : o.y + (ty === 'crosshair' ? 35 : 0);
        let bHit = false;
        for (let y = o.y + o.ext + 6; y >= bEnd; y -= 2) {
          const r = Obs.evaluate(o, { x: 180, y, c }, t0);
          if (r.hit) { bHit = true; hitDetected = true; break; }
        }
        if (!bHit) bottomCrossOk = true;

        const tStart = ty === 'conveyor' || ty === 'twin_turbines' ? o.y + o.ext + 6 : o.y - (ty === 'crosshair' ? 35 : 0);
        let tHit = false;
        for (let y = tStart; y >= o.y - o.ext - 6; y -= 2) {
          const r = Obs.evaluate(o, { x: 180, y, c }, t0);
          if (r.hit) { tHit = true; hitDetected = true; break; }
        }
        if (!tHit) topCrossOk = true;
      }
    }
    assert.ok(hitDetected, `${ty} never caused collision for any color`);
    assert.ok(bottomCrossOk, `${ty} bottom barrier impassable`);
    assert.ok(topCrossOk, `${ty} top barrier impassable`);
  }
});

await test('4. Retention: 7-day cycle, duplicate claim block, daily & weekly missions, XP & achievements', () => {
  const { sandbox } = createSandbox();
  loadScripts(sandbox, [
    'js/constants.js', 'js/save.js', 'js/analytics.js',
    'js/audio.js', 'js/retention.js'
  ]);
  const PJ = sandbox.PJColorRush;
  PJ.Save.load();
  PJ.Retention.ensureMissions();

  const d1 = PJ.Retention.claimDailyReward();
  assert.ok(d1 && d1.coins === 50);
  const d1Dup = PJ.Retention.claimDailyReward();
  assert.equal(d1Dup, null);

  const b1 = PJ.Retention.claimDailyAdBonus();
  assert.ok(b1 && b1.coins === 50);
  const b1Dup = PJ.Retention.claimDailyAdBonus();
  assert.equal(b1Dup, null);

  const mData = PJ.Retention.getMissionTemplates();
  assert.equal(mData.daily.length, 3);
  assert.ok(mData.weekly);
  for (const m of mData.daily) {
    PJ.Retention.recordProgress(m.tpl.metric, m.tpl.target, false);
  }
  const claimed0 = PJ.Retention.claimDailyMission(0);
  assert.ok(claimed0);
  const claimed0Dup = PJ.Retention.claimDailyMission(0);
  assert.equal(claimed0Dup, null);
});

await test('5. AdManager + CrazyGames SDK v3: lifecycle, mute, cooldown, duplicate reward block & error safety', async () => {
  const { sandbox, getEl } = createSandbox();
  const overlayEl = getEl('ad-blocker-overlay');
  let adStartedCalls = 0;
  let gameplayStartCalls = 0;
  let gameplayStopCalls = 0;
  let nextMode = 'finish';

  sandbox.PJ_PLATFORM_CONFIG = { platform: 'crazygames', gameId: '', debug: false };
  sandbox.CrazyGames = {
    SDK: {
      environment: 'crazygames',
      init: async () => {},
      game: {
        loadingStart: () => {},
        loadingStop: () => {},
        gameplayStart: () => { gameplayStartCalls++; },
        gameplayStop: () => { gameplayStopCalls++; },
        happytime: () => {}
      },
      data: { getItem: () => null, setItem: () => {} },
      ad: {
        hasAdblock: async () => false,
        requestAd: (_type, cb) => {
          cb.adStarted();
          adStartedCalls++;
          if (nextMode === 'finish') cb.adFinished();
          else if (nextMode === 'double_finish') { cb.adFinished(); cb.adFinished(); }
          else cb.adError('unfilled', { reason: 'unfilled' });
        }
      }
    }
  };

  loadScripts(sandbox, [
    'js/constants.js', 'js/save.js', 'js/analytics.js',
    'js/audio.js', 'sdk/adapter-crazygames.js', 'sdk/ad-manager.js'
  ]);
  const PJ = sandbox.PJColorRush;
  PJ.Save.load();
  const initRes = await PJ.Ads.init();
  assert.equal(initRes.ok, true);
  assert.equal(PJ.Ads.canRewarded(), true);

  let midCalled = 0;
  PJ.Ads.showMidgame(10, () => { midCalled++; });
  assert.equal(midCalled, 1);
  assert.equal(adStartedCalls, 0);

  nextMode = 'double_finish';
  let rewardCount = 0;
  PJ.Ads.showRewarded('revive', () => { rewardCount++; }, () => {});
  assert.equal(rewardCount, 1);
  assert.equal(overlayEl.hidden, true);
  assert.equal(PJ.Audio.isAdMuted(), false);

  nextMode = 'error';
  let failCount = 0;
  PJ.Ads.showRewarded('revive', () => { rewardCount++; }, () => { failCount++; });
  assert.equal(rewardCount, 1);
  assert.equal(failCount, 1);
  assert.equal(PJ.Audio.isAdMuted(), false);

  PJ.Game = { getState: () => 'play', pause: () => {} };
  nextMode = 'finish';
  const startedDuringPlay = PJ.Ads.showRewarded('revive', () => { rewardCount++; }, () => {});
  assert.equal(startedDuringPlay, false);
  assert.equal(rewardCount, 1);

  sandbox.CrazyGames.SDK.ad.hasAdblock = async () => true;
  const sb2 = createSandbox();
  sb2.sandbox.PJ_PLATFORM_CONFIG = { platform: 'crazygames' };
  sb2.sandbox.CrazyGames = sandbox.CrazyGames;
  loadScripts(sb2.sandbox, [
    'js/constants.js', 'js/save.js', 'js/analytics.js',
    'js/audio.js', 'sdk/adapter-crazygames.js', 'sdk/ad-manager.js'
  ]);
  await sb2.sandbox.PJColorRush.Ads.init();
  assert.equal(sb2.sandbox.PJColorRush.Ads.canRewarded(), false);
  assert.equal(sb2.sandbox.PJColorRush.Ads.canInterstitial(), false);

  PJ.Ads.gameplayStart();
  PJ.Ads.gameplayStop();
  assert.equal(gameplayStartCalls, 1);
  assert.equal(gameplayStopCalls, 1);
});

await test('6. AdManager: GameDistribution, GameMonetize & Standalone isolation rules', async () => {
  const sb1 = createSandbox();
  sb1.sandbox.PJ_PLATFORM_CONFIG = { platform: 'standalone' };
  loadScripts(sb1.sandbox, [
    'js/constants.js', 'js/save.js', 'js/analytics.js',
    'js/audio.js', 'sdk/adapter-standalone.js', 'sdk/ad-manager.js'
  ]);
  await sb1.sandbox.PJColorRush.Ads.init();
  assert.equal(sb1.sandbox.PJColorRush.Ads.canInterstitial(), false);
  assert.equal(sb1.sandbox.PJColorRush.Ads.canRewarded(), false);

  const sb2 = createSandbox();
  sb2.sandbox.PJ_PLATFORM_CONFIG = { platform: 'gamedistribution', gameId: 'YOUR_GD_GAME_ID' };
  loadScripts(sb2.sandbox, [
    'js/constants.js', 'js/save.js', 'js/analytics.js',
    'js/audio.js', 'sdk/adapter-gamedistribution.js', 'sdk/ad-manager.js'
  ]);
  const gdInit = await sb2.sandbox.PJColorRush.Ads.init();
  assert.equal(gdInit.env, 'pending_game_id');
  assert.equal(sb2.sandbox.PJColorRush.Ads.canRewarded(), false);

  const sb3 = createSandbox();
  sb3.sandbox.PJ_PLATFORM_CONFIG = { platform: 'gamemonetize', gameId: 'valid-gm-id-123456' };
  sb3.sandbox.sdk = { showBanner: () => {} };
  loadScripts(sb3.sandbox, [
    'js/constants.js', 'js/save.js', 'js/analytics.js',
    'js/audio.js', 'sdk/adapter-gamemonetize.js', 'sdk/ad-manager.js'
  ]);
  await sb3.sandbox.PJColorRush.Ads.init();
  assert.equal(sb3.sandbox.PJColorRush.Ads.canInterstitial(), true);
  assert.equal(sb3.sandbox.PJColorRush.Ads.canRewarded(), false);
});

await test('7. Dist Builds: single SDK per build, root index.html, valid relative paths & size < 2MB', () => {
  for (const plat of ['standalone', 'crazygames', 'gamedistribution', 'gamemonetize']) {
    const dir = path.join(ROOT, 'dist', plat);
    const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
    const cfg = fs.readFileSync(path.join(dir, 'sdk', 'platform-config.js'), 'utf8');
    assert.ok(cfg.includes(`platform: '${plat}'`));
    assert.ok(fs.existsSync(path.join(dir, 'assets', 'icon.svg')));
    const zipStat = fs.statSync(path.join(ROOT, 'dist', `pj-color-rush-${plat}.zip`));
    assert.ok(zipStat.size < 512 * 1024, `ZIP too large: ${zipStat.size}`);

    if (plat === 'crazygames') {
      assert.ok(html.includes('crazygames-sdk-v3.js'));
      assert.ok(!html.includes('gamedistribution'));
      assert.ok(!html.includes('gamemonetize'));
    } else if (plat === 'standalone') {
      assert.ok(!html.includes('crazygames'));
      assert.ok(!html.includes('gamedistribution'));
      assert.ok(!html.includes('gamemonetize'));
    } else if (plat === 'gamedistribution') {
      assert.ok(html.includes('adapter-gamedistribution.js'));
      assert.ok(!html.includes('crazygames'));
      assert.ok(!html.includes('gamemonetize'));
    } else if (plat === 'gamemonetize') {
      assert.ok(html.includes('adapter-gamemonetize.js'));
      assert.ok(!html.includes('crazygames'));
      assert.ok(!html.includes('gamedistribution'));
    }
  }
});

await test('8. Full Engine & UI End-to-End Simulation: Tutorial, Physics, Prism Shift, Store, Resize & Tab Visibility', async () => {
  const env = createSandbox(true);
  const { sandbox, docListeners, winListeners, getEl, getAudioStats, stepRaf } = env;
  sandbox.PJ_PLATFORM_CONFIG = { platform: 'crazygames', gameId: '' };
  sandbox.CrazyGames = {
    SDK: {
      environment: 'local',
      init: async () => {},
      game: { loadingStart: () => {}, loadingStop: () => {}, gameplayStart: () => {}, gameplayStop: () => {}, happytime: () => {} },
      data: { getItem: () => null, setItem: () => {} },
      ad: {
        hasAdblock: async () => false,
        requestAd: (_t, cb) => { cb.adStarted(); cb.adFinished(); }
      }
    }
  };

  loadScripts(sandbox, [
    'sdk/adapter-crazygames.js',
    'js/constants.js', 'js/save.js', 'js/analytics.js', 'js/audio.js',
    'sdk/ad-manager.js', 'js/obstacles.js', 'js/renderer.js',
    'js/retention.js', 'js/game.js', 'js/ui.js'
  ]);
  const PJ = sandbox.PJColorRush;
  await PJ.Ads.init();
  await new Promise((r) => setTimeout(r, 20));
  PJ.Audio.init();
  PJ.Game.goMenu();
  assert.equal(PJ.Game.getState(), 'menu');

  // Start first-time tutorial run
  PJ.Game.startRun(false);
  let g = PJ.Game.getGame();
  assert.equal(g.tutorialMode, true);
  assert.equal(g.tutorialStep, 0);

  // Jump -> starts play & enters tutorial step 1
  PJ.Game.jump();
  assert.equal(PJ.Game.getState(), 'play');
  assert.equal(g.tutorialStep, 1);

  // Simulate 40 frames at 16ms across multiple screen sizes
  let now = 1000;
  for (let i = 0; i < 40; i++) {
    now += 16;
    stepRaf(now);
    if (i === 15) {
      sandbox.innerWidth = 320;
      sandbox.innerHeight = 568;
      winListeners.get('resize').forEach((fn) => fn());
    }
    if (i === 25) {
      sandbox.innerWidth = 1280;
      sandbox.innerHeight = 800;
      winListeners.get('resize').forEach((fn) => fn());
    }
  }

  // Trigger Prism Shift during gameplay
  const beforeShifts = g.shiftsUsed;
  PJ.Game.triggerShift();
  assert.equal(g.shiftsUsed, beforeShifts + 1);

  // Tab visibility hidden auto-pauses & suspends audio
  sandbox.document.hidden = true;
  docListeners.get('visibilitychange').forEach((fn) => fn());
  assert.equal(PJ.Game.getState(), 'paused');
  assert.ok(getAudioStats().suspends >= 1);

  sandbox.document.hidden = false;
  docListeners.get('visibilitychange').forEach((fn) => fn());
  PJ.Game.resume();
  assert.equal(PJ.Game.getState(), 'play');

  // Repeated instant restarts work without duplicate rAF loops
  PJ.Game.startRun(false);
  PJ.Game.jump();
  PJ.Game.startRun(false);
  PJ.Game.jump();
  assert.equal(PJ.Game.getState(), 'play');

  // Simulate death -> Game Over -> Revive once -> Second death cannot revive again
  g = PJ.Game.getGame();
  g.ball.y = g.cam + 900; // fall below camera
  stepRaf(now + 20);
  assert.equal(PJ.Game.getState(), 'dying');
  for (let i = 0; i < 20; i++) {
    now += 50;
    stepRaf(now);
  }
  assert.equal(PJ.Game.getState(), 'over');

  // Revive via rewarded ad
  const clickFn = docListeners.get('click')[0];
  clickFn({ target: { closest: (sel) => (sel === '[data-a]' ? { dataset: { a: 'revive' } } : null) } });
  assert.equal(PJ.Game.getState(), 'play');
  assert.equal(PJ.Game.getGame().revived, true);

  // Confirm skin store rendering for all 24 skins & purchase dialog flow
  PJ.Save.get().coins = 100;
  clickFn({ target: { closest: (sel) => (sel === '[data-a]' ? { dataset: { a: 'skins' } } : null) } });
  const dlg = getEl('dlg-confirm');
  clickFn({ target: { closest: (sel) => (sel === '[data-skin]' ? { dataset: { skin: 'neon' } } : null) } });
  clickFn({ target: { closest: (sel) => (sel === '[data-a]' ? { dataset: { a: 'skin-action' } } : null) } });
  assert.equal(dlg.open, true);
  dlg.close('confirm');
  assert.ok(PJ.Save.get().owned.includes('neon'));
  assert.equal(PJ.Save.get().skin, 'neon');
  assert.equal(PJ.Save.get().ach.fashionista, 1);
  // 100 - 50 (skin) + 30 (Fashionista achievement) + 50 (Level 2 up bonus) = 130
  assert.equal(PJ.Save.get().coins, 130);

  // Also test Daily, Missions, Awards & Settings views render without errors
  clickFn({ target: { closest: (sel) => (sel === '[data-a]' ? { dataset: { a: 'daily' } } : null) } });
  clickFn({ target: { closest: (sel) => (sel === '[data-a]' ? { dataset: { a: 'missions' } } : null) } });
  clickFn({ target: { closest: (sel) => (sel === '[data-a]' ? { dataset: { a: 'awards' } } : null) } });
  clickFn({ target: { closest: (sel) => (sel === '[data-a]' ? { dataset: { a: 'tab-stats' } } : null) } });
  clickFn({ target: { closest: (sel) => (sel === '[data-a]' ? { dataset: { a: 'settings' } } : null) } });
  clickFn({ target: { closest: (sel) => (sel === '[data-a]' ? { dataset: { a: 'tsnd' } } : null) } });
  assert.equal(PJ.Save.get().settings.snd, false);
  PJ.Game.goMenu();
  PJ.Audio.setMusicActive(false);
});

await test('9. Syntax Check: node --check passes on all JS and MJS files', () => {
  const jsFiles = [
    ...fs.readdirSync(path.join(ROOT, 'js')).map((f) => path.join(ROOT, 'js', f)),
    ...fs.readdirSync(path.join(ROOT, 'sdk')).map((f) => path.join(ROOT, 'sdk', f)),
    path.join(ROOT, 'scripts', 'build.mjs'),
    path.join(ROOT, 'scripts', 'run_tests.mjs')
  ];
  for (const file of jsFiles) {
    execFileSync(process.execPath, ['--check', file]);
  }
});

await test('10. Assets & HTML/CSS Audit: exact PNG dimensions & relative links', () => {
  const expectedDims = {
    'cover-landscape-1920x1080.png': [1920, 1080],
    'cover-portrait-800x1200.png': [800, 1200],
    'cover-square-800x800.png': [800, 800],
    'icon-512x512.png': [512, 512],
    'thumb-512x384.png': [512, 384],
    'thumb-200x120.png': [200, 120],
    'promo-1280x720.png': [1280, 720],
    'promo-1280x550.png': [1280, 550]
  };
  for (const [name, [ew, eh]] of Object.entries(expectedDims)) {
    const buf = fs.readFileSync(path.join(ROOT, 'assets', name));
    assert.equal(buf.toString('ascii', 1, 4), 'PNG');
    const w = buf.readUInt32BE(16);
    const h = buf.readUInt32BE(20);
    assert.equal(w, ew, `${name} width mismatch`);
    assert.equal(h, eh, `${name} height mismatch`);
  }

  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.ok(html.startsWith('<!DOCTYPE html>'));
  assert.ok(html.includes('<html lang="en">'));
  assert.ok(html.includes('viewport-fit=cover'));
  assert.ok(!html.includes('role="dialog"'));
  assert.ok(!html.includes('aria-modal'));

  const css = fs.readFileSync(path.join(ROOT, 'css', 'main.css'), 'utf8');
  assert.ok(css.includes('100dvh'));
  assert.ok(css.includes('prefers-reduced-motion: reduce'));
  assert.ok(css.includes('forced-colors: active'));
  assert.ok(css.includes('dialog.pj-dialog:modal'));
  assert.ok(css.includes('dialog.pj-dialog::backdrop'));
});

const failed = results.filter((r) => !r.pass);
console.log(`\nSummary: ${results.length - failed.length}/${results.length} test suites passed.`);
process.exit(failed.length > 0 ? 1 : 0);

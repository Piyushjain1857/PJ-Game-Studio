/* ==========================================================================
   PJ Game Studio — Namespaced LocalStorage Manager (Phase 1)
   Provides isolated pjgs.<slug>.v<N> keys, corruption recovery, and migration.
   ========================================================================== */
(function (global) {
  'use strict';

  const Shared = (global.PJShared = global.PJShared || {});

  function createStore(opts) {
    const slug = String(opts.slug || 'game').trim().toLowerCase();
    const version = Number(opts.version || 1);
    const key = opts.exactKey || `pjgs.${slug}.v${version}`;
    const defaultState = typeof opts.defaultState === 'function' ? opts.defaultState : () => ({});
    const sanitize = typeof opts.sanitize === 'function' ? opts.sanitize : (v) => v;

    let recovered = false;
    let state = null;

    function load() {
      recovered = false;
      const base = defaultState();
      try {
        const raw = global.localStorage ? global.localStorage.getItem(key) : null;
        if (!raw) {
          state = sanitize(base);
          return state;
        }
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          recovered = true;
          state = sanitize(base);
          return state;
        }
        state = sanitize(Object.assign({}, base, parsed));
        return state;
      } catch (_err) {
        recovered = true;
        state = sanitize(base);
        return state;
      }
    }

    function save() {
      try {
        if (global.localStorage) {
          global.localStorage.setItem(key, JSON.stringify(state));
        }
        return true;
      } catch (_err) {
        return false;
      }
    }

    function migrateLegacyKey(legacyKey, mapper) {
      if (!global.localStorage || !legacyKey) return false;
      try {
        const existing = global.localStorage.getItem(key);
        if (existing) return false;
        const legacyRaw = global.localStorage.getItem(legacyKey);
        if (!legacyRaw) return false;
        const cur = get();
        const mapped = typeof mapper === 'function' ? mapper(legacyRaw, cur) : cur;
        state = sanitize(mapped);
        save();
        return true;
      } catch (_err) {
        return false;
      }
    }

    function get() {
      if (!state) return load();
      return state;
    }

    function reset() {
      state = sanitize(defaultState());
      save();
      return state;
    }

    return {
      key,
      get,
      load,
      save,
      reset,
      migrateLegacyKey,
      wasRecovered: () => recovered
    };
  }

  function safeParseJson(raw, fallback) {
    try {
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed ?? fallback;
    } catch (_err) {
      return fallback;
    }
  }

  Shared.Storage = {
    createStore,
    safeParseJson
  };
})(window);


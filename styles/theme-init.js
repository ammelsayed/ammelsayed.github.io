/*
    Early theme bootstrap.

    This is a classic (non-module) script loaded in <head>, so it runs before
    the first paint and the page never flashes the wrong theme. It separates
    two ideas:

      - preference ('light' | 'dark' | 'system'): what the reader chose,
        persisted in localStorage. New visitors default to 'system'.
      - resolved mode ('light' | 'dark'): what data-theme actually carries,
        derived from the preference and the OS color-scheme.

    Everything downstream (CSS tokens, Waline, the post observer) reads the
    resolved data-theme attribute, so this file is the only place that maps
    preference -> mode.
*/
(function () {
  var STORAGE_KEY = 'theme';
  var VALID = ['light', 'dark', 'system'];

  // Holds the latest choice when persistence is unavailable (private mode,
  // blocked storage), so a pinned light/dark still wins over the OS scheme.
  var memoryPref = null;
  var schemeChangeHandlers = [];

  function systemPrefersDark() {
    if (!window.matchMedia) return false;
    try {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch (e) {
      return false;
    }
  }

  function resolveTheme(pref) {
    if (pref === 'light' || pref === 'dark') return pref;
    return systemPrefersDark() ? 'dark' : 'light';
  }

  function readStored() {
    try {
      return window.localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      return null;
    }
  }

  function getPreference() {
    if (memoryPref) return memoryPref;
    var stored = readStored();
    return VALID.indexOf(stored) !== -1 ? stored : 'system';
  }

  // Remember the choice in memory first, then try to persist it. A storage
  // failure must not silently revert the choice back to 'system'.
  function persist(pref) {
    memoryPref = pref;
    try {
      window.localStorage.setItem(STORAGE_KEY, pref);
    } catch (e) {
      /* storage unavailable: memoryPref still holds the choice */
    }
  }

  function apply(pref) {
    var resolved = resolveTheme(pref);
    document.documentElement.setAttribute('data-theme', resolved);
    return resolved;
  }

  function applyCurrent() {
    apply(getPreference());
  }

  // Follow the OS only while the preference is system. Registered here so
  // every page, including the standalone login page, stays in sync without
  // its own header module.
  if (window.matchMedia) {
    try {
      var mq = window.matchMedia('(prefers-color-scheme: dark)');
      var onSchemeChange = function () {
        if (getPreference() === 'system') applyCurrent();
        schemeChangeHandlers.forEach(function (fn) { fn(); });
      };
      if (mq.addEventListener) mq.addEventListener('change', onSchemeChange);
      else if (mq.addListener) mq.addListener(onSchemeChange);
    } catch (e) {
      /* matchMedia present but unusable: skip OS follow */
    }
  }

  // Another tab changed the shared preference: drop any in-memory override
  // and adopt the stored choice. A null key means localStorage was cleared.
  // Listeners (the header toggle) refresh their own icons through
  // onPreferenceSync.
  window.addEventListener('storage', function (e) {
    if (e.key !== null && e.key !== STORAGE_KEY) return;
    memoryPref = null;
    applyCurrent();
    schemeChangeHandlers.forEach(function (fn) { fn(); });
  });

  window.__theme = {
    STORAGE_KEY: STORAGE_KEY,
    getPreference: getPreference,
    resolveTheme: resolveTheme,
    apply: apply,
    persist: persist,
    applyCurrent: applyCurrent,
    systemPrefersDark: systemPrefersDark,
    onPreferenceSync: function (fn) { schemeChangeHandlers.push(fn); }
  };

  applyCurrent();
})();

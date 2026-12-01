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

  function systemPrefersDark() {
    return !!(window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);
  }

  function resolveTheme(pref) {
    if (pref === 'light' || pref === 'dark') return pref;
    return systemPrefersDark() ? 'dark' : 'light';
  }

  function getPreference() {
    var stored = null;
    try {
      stored = window.localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      stored = null;
    }
    return VALID.indexOf(stored) !== -1 ? stored : 'system';
  }

  function apply(pref) {
    var resolved = resolveTheme(pref);
    document.documentElement.setAttribute('data-theme', resolved);
    return resolved;
  }

  window.__theme = {
    STORAGE_KEY: STORAGE_KEY,
    getPreference: getPreference,
    resolveTheme: resolveTheme,
    apply: apply,
    systemPrefersDark: systemPrefersDark
  };

  apply(getPreference());
})();

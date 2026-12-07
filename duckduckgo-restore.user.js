// ==UserScript==
// @name         DuckDuckGo • Restore My Settings
// @namespace    urn:personal:ddg-restore
// @version      1.0.0
// @description  Restore missing DuckDuckGo preferences after cookies are cleared.
// @match        https://duckduckgo.com/*
// @run-at       document-start
// @inject-into  content
// @noframes
// @grant        none
// ==/UserScript==

(() => {
  'use strict';
  if (window.top !== window.self || location.origin !== 'https://duckduckgo.com') return;

  // Optional: paste your personal DuckDuckGo "Bookmarklets and settings data"
  // settings URL between the quotes. Only short k-prefixed preference codes
  // are imported. Explicit exported values take precedence over this list.
  const settingsURL = '';
  // Set true to enforce these preferences even after a manual change.
  const overwriteExisting = false;

  // Edit or remove individual rows. Use DuckDuckGo URL parameter names.
  const preferences = new Map(Object.entries({
    kl: 'wt-wt', // All regions
    kp: '-1',    // Moderate Safe Search
    kz: '1',     // Instant Answers
    kc: '1',     // Infinite scroll for images, videos and shopping
    kav: '1',    // Infinite scroll for web results
    kac: '1',    // Autocomplete
    kn: '-1',    // Same tab
    k1: '-1',    // Ads off
    kaj: 'm',    // Metric
    kv: '-1',    // No page numbers or separator lines
    kae: '-1',   // Default theme, use native colours and Duck Sans
    ks: 'm',     // Medium
    kw: 'n',     // Normal width
    km: 'l',     // Left alignment

    // Best-effort codes outside the main public parameter table.
    kbj: '1',    // Hide AI-generated images
    kk: '-1',    // Keyboard shortcuts off
    // Installation and newsletter promotions, tips and feedback prompts off.
    kak: '-1',
    kax: '-1',
    kaq: '-1',
    kap: '-1',
    kao: '-1',
    kau: '-1',
  }));

  // Browser language, unset map renderer and ask-for-directions defaults
  // are inherited. Use the optional export for additional preferences.
  if (settingsURL) {
    try {
      const url = new URL(settingsURL);
      if (url.origin === location.origin && !url.searchParams.has('q')) {
        for (const [key, value] of url.searchParams) {
          if (/^k[a-z0-9]{1,3}$/.test(key) && /^[a-zA-Z0-9_. -]{1,48}$/.test(value)) {
            preferences.set(key, value);
          }
        }
      }
    } catch {
      // A malformed export leaves the built-in profile available.
    }
  }

  try {
    const cookies = new Map();
    for (const pair of document.cookie.split(/;\s*/)) {
      const separator = pair.indexOf('=');
      if (separator > 0) cookies.set(pair.slice(0, separator), pair.slice(separator + 1));
    }
    for (const [key, value] of preferences) {
      const name = key.slice(1);
      const encoded = encodeURIComponent(value);
      if (cookies.has(name) && (!overwriteExisting || cookies.get(name) === encoded)) continue;
      document.cookie = name + '=' + encoded + '; Path=/; Secure; SameSite=Lax';
    }
  } catch {
    // Storage may be denied. End this pass without retries or navigation.
  }
})();

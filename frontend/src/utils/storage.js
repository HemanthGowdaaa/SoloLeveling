/**
 * storage.js
 * ─────────────────────────────────────────────────────────
 * Thin wrapper around localStorage.
 *
 * All storage keys live here so they never drift out of sync
 * between context files. When a real backend arrives, swap
 * these helpers for API calls and the contexts stay unchanged.
 * ─────────────────────────────────────────────────────────
 */

export const STORAGE_KEYS = {
  AUTH:    'sls_auth',
  PROFILE: 'sls_profile',
  QUESTS:  'sls_quests',
};

/**
 * Read a JSON value from localStorage.
 * Returns `fallback` (default null) on any failure.
 */
export function storageGet(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Write a JSON value to localStorage.
 * Silently ignores quota / security errors.
 */
export function storageSet(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // quota exceeded or private-browsing restriction — degrade gracefully
  }
}

/**
 * Remove a single key.
 */
export function storageClear(key) {
  try {
    localStorage.removeItem(key);
  } catch {}
}

/**
 * Wipe ALL app keys (used by "Reset All Data").
 */
export function storageWipeAll() {
  Object.values(STORAGE_KEYS).forEach(storageClear);
}

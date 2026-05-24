/**
 * storage.js — LocalStorage wrapper for session history.
 * Automatically discards history from previous calendar days.
 */

const Storage = (() => {
  const KEY_SESSIONS = 'pomo_sessions';
  const KEY_DATE     = 'pomo_date';

  function todayStr() {
    return new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD
  }

  function load() {
    const savedDate = localStorage.getItem(KEY_DATE);
    const today     = todayStr();

    if (savedDate !== today) {
      // New calendar day — wipe history
      localStorage.setItem(KEY_DATE, today);
      localStorage.setItem(KEY_SESSIONS, JSON.stringify([]));
      return [];
    }

    try {
      return JSON.parse(localStorage.getItem(KEY_SESSIONS)) || [];
    } catch {
      return [];
    }
  }

  function save(sessions) {
    localStorage.setItem(KEY_DATE, todayStr());
    localStorage.setItem(KEY_SESSIONS, JSON.stringify(sessions));
  }

  function clear() {
    localStorage.setItem(KEY_DATE, todayStr());
    localStorage.setItem(KEY_SESSIONS, JSON.stringify([]));
  }

  return { load, save, clear };
})();

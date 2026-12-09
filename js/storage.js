export const StorageSystem = (() => {
  const STORAGE_KEY = 'dead_grid_arena_v1_records';
  const DEFAULT_RECORDS = {
    NORMAL: { bestWave: 0, bestScore: 0, bestCombo: 1.0 },
    HARD: { bestWave: 0, bestScore: 0, bestCombo: 1.0 },
    global: { totalKills: 0, gamesPlayed: 0 }
  };

  function _safeParse(json) {
    try {
      return JSON.parse(json);
    } catch {
      return null;
    }
  }

  function _load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_RECORDS };
      const parsed = _safeParse(raw);
      if (!parsed) return { ...DEFAULT_RECORDS };
      return {
        NORMAL: { ...DEFAULT_RECORDS.NORMAL, ...(parsed.NORMAL || {}) },
        HARD: { ...DEFAULT_RECORDS.HARD, ...(parsed.HARD || {}) },
        global: { ...DEFAULT_RECORDS.global, ...(parsed.global || {}) }
      };
    } catch {
      return { ...DEFAULT_RECORDS };
    }
  }

  function _save(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  }

  function getRecords(difficulty) {
    const data = _load();
    const diff = difficulty === 'HARD' ? 'HARD' : 'NORMAL';
    return { ...data[diff] };
  }

  function getGlobalStats() {
    const data = _load();
    return { ...data.global };
  }

  function recordGameResult({ difficulty, wave, score, maxCombo, kills }) {
    const data = _load();
    const diff = difficulty === 'HARD' ? 'HARD' : 'NORMAL';
    const current = data[diff];

    const isNewBestWave = wave > current.bestWave;
    const isNewBestScore = score > current.bestScore;
    const isNewBestCombo = maxCombo > current.bestCombo;

    if (isNewBestWave) current.bestWave = wave;
    if (isNewBestScore) current.bestScore = score;
    if (isNewBestCombo) current.bestCombo = maxCombo;

    data.global.totalKills += kills;
    data.global.gamesPlayed += 1;

    _save(data);

    return {
      isNewBestWave,
      isNewBestScore,
      isNewBestCombo,
      records: { ...current },
      global: { ...data.global }
    };
  }

  function resetRecords() {
    try {
      localStorage.removeItem(STORAGE_KEY);
      return true;
    } catch {
      return false;
    }
  }

  return {
    getRecords,
    getGlobalStats,
    recordGameResult,
    resetRecords
  };
})();
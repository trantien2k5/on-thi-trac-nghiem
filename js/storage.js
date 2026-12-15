/* ==========================================================================
   Persistent Storage Engine: Dual IndexedDB + localStorage / Memory Fallback
   ========================================================================== */
(function (App) {
  'use strict';

  const ACTIVE_SUBJECT_KEY = 'quiz_active_subject_v1';
  const RECENT_SUBJECTS_KEY = 'quiz_recent_subjects_v1';
  const IDB_NAME = 'on_thi_trac_nghiem_idb_v1';
  const IDB_STORE = 'kv';
  const FREEABLE_KEYS = ['quiz_yt_music_history_v1'];

  const memoryStorage = {};
  const idbMirror = {};
  const idbPreferKeys = {};
  const writtenThisSession = {};

  const idb = {
    supported: typeof window !== 'undefined' && Boolean(window.indexedDB),
    broken: false,
    dbPromise: null,
    open() {
      if (!this.supported || this.broken) return Promise.resolve(null);
      if (this.dbPromise) return this.dbPromise;
      this.dbPromise = new Promise((resolve) => {
        try {
          const req = window.indexedDB.open(IDB_NAME, 1);
          req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(IDB_STORE)) {
              db.createObjectStore(IDB_STORE, { keyPath: 'key' });
            }
          };
          req.onsuccess = () => {
            const db = req.result;
            db.onversionchange = () => {
              try { db.close(); } catch (e) {}
              this.dbPromise = null;
            };
            resolve(db);
          };
          req.onerror = () => {
            this.broken = true;
            resolve(null);
          };
          req.onblocked = () => resolve(null);
        } catch (e) {
          this.broken = true;
          resolve(null);
        }
      });
      return this.dbPromise;
    },
    async put(key, val, lsOk) {
      const db = await this.open();
      if (!db) return false;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(IDB_STORE, 'readwrite');
          tx.objectStore(IDB_STORE).put({ key, val, lsOk: Boolean(lsOk), ts: Date.now() });
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => {
            this.broken = true;
            resolve(false);
          };
        } catch (e) {
          this.broken = true;
          resolve(false);
        }
      });
    },
    async del(key) {
      const db = await this.open();
      if (!db) return false;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(IDB_STORE, 'readwrite');
          tx.objectStore(IDB_STORE).delete(key);
          tx.oncomplete = () => resolve(true);
          tx.onerror = () => resolve(false);
        } catch (e) {
          resolve(false);
        }
      });
    },
    async getAll() {
      const db = await this.open();
      if (!db) return [];
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(IDB_STORE, 'readonly');
          const req = tx.objectStore(IDB_STORE).getAll();
          req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
          req.onerror = () => resolve([]);
        } catch (e) {
          resolve([]);
        }
      });
    },
  };

  function getUpdatedAtFromRaw(raw) {
    if (!raw || typeof raw !== 'string' || raw[0] !== '{') return 0;
    try {
      const parsed = JSON.parse(raw);
      return Number(parsed && parsed.updatedAt) || 0;
    } catch (e) {
      return 0;
    }
  }

  let lastWarnedMode = 'local';
  function warnStorage(where) {
    if (where === lastWarnedMode) return;
    lastWarnedMode = where;
    if (where === 'local' || !App.utils || typeof App.utils.showToast !== 'function') return;
    if (where === 'idb') {
      App.utils.showToast('💾 localStorage đầy: đã tự chuyển sang bộ nhớ lớn IndexedDB (vẫn giữ lâu dài).', 3200);
      return;
    }
    const reason = storage.lastError === 'full' ? 'đã đầy' : 'đang bị chặn';
    const msg =
      where === 'session'
        ? `⚠️ Bộ nhớ lâu dài ${reason}: đang lưu tạm, đóng tab sẽ mất. Hãy bấm Xuất file sao lưu!`
        : `⚠️ Trình duyệt ${reason} lưu trữ: dữ liệu chỉ giữ tới khi tải lại trang. Hãy bật cookie/lưu trữ cho trang này rồi thử lại.`;
    App.utils.showToast(msg, 4500);
  }

  const storage = {
    mode: 'local', // 'local' | 'idb' | 'session' | 'memory'
    lastError: '',
    hydrated: false,
    area(name) {
      try {
        return window[name] || null;
      } catch (e) {
        return null;
      }
    },
    get(key) {
      if (idbPreferKeys[key] && Object.prototype.hasOwnProperty.call(idbMirror, key)) {
        return idbMirror[key];
      }
      for (const name of ['localStorage', 'sessionStorage']) {
        try {
          const a = this.area(name);
          const v = a ? a.getItem(key) : null;
          if (v !== null && v !== undefined) return v;
        } catch (e) {}
      }
      if (Object.prototype.hasOwnProperty.call(idbMirror, key)) return idbMirror[key];
      return Object.prototype.hasOwnProperty.call(memoryStorage, key) ? memoryStorage[key] : null;
    },
    remove(key) {
      ['localStorage', 'sessionStorage'].forEach((name) => {
        try {
          const a = this.area(name);
          if (a) a.removeItem(key);
        } catch (e) {}
      });
      delete memoryStorage[key];
      delete idbMirror[key];
      delete idbPreferKeys[key];
      writtenThisSession[key] = true;
      idb.del(key);
    },
    isQuotaError(e) {
      return Boolean(
        e && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e.code === 22 || e.code === 1014)
      );
    },
    freeSpace(exceptKey) {
      const a = this.area('localStorage');
      if (!a) return;
      FREEABLE_KEYS.forEach((k) => {
        if (k === exceptKey) return;
        try { a.removeItem(k); } catch (e) {}
      });
      (App.SUBJECTS || []).forEach((sub) => {
        if (sub.storageKey === exceptKey) return;
        try {
          const raw = a.getItem(sub.storageKey);
          if (!raw) return;
          const obj = JSON.parse(raw);
          if (obj && Array.isArray(obj.examHistory) && obj.examHistory.length > 5) {
            obj.examHistory = obj.examHistory.slice(0, 5);
            a.setItem(sub.storageKey, JSON.stringify(obj));
          }
        } catch (e) {}
      });
    },
    set(key, value) {
      const tryArea = (name) => {
        const a = this.area(name);
        if (!a) return false;
        try {
          a.setItem(key, value);
          return true;
        } catch (e) {
          this.lastError = this.isQuotaError(e) ? 'full' : 'blocked';
          return false;
        }
      };

      let lsOk = tryArea('localStorage');
      if (!lsOk && this.lastError === 'full') {
        this.freeSpace(key);
        lsOk = tryArea('localStorage');
      }

      idbMirror[key] = value;
      writtenThisSession[key] = true;

      let where = '';
      if (lsOk) {
        where = 'local';
        this.lastError = '';
        delete idbPreferKeys[key];
        try {
          const s = this.area('sessionStorage');
          if (s) s.removeItem(key);
        } catch (e) {}
        delete memoryStorage[key];
      } else {
        idbPreferKeys[key] = true;
        memoryStorage[key] = value;
        const sessOk = tryArea('sessionStorage');
        where = idb.supported && !idb.broken ? 'idb' : sessOk ? 'session' : 'memory';
      }

      idb.put(key, value, lsOk).then((ok) => {
        if (!lsOk && !ok && this.mode === 'idb') {
          this.mode = tryArea('sessionStorage') ? 'session' : 'memory';
          warnStorage(this.mode);
        }
      });

      this.mode = where;
      return where;
    },
    async hydrateFromIDB() {
      const rows = await idb.getAll();
      this.hydrated = true;
      let restoredCount = 0;
      const ls = this.area('localStorage');

      rows.forEach((row) => {
        if (!row || typeof row.key !== 'string' || typeof row.val !== 'string') return;
        if (writtenThisSession[row.key]) return;
        let lsVal = null;
        try {
          lsVal = ls ? ls.getItem(row.key) : null;
        } catch (e) {}

        const idbTs = getUpdatedAtFromRaw(row.val);
        const lsTs = getUpdatedAtFromRaw(lsVal);
        const shouldPreferIdb =
          lsVal === null ||
          row.lsOk === false ||
          (idbTs > 0 && lsTs > 0 && idbTs > lsTs);

        if (shouldPreferIdb) {
          idbMirror[row.key] = row.val;
          idbPreferKeys[row.key] = true;
          memoryStorage[row.key] = row.val;
          restoredCount += 1;
          if (ls && lsVal === null) {
            try { ls.setItem(row.key, row.val); } catch (e) {}
          }
        } else if (!Object.prototype.hasOwnProperty.call(idbMirror, row.key)) {
          idbMirror[row.key] = lsVal;
        }
      });

      if (restoredCount > 0 && this.mode === 'local' && (!ls || this.lastError)) {
        this.mode = 'idb';
      }
      return { supported: idb.supported && !idb.broken, restoredCount };
    },
    async clearAllStores() {
      (App.SUBJECTS || []).forEach((s) => this.remove(s.storageKey));
      this.remove(ACTIVE_SUBJECT_KEY);
      this.remove(RECENT_SUBJECTS_KEY);
    },
    getStatusText() {
      if (idb.supported && !idb.broken) {
        return this.mode === 'idb'
          ? '💾 Bộ nhớ mở rộng IndexedDB đang hoạt động (bền vững, không giới hạn 5 MB)'
          : '💾 Bộ nhớ kép: IndexedDB + localStorage (an toàn, bền vững)';
      }
      if (this.mode === 'local') return '💾 Đang lưu bằng localStorage (~5 MB)';
      return '⚠️ Đang lưu tạm (trình duyệt đang chặn bộ nhớ lâu dài)';
    },
  };

  const defaultStore = {
    updatedAt: 0,
    progress: {},
    wrongIds: [],
    bookmarks: [],
    notes: {},
    fcKnown: [],
    smartStep: 0,
    smartStats: {},
    examCycleUsedIds: [],
    examHistory: [],
    activeSession: null,
    savedSessions: {},
    settings: {
      theme: 'light',
      font: 'md',
      instantFeedback: true,
      autoScrollExp: true,
      autoAdvance: false,
      practiceShuffle: false,
      practiceUnseen: false,
      recall15s: false,
      keywordHighlight: false,
      haptic: true,
    },
  };

  function structuredCloneSafe(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function cleanIdList(arr) {
    return Array.isArray(arr) ? Array.from(new Set(arr.filter((x) => typeof x === 'string' && x))) : [];
  }

  function sanitizeSession(raw) {
    if (!raw || typeof raw !== 'object' || raw.submitted || !Array.isArray(raw.items) || !raw.items.length) {
      return null;
    }
    const items = raw.items.filter((it) => it && typeof it.id === 'string' && Array.isArray(it.optOrder));
    if (!items.length) return null;
    const rawIdx = Math.max(0, Number(raw.index) || 0);
    return {
      mode: raw.mode === 'exam' ? 'exam' : raw.mode === 'smart' ? 'smart' : 'practice',
      title: typeof raw.title === 'string' ? raw.title : 'Bài ôn tập',
      deckKey: typeof raw.deckKey === 'string' ? raw.deckKey.slice(0, 80) : '',
      updatedAt: Number(raw.updatedAt) || Number(raw.startedAt) || 0,
      items,
      index: Math.min(rawIdx, items.length - 1),
      answers: raw.answers && typeof raw.answers === 'object' && !Array.isArray(raw.answers) ? raw.answers : {},
      recorded: raw.recorded && typeof raw.recorded === 'object' && !Array.isArray(raw.recorded) ? raw.recorded : {},
      eliminated: raw.eliminated && typeof raw.eliminated === 'object' && !Array.isArray(raw.eliminated) ? raw.eliminated : {},
      guessIds: cleanIdList(raw.guessIds),
      loopUntilMastered: Boolean(raw.loopUntilMastered),
      startedAt: Number(raw.startedAt) || Date.now(),
      durationSec: Math.max(0, Number(raw.durationSec) || 0),
      remainingSec: Math.max(0, Number(raw.remainingSec) || 0),
      submitted: false,
    };
  }

  function normalizeStore(parsed) {
    const base = structuredCloneSafe(defaultStore);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return base;
    }

    const progress = {};
    if (parsed.progress && typeof parsed.progress === 'object' && !Array.isArray(parsed.progress)) {
      Object.entries(parsed.progress).forEach(([qid, rec]) => {
        if (!rec || typeof rec !== 'object') return;
        progress[qid] = {
          correct: Math.max(0, Number(rec.correct) || 0),
          wrong: Math.max(0, Number(rec.wrong) || 0),
          last: rec.last === 'correct' || rec.last === 'wrong' ? rec.last : '',
        };
      });
    }

    const smartStats = {};
    if (parsed.smartStats && typeof parsed.smartStats === 'object' && !Array.isArray(parsed.smartStats)) {
      Object.entries(parsed.smartStats).forEach(([qid, st]) => {
        if (!st || typeof st !== 'object') return;
        smartStats[qid] = {
          streak: Math.max(0, Number(st.streak) || 0),
          lapses: Math.max(0, Number(st.lapses) || 0),
          ease: Math.min(3.2, Math.max(1.3, Number(st.ease) || 2.1)),
          lastAt: Number(st.lastAt) || 0,
          nextDueStep: Math.max(0, Number(st.nextDueStep) || 0),
          avgMs: Math.max(0, Number(st.avgMs) || 0),
          lastMs: Math.max(0, Number(st.lastMs) || 0),
        };
      });
    }

    const activeSession = sanitizeSession(parsed.activeSession);
    const savedSessions = {};
    if (parsed.savedSessions && typeof parsed.savedSessions === 'object' && !Array.isArray(parsed.savedSessions)) {
      Object.entries(parsed.savedSessions)
        .map(([k, v]) => [k, sanitizeSession(v)])
        .filter(([k, v]) => typeof k === 'string' && k && v)
        .sort((a, b) => (b[1].updatedAt || 0) - (a[1].updatedAt || 0))
        .slice(0, 24)
        .forEach(([k, v]) => {
          savedSessions[k] = v;
        });
    }
    if (activeSession && activeSession.deckKey && !savedSessions[activeSession.deckKey]) {
      savedSessions[activeSession.deckKey] = activeSession;
    }

    const notes = {};
    if (parsed.notes && typeof parsed.notes === 'object' && !Array.isArray(parsed.notes)) {
      Object.entries(parsed.notes).forEach(([qid, val]) => {
        if (typeof qid === 'string' && qid && typeof val === 'string') {
          const clean = val.trim().slice(0, 160);
          if (clean) notes[qid] = clean;
        }
      });
    }

    return {
      updatedAt: Number(parsed.updatedAt) || 0,
      progress,
      wrongIds: cleanIdList(parsed.wrongIds),
      bookmarks: cleanIdList(parsed.bookmarks),
      notes,
      fcKnown: cleanIdList(parsed.fcKnown),
      smartStep: Math.max(0, Number(parsed.smartStep) || 0),
      smartStats,
      examCycleUsedIds: cleanIdList(parsed.examCycleUsedIds),
      examHistory: Array.isArray(parsed.examHistory)
        ? parsed.examHistory.filter((h) => h && typeof h === 'object').slice(0, 20)
        : [],
      activeSession,
      savedSessions,
      settings: {
        ...base.settings,
        ...(parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : {}),
      },
    };
  }

  function loadStore(key) {
    const targetKey = key || (App.state && App.state.STORAGE_KEY);
    if (!targetKey) return structuredCloneSafe(defaultStore);
    try {
      const raw = storage.get(targetKey);
      if (!raw) return structuredCloneSafe(defaultStore);
      return normalizeStore(JSON.parse(raw));
    } catch (e) {
      return structuredCloneSafe(defaultStore);
    }
  }

  function saveStore() {
    const state = App.state;
    if (!state || !state.store) return false;
    state.store.updatedAt = Date.now();
    let json;
    try {
      json = JSON.stringify(state.store);
    } catch (e) {
      return false;
    }
    let where = storage.set(state.STORAGE_KEY, json);
    if (where === 'session' || where === 'memory') {
      const s = state.store;
      if (Array.isArray(s.examHistory) && s.examHistory.length > 3) s.examHistory = s.examHistory.slice(0, 3);
      where = storage.set(state.STORAGE_KEY, JSON.stringify(s));
    }
    warnStorage(where);
    return where === 'local' || where === 'idb';
  }

  Object.assign(App, {
    ACTIVE_SUBJECT_KEY,
    RECENT_SUBJECTS_KEY,
    defaultStore,
    structuredCloneSafe,
    normalizeStore,
    loadStore,
    saveStore,
    storage,
  });
})((window.QuizApp = window.QuizApp || { fn: {} }));

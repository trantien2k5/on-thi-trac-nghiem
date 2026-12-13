/* ==========================================================================
   App Config, Subject Registry, Store & Shared State
   ========================================================================== */
(function (App) {
  'use strict';

  const SUBJECTS = [
    {
      id: 'thue',
      icon: '🏛️',
      label: 'Môn Thuế',
      headerTitle: 'Môn Thuế',
      headerBadge: '231 câu',
      heroPill: '⚡ Đã đối chiếu luật 2025–2026',
      heroTitle: 'Luyện Thi Trắc Nghiệm Môn Thuế',
      heroSub: '231 câu hỏi chuẩn đề cương • Kèm giải thích & căn cứ pháp lý mới nhất',
      legalTitle: 'Hệ thống văn bản luật đã đối chiếu',
      storageKey: 'tax_quiz_vn_2026_v1',
      data: window.TAX_QUIZ_DATA,
    },
    {
      id: 'cnxhkh',
      icon: '📘',
      label: 'CNXHKH',
      headerTitle: 'CNXHKH',
      headerBadge: '94 câu',
      heroPill: '📘 Đề cương ôn tập có đáp án',
      heroTitle: 'Luyện Thi Trắc Nghiệm CNXHKH',
      heroSub: '94 câu hỏi Chủ nghĩa xã hội khoa học • Kèm đáp án chuẩn đề cương',
      legalTitle: 'Nguồn tài liệu & cấu trúc đề',
      storageKey: 'cnxhkh_quiz_vn_2026_v1',
      data: window.CNXHKH_QUIZ_DATA,
    },
    {
      id: 'tttc',
      icon: '💹',
      label: 'Thị trường tài chính',
      headerTitle: 'Thị trường tài chính',
      headerBadge: '223 câu',
      heroPill: '🎯 135 câu trọng tâm 9+ • Tổng 223 câu tinh gọn',
      heroTitle: 'Luyện Thi Trắc Nghiệm Thị Trường Tài Chính',
      heroSub: 'Bộ 223 câu tinh gọn (lọc trùng) gồm 135 câu trọng tâm 9+, công thức & bẫy thi Luật CK 2019',
      legalTitle: 'Nguồn tài liệu & văn bản đối chiếu',
      storageKey: 'tttc_quiz_vn_2026_v1',
      data: window.TTTC_QUIZ_DATA,
    },
    {
      id: 'qtnhtm',
      icon: '🏦',
      label: 'Quản trị NHTM',
      headerTitle: 'Quản trị NHTM',
      headerBadge: '81 câu',
      heroPill: '✍️ Sổ tay Tự luận 9 Chương + 81 câu bản chất',
      heroTitle: 'Ôn Thi Bản Chất & Tự Luận Quản Trị NHTM',
      heroSub: 'Chắt lọc Slide HK1 2026–2027 (Ch.1–Ch.9): bản chất đánh đổi, công thức bài tập & dàn ý tự luận điểm cao',
      legalTitle: 'Nguồn Slide, Giáo trình & Chuẩn quốc tế',
      storageKey: 'qtnhtm_quiz_vn_2026_v1',
      data: window.QTNHTM_QUIZ_DATA,
    },
    {
      id: 'ttqt',
      icon: '🌐',
      label: 'Thanh toán quốc tế',
      headerTitle: 'Thanh toán quốc tế',
      headerBadge: '266 câu',
      heroPill: '🎓 Chuẩn bài giảng cô Linh (Buổi 1–11) + ICC',
      heroTitle: 'Ôn Thi Trắc Nghiệm Thanh Toán Quốc Tế',
      heroSub: '266 câu hỏi • 6 chương • Kèm bài giảng kiến thức từng chương & thi thử 50 câu / 75 phút',
      legalTitle: 'Nguồn bài giảng, giáo trình & tập quán quốc tế',
      storageKey: 'ttqt_quiz_vn_2026_v1',
      data: window.TTQT_QUIZ_DATA,
    },
  ].filter((s) => s.data && s.data.chapters);

  if (!SUBJECTS.length) {
    alert('Không tải được dữ liệu câu hỏi. Vui lòng kiểm tra thư mục data/');
    return;
  }

  const ACTIVE_SUBJECT_KEY = 'quiz_active_subject_v1';
  const RECENT_SUBJECTS_KEY = 'quiz_recent_subjects_v1';

  /* ------------------------------------------------------------------
     Upgraded Persistent Storage: IndexedDB (durable, large quota) +
     localStorage (sync fast path) -> sessionStorage -> memory.
     Never deletes existing localStorage on quota error; always mirrors to IDB.
     ------------------------------------------------------------------ */
  const IDB_NAME = 'on_thi_trac_nghiem_idb_v1';
  const IDB_STORE = 'kv';
  const memoryStorage = {};
  const idbMirror = {};
  const idbPreferKeys = {};
  const writtenThisSession = {};
  const FREEABLE_KEYS = ['quiz_yt_music_history_v1'];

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
      // Trim only excessive examHistory of inactive subjects to free KB without losing progress
      SUBJECTS.forEach((sub) => {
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
    /** Returns 'local' | 'idb' | 'session' | 'memory' = where the value is durably/currently stored. */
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
        // Keep existing localStorage intact if any; mark IDB/session as authoritative newest value
        idbPreferKeys[key] = true;
        memoryStorage[key] = value;
        const sessOk = tryArea('sessionStorage');
        if (idb.supported && !idb.broken) {
          where = 'idb';
        } else {
          where = sessOk ? 'session' : 'memory';
        }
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
          // Opportunistically seed localStorage if it has space now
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
      SUBJECTS.forEach((s) => this.remove(s.storageKey));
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
    fcKnown: [],
    smartStep: 0,
    smartStats: {},
    examCycleUsedIds: [],
    examHistory: [],
    activeSession: null,
    settings: {
      theme: 'light',
      font: 'md',
      instantFeedback: true,
      autoScrollExp: true,
      autoAdvance: false,
      practiceShuffle: false,
      practiceUnseen: false,
      haptic: true,
    },
  };

  function structuredCloneSafe(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  const $ = (id) => document.getElementById(id);

  const els = {
    appShell: $('app'),
    metaThemeColor: $('metaThemeColor'),
    btnBack: $('btnBack'),
    topBarTitle: $('topBarTitle'),
    examTimer: $('examTimer'),
    examTimerText: $('examTimerText'),
    btnMusic: $('btnMusic'),
    btnMusicMute: $('btnMusicMute'),
    musicPanel: $('musicPanel'),
    musicHeadTitle: $('musicHeadTitle'),
    localAudioWrap: $('localAudioWrap'),
    localAudioTitle: $('localAudioTitle'),
    localAudioPlayer: $('localAudioPlayer'),
    localTrackList: $('localTrackList'),
    musicSetup: $('musicSetup'),
    musicTabLocal: $('musicTabLocal'),
    musicTabYoutube: $('musicTabYoutube'),
    musicPaneLocal: $('musicPaneLocal'),
    musicPaneYoutube: $('musicPaneYoutube'),
    musicUrlForm: $('musicUrlForm'),
    musicUrlInput: $('musicUrlInput'),
    musicHistory: $('musicHistory'),
    musicControls: $('musicControls'),
    btnMusicToggleForm: $('btnMusicToggleForm'),
    btnMusicMinimize: $('btnMusicMinimize'),
    btnMusicStop: $('btnMusicStop'),
    btnMusicCloseEmpty: $('btnMusicCloseEmpty'),
    btnMusicTogglePlay: $('btnMusicTogglePlay'),
    btnMusicPanelMute: $('btnMusicPanelMute'),
    btnMusicToggleVideo: $('btnMusicToggleVideo'),
    musicIframeWrap: $('musicIframeWrap'),
    btnQuizCalc: $('btnQuizCalc'),
    btnTheme: $('btnTheme'),
    btnSettings: $('btnSettings'),
    quizProgressTrack: $('quizProgressTrack'),
    quizProgressFill: $('quizProgressFill'),
    bottomNav: $('bottomNav'),
    quizBottomBar: $('quizBottomBar'),
    pcSidebar: $('pcSidebar'),
    mainContent: $('mainContent'),
    pcSideSubjectTitle: $('pcSideSubjectTitle'),
    btnPcAllSubjects: $('btnPcAllSubjects'),
    pcNav: $('pcNav'),
    pcQuickSubjects: $('pcQuickSubjects'),
    pcMapTitle: $('pcMapTitle'),
    pcMapGrid: $('pcMapGrid'),
    btnPcSubmitExam: $('btnPcSubmitExam'),
    btnPcOpenCalc: $('btnPcOpenCalc'),

    viewSubjects: $('viewSubjects'),
    viewHome: $('viewHome'),
    viewExamSetup: $('viewExamSetup'),
    viewQuiz: $('viewQuiz'),
    viewResult: $('viewResult'),
    viewBank: $('viewBank'),
    viewHandbook: $('viewHandbook'),

    subjectList: $('subjectList'),

    heroPill: $('heroPill'),
    heroTitle: $('heroTitle'),
    heroSub: $('heroSub'),
    homeRingFill: $('homeRingFill'),
    homePercent: $('homePercent'),
    statDone: $('statDone'),
    statAccuracy: $('statAccuracy'),
    statWrong: $('statWrong'),
    statSaved: $('statSaved'),
    btnResumeSession: $('btnResumeSession'),
    resumeText: $('resumeText'),
    btnSmartPractice: $('btnSmartPractice'),
    smartPracticeSub: $('smartPracticeSub'),
    weaknessCard: $('weaknessCard'),
    weaknessSub: $('weaknessSub'),
    weaknessActions: $('weaknessActions'),
    qaExam: $('qaExam'),
    qaLawUpdated: $('qaLawUpdated'),
    qaLawCount: $('qaLawCount'),
    qaPracticeAllQuick: $('qaPracticeAllQuick'),
    qaPracticeAllCount: $('qaPracticeAllCount'),
    qaWrong: $('qaWrong'),
    qaWrongCount: $('qaWrongCount'),
    qaBookmark: $('qaBookmark'),
    qaBookmarkCount: $('qaBookmarkCount'),
    btnPracticeAll: $('btnPracticeAll'),
    togglePracticeShuffle: $('togglePracticeShuffle'),
    togglePracticeUnseen: $('togglePracticeUnseen'),
    standardExamSection: $('standardExamSection'),
    standardExamSub: $('standardExamSub'),
    standardExamList: $('standardExamList'),
    btnRandomStandardExam: $('btnRandomStandardExam'),
    chapterList: $('chapterList'),
    legalCardTitle: $('legalCardTitle'),
    legalList: $('legalList'),

    examCountGroup: $('examCountGroup'),
    examTimeGroup: $('examTimeGroup'),
    examModeGroup: $('examModeGroup'),
    examTagGroup: $('examTagGroup'),
    examLevelBox: $('examLevelBox'),
    examLevelGroup: $('examLevelGroup'),
    examChapterChecks: $('examChapterChecks'),
    chkShuffleOptions: $('chkShuffleOptions'),
    btnStartExam: $('btnStartExam'),
    examHistoryList: $('examHistoryList'),

    quizCounter: $('quizCounter'),
    quizTags: $('quizTags'),
    questionStage: $('questionStage'),
    examA4Sheet: $('examA4Sheet'),
    questionCard: $('questionCard'),
    qChapterLabel: $('qChapterLabel'),
    qText: $('qText'),
    optionsList: $('optionsList'),
    quizQuickResult: $('quizQuickResult'),
    quizQuickBadge: $('quizQuickBadge'),
    quizQuickAns: $('quizQuickAns'),
    btnToggleExpBox: $('btnToggleExpBox'),
    pcExpPlaceholder: $('pcExpPlaceholder'),
    pcExpPhTitle: $('pcExpPhTitle'),
    pcExpPhText: $('pcExpPhText'),
    btnPcShowExp: $('btnPcShowExp'),
    explanationBox: $('explanationBox'),
    expHeader: $('expHeader'),
    expBadge: $('expBadge'),
    expCorrectAns: $('expCorrectAns'),
    btnCloseExpBox: $('btnCloseExpBox'),
    lawUpdateAlert: $('lawUpdateAlert'),
    lawUpdateText: $('lawUpdateText'),
    expBody: $('expBody'),
    btnToggleExpMore: $('btnToggleExpMore'),
    expRef: $('expRef'),
    expRefText: $('expRefText'),
    btnPrevQ: $('btnPrevQ'),
    btnOpenMap: $('btnOpenMap'),
    qbarMapLabel: $('qbarMapLabel'),
    btnBookmarkQ: $('btnBookmarkQ'),
    btnNextQ: $('btnNextQ'),
    btnNextLabel: $('btnNextLabel'),

    resultEmoji: $('resultEmoji'),
    resultTitle: $('resultTitle'),
    resultScoreBig: $('resultScoreBig'),
    resultSub: $('resultSub'),
    resCorrect: $('resCorrect'),
    resWrong: $('resWrong'),
    resSkip: $('resSkip'),
    resultChapterBreakdown: $('resultChapterBreakdown'),
    btnReviewWrong: $('btnReviewWrong'),
    btnReviewAll: $('btnReviewAll'),
    btnBackHomeResult: $('btnBackHomeResult'),

    bankSearchInput: $('bankSearchInput'),
    btnClearSearch: $('btnClearSearch'),
    bankFilterBar: $('bankFilterBar'),
    bankResultCount: $('bankResultCount'),
    btnToggleShowAllAns: $('btnToggleShowAllAns'),
    bankList: $('bankList'),

    handbookModeSeg: $('handbookModeSeg'),
    handbookPane: $('handbookPane'),
    flashcardPane: $('flashcardPane'),
    handbookSearchInput: $('handbookSearchInput'),
    btnClearHandbookSearch: $('btnClearHandbookSearch'),
    handbookFilterBar: $('handbookFilterBar'),
    handbookContent: $('handbookContent'),
    fcSourceSelect: $('fcSourceSelect'),
    btnFcShuffle: $('btnFcShuffle'),
    fcCounter: $('fcCounter'),
    fcMasteredStats: $('fcMasteredStats'),
    fcCard: $('fcCard'),
    fcFrontTag: $('fcFrontTag'),
    fcFrontText: $('fcFrontText'),
    fcBackAnswer: $('fcBackAnswer'),
    fcBackNote: $('fcBackNote'),
    btnFcPrev: $('btnFcPrev'),
    btnFcUnknown: $('btnFcUnknown'),
    btnFcKnown: $('btnFcKnown'),
    btnFcNext: $('btnFcNext'),

    sheetBackdrop: $('sheetBackdrop'),
    sheetMap: $('sheetMap'),
    mapSheetTitle: $('mapSheetTitle'),
    btnSubmitExamMap: $('btnSubmitExamMap'),
    mapGrid: $('mapGrid'),
    sheetSettings: $('sheetSettings'),
    btnCloseSettings: $('btnCloseSettings'),
    fontSizeSeg: $('fontSizeSeg'),
    setInstantFeedback: $('setInstantFeedback'),
    setAutoScrollExp: $('setAutoScrollExp'),
    setAutoAdvance: $('setAutoAdvance'),
    setHaptic: $('setHaptic'),
    btnExportBackup: $('btnExportBackup'),
    btnImportBackup: $('btnImportBackup'),
    importFileInput: $('importFileInput'),
    pwaStatusLine: $('pwaStatusLine'),
    btnResetProgress: $('btnResetProgress'),
    sheetCalc: $('sheetCalc'),
    btnCloseCalc: $('btnCloseCalc'),
    calcExpr: $('calcExpr'),
    calcRes: $('calcRes'),
    calcGrid: $('calcGrid'),
    sheetPreStudy: $('sheetPreStudy'),
    preStudyBadge: $('preStudyBadge'),
    preStudyTitle: $('preStudyTitle'),
    preStudyBody: $('preStudyBody'),
    btnClosePreStudy: $('btnClosePreStudy'),
    btnStartFromPreStudy: $('btnStartFromPreStudy'),
    btnStartShuffledFromPreStudy: $('btnStartShuffledFromPreStudy'),
    sheetDeckAction: $('sheetDeckAction'),
    deckActionBadge: $('deckActionBadge'),
    deckActionTitle: $('deckActionTitle'),
    deckActionSub: $('deckActionSub'),
    deckActionChaptersMeta: $('deckActionChaptersMeta'),
    btnActionStudy: $('btnActionStudy'),
    actionModeSeg: $('actionModeSeg'),
    chkActionShuffle: $('chkActionShuffle'),
    chkActionUnseen: $('chkActionUnseen'),
    wrapActionUnseen: $('wrapActionUnseen'),
    deckActionList: $('deckActionList'),
    btnCloseDeckAction: $('btnCloseDeckAction'),
    toast: $('toast'),
  };

  const initialSub =
    SUBJECTS.find((s) => s.id === storage.get(ACTIVE_SUBJECT_KEY)) || SUBJECTS[0];

  const state = {
    currentSubject: initialSub,
    DATA: initialSub.data,
    STORAGE_KEY: initialSub.storageKey,
    ALL_QUESTIONS: [],
    QUESTION_MAP: {},
    CHAPTER_MAP: {},
    store: null,
    currentView: 'subjects',
    session: null,
    examTimerInterval: null,
    autoAdvanceTimer: null,
    lastResultData: null,
    bankFilter: 'all',
    bankQuery: '',
    bankShowAllAns: false,
    showExpDetail: false,
    expExpanded: false,
    bankLimit: 40,
    handbookMode: 'handbook',
    handbookSectionFilter: 'all',
    handbookQuery: '',
    fcSource: 'cheatsheet',
    fcCards: [],
    fcIndex: 0,
    calcInput: '',
    preStudyTarget: null,
    deckActionTarget: null,
    deckActionMode: 'practice',
    standardExamSets: [],
    examConfig: {
      count: 40,
      minutes: 30,
      mode: 'random',
      tag: 'all',
      level: 'all',
      chapters: initialSub.data.chapters.map((c) => c.chapter),
      shuffleOptions: true,
    },
  };

  function indexSubjectData() {
    state.DATA = state.currentSubject.data;
    state.STORAGE_KEY = state.currentSubject.storageKey;
    state.ALL_QUESTIONS = [];
    state.QUESTION_MAP = {};
    state.CHAPTER_MAP = {};
    state.DECK_MAP = {};
    state.DATA.chapters.forEach((ch) => {
      state.CHAPTER_MAP[ch.chapter] = ch;
      ch.questions.forEach((q) => {
        state.ALL_QUESTIONS.push(q);
        state.QUESTION_MAP[q.id] = q;
      });
    });
    if (Array.isArray(state.DATA.decks)) {
      state.DATA.decks.forEach((d) => {
        state.DECK_MAP[d.id] = d;
      });
    }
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

    const cleanIdList = (arr) =>
      Array.isArray(arr) ? Array.from(new Set(arr.filter((x) => typeof x === 'string' && x))) : [];

    const smartStats = {};
    if (parsed.smartStats && typeof parsed.smartStats === 'object' && !Array.isArray(parsed.smartStats)) {
      Object.entries(parsed.smartStats).forEach(([qid, st]) => {
        if (!st || typeof st !== 'object') return;
        smartStats[qid] = {
          streak: Math.max(0, Number(st.streak) || 0),
          ease: Math.min(3.0, Math.max(1.3, Number(st.ease) || 2.0)),
          lastAt: Number(st.lastAt) || 0,
          nextDueStep: Math.max(0, Number(st.nextDueStep) || 0),
        };
      });
    }

    let activeSession = null;
    if (
      parsed.activeSession &&
      typeof parsed.activeSession === 'object' &&
      !parsed.activeSession.submitted &&
      Array.isArray(parsed.activeSession.items) &&
      parsed.activeSession.items.length
    ) {
      const s = parsed.activeSession;
      activeSession = {
        mode: s.mode === 'exam' ? 'exam' : s.mode === 'smart' ? 'smart' : 'practice',
        title: typeof s.title === 'string' ? s.title : 'Bài ôn tập',
        items: s.items.filter((it) => it && typeof it.id === 'string' && Array.isArray(it.optOrder)),
        index: Math.max(0, Number(s.index) || 0),
        answers: s.answers && typeof s.answers === 'object' && !Array.isArray(s.answers) ? s.answers : {},
        recorded: s.recorded && typeof s.recorded === 'object' && !Array.isArray(s.recorded) ? s.recorded : {},
        startedAt: Number(s.startedAt) || Date.now(),
        durationSec: Math.max(0, Number(s.durationSec) || 0),
        remainingSec: Math.max(0, Number(s.remainingSec) || 0),
        submitted: false,
      };
      if (!activeSession.items.length) activeSession = null;
      else if (activeSession.index >= activeSession.items.length) {
        activeSession.index = activeSession.items.length - 1;
      }
    }

    return {
      updatedAt: Number(parsed.updatedAt) || 0,
      progress,
      wrongIds: cleanIdList(parsed.wrongIds),
      bookmarks: cleanIdList(parsed.bookmarks),
      fcKnown: cleanIdList(parsed.fcKnown),
      smartStep: Math.max(0, Number(parsed.smartStep) || 0),
      smartStats,
      examCycleUsedIds: cleanIdList(parsed.examCycleUsedIds),
      examHistory: Array.isArray(parsed.examHistory)
        ? parsed.examHistory.filter((h) => h && typeof h === 'object').slice(0, 20)
        : [],
      activeSession,
      settings: {
        ...base.settings,
        ...(parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : {}),
      },
    };
  }

  function loadStore(key = state.STORAGE_KEY) {
    try {
      const raw = storage.get(key);
      if (!raw) return structuredCloneSafe(defaultStore);
      return normalizeStore(JSON.parse(raw));
    } catch (e) {
      return structuredCloneSafe(defaultStore);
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

  function saveStore() {
    if (!state.store) return false;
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


  function subjectHasCore() {
    return state.ALL_QUESTIONS.some((q) => q.isCore);
  }

  function subjectHasLevels() {
    return state.ALL_QUESTIONS.some((q) => q.level === 'easy' || q.level === 'medium' || q.level === 'hard');
  }

  function subjectHasDecks() {
    return Boolean(state.DATA && Array.isArray(state.DATA.decks) && state.DATA.decks.length);
  }

  function getDeckQuestions(deck) {
    if (!deck) return [];
    if (Array.isArray(deck.questionIds) && deck.questionIds.length) {
      return deck.questionIds.map((id) => state.QUESTION_MAP[id]).filter(Boolean);
    }
    return state.ALL_QUESTIONS.filter((q) => {
      if (Array.isArray(deck.chapters) && deck.chapters.length && !deck.chapters.includes(q.chapter)) return false;
      if (Array.isArray(deck.levels) && deck.levels.length && !deck.levels.includes(q.level)) return false;
      if (deck.coreOnly && !q.isCore) return false;
      return true;
    });
  }

  function filterQuestionsByLevel(pool, level) {
    if (!level || level === 'all') return pool;
    return pool.filter((q) => q.level === level);
  }

  function getQuestionCategory(q) {
    const qLow = (q.question || '').toLowerCase();
    const expLow = (q.explanation || '').toLowerCase();
    const refLow = (q.legalRef || '').toLowerCase();
    const hasNum = /\d/.test(q.question || '') || /=|×|÷/.test(expLow);
    const isFormula =
      hasNum &&
      /(tính|bao nhiêu|công thức|nav|eps|bv|vốn hóa|chiết khấu|ký quỹ|trái tức|tỷ lệ|chênh lệch|lần|giá trị|lãi suất thực|thuế phải nộp|giá tính thuế|tỷ giá chéo|tỷ giá mua|tỷ giá bán|chi phí vốn|dung sai|hối phiếu.*lệch|đáo hạn)/i.test(
        `${qLow} ${expLow}`
      );
    const isTrap =
      /(bẫy|dễ nhầm|không được|cấm|ngược chiều|ngoại trừ|khác biệt|phân biệt|so sánh|không có khái niệm|không đúng|sai|cô dặn|không mặc nhiên|không tự động)/i.test(
        `${qLow} ${refLow} ${expLow}`
      );
    return { isFormula, isTrap };
  }

  function filterQuestionsByTag(pool, tag) {
    if (tag === 'core') return pool.filter((q) => q.isCore);
    if (tag === 'formula') return pool.filter((q) => getQuestionCategory(q).isFormula);
    if (tag === 'trap') return pool.filter((q) => getQuestionCategory(q).isTrap);
    return pool;
  }

  function getRecentSubjectOrder() {
    try {
      const raw = storage.get(RECENT_SUBJECTS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];
      const validIds = new Set(SUBJECTS.map((s) => s.id));
      const seen = new Set();
      return parsed.filter((id) => {
        if (!validIds.has(id) || seen.has(id)) return false;
        seen.add(id);
        return true;
      });
    } catch (e) {
      return [];
    }
  }

  function touchRecentSubject(subjectId) {
    if (!SUBJECTS.some((s) => s.id === subjectId)) return getRecentSubjectOrder();
    const next = [subjectId, ...getRecentSubjectOrder().filter((id) => id !== subjectId)];
    storage.set(RECENT_SUBJECTS_KEY, JSON.stringify(next));
    return next;
  }

  function getSubjectLastTimestamp(sub) {
    const sStore = sub.id === state.currentSubject.id ? state.store : loadStore(sub.storageKey);
    const activeTs =
      sStore && sStore.activeSession && Number(sStore.activeSession.startedAt)
        ? Number(sStore.activeSession.startedAt)
        : 0;
    const examTs =
      sStore && Array.isArray(sStore.examHistory) && sStore.examHistory[0] && Number(sStore.examHistory[0].date)
        ? Number(sStore.examHistory[0].date)
        : 0;
    return Math.max(activeTs, examTs);
  }

  function getOrderedSubjects() {
    const recentOrder = getRecentSubjectOrder();
    const recentRank = new Map(recentOrder.map((id, idx) => [id, idx]));
    const activeId = storage.get(ACTIVE_SUBJECT_KEY);
    const baseIndex = new Map(SUBJECTS.map((s, idx) => [s.id, idx]));
    const tsMap = new Map(SUBJECTS.map((s) => [s.id, getSubjectLastTimestamp(s)]));

    return SUBJECTS.slice().sort((a, b) => {
      const ra = recentRank.has(a.id) ? recentRank.get(a.id) : Infinity;
      const rb = recentRank.has(b.id) ? recentRank.get(b.id) : Infinity;
      if (ra !== rb) return ra - rb;

      const ta = tsMap.get(a.id) || 0;
      const tb = tsMap.get(b.id) || 0;
      if (ta !== tb) return tb - ta;

      if (activeId) {
        if (a.id === activeId && b.id !== activeId) return -1;
        if (b.id === activeId && a.id !== activeId) return 1;
      }

      return baseIndex.get(a.id) - baseIndex.get(b.id);
    });
  }

  function getChapterSubDecks(chapterObj, chunkSize = 20) {
    const qs = chapterObj && Array.isArray(chapterObj.questions) ? chapterObj.questions : [];
    const subDecks = [];
    for (let i = 0; i < qs.length; i += chunkSize) {
      const slice = qs.slice(i, i + chunkSize);
      const idx = Math.floor(i / chunkSize) + 1;
      subDecks.push({
        index: idx,
        title: `Đề ${idx}`,
        rangeLabel: `Câu ${i + 1}–${i + slice.length}`,
        count: slice.length,
        questions: slice,
      });
    }
    return subDecks;
  }

  function orderChapterPoolBalanced(questions) {
    const easy = [];
    const med = [];
    const hard = [];
    const other = [];
    questions.forEach((q) => {
      if (q.level === 'easy') easy.push(q);
      else if (q.level === 'medium') med.push(q);
      else if (q.level === 'hard') hard.push(q);
      else other.push(q);
    });
    const out = [];
    while (easy.length || med.length || hard.length || other.length) {
      if (med.length) out.push(med.shift());
      if (easy.length) out.push(easy.shift());
      if (hard.length) out.push(hard.shift());
      if (other.length) out.push(other.shift());
    }
    return out;
  }

  function allocateProportionalQuotas(queues, targetSize) {
    const totalAvail = queues.reduce((s, q) => s + q.items.length, 0);
    const take = Math.min(targetSize, totalAvail);
    if (take <= 0) return queues.map(() => 0);

    const exact = queues.map((q) => (q.items.length / totalAvail) * take);
    const quotas = exact.map((v, i) => Math.min(queues[i].items.length, Math.floor(v)));
    let assigned = quotas.reduce((s, v) => s + v, 0);

    if (assigned < take) {
      for (let i = 0; i < queues.length && assigned < take; i += 1) {
        if (queues[i].items.length > 0 && quotas[i] === 0) {
          quotas[i] = 1;
          assigned += 1;
        }
      }
    }

    const remainders = exact
      .map((v, i) => ({ i, rem: v - quotas[i] }))
      .sort((a, b) => b.rem - a.rem);

    let guard = 0;
    while (assigned < take && guard < 500) {
      guard += 1;
      let progressed = false;
      for (const { i } of remainders) {
        if (assigned >= take) break;
        if (quotas[i] < queues[i].items.length) {
          quotas[i] += 1;
          assigned += 1;
          progressed = true;
        }
      }
      if (!progressed) break;
    }
    return quotas;
  }

  function buildStandardExamSets(questions = state.ALL_QUESTIONS, chapters = state.DATA.chapters, examSize = 50) {
    const list = Array.isArray(questions) ? questions : [];
    const chList = Array.isArray(chapters) ? chapters : [];
    if (!list.length) return [];

    const queues = chList.map((ch) => ({
      chapter: ch.chapter,
      shortTitle: ch.shortTitle || ch.title || `Ch.${ch.chapter}`,
      items: orderChapterPoolBalanced(ch.questions || []),
    }));

    const sets = [];
    const fullCount = Math.floor(list.length / examSize);

    for (let e = 0; e < fullCount; e += 1) {
      const quotas = allocateProportionalQuotas(queues, examSize);
      const picked = [];
      const breakdown = [];
      queues.forEach((qObj, idx) => {
        const take = quotas[idx];
        if (take > 0) {
          picked.push(...qObj.items.splice(0, take));
          breakdown.push({ chapter: qObj.chapter, shortTitle: qObj.shortTitle, count: take });
        }
      });
      sets.push({
        id: `std_exam_${e + 1}`,
        index: e + 1,
        title: `Đề chuẩn ${String(e + 1).padStart(2, '0')}`,
        count: picked.length,
        isPartial: false,
        breakdown,
        questions: picked,
        questionIds: picked.map((x) => x.id),
      });
    }

    const leftover = [];
    const leftBreakdown = [];
    queues.forEach((qObj) => {
      if (qObj.items.length) {
        leftover.push(...qObj.items);
        leftBreakdown.push({ chapter: qObj.chapter, shortTitle: qObj.shortTitle, count: qObj.items.length });
      }
    });
    if (leftover.length) {
      const idx = sets.length + 1;
      sets.push({
        id: `std_exam_${idx}`,
        index: idx,
        title: fullCount === 0 ? `Đề chuẩn 01` : `Đề tổng hợp ${String(idx).padStart(2, '0')}`,
        count: leftover.length,
        isPartial: fullCount > 0 && leftover.length < examSize,
        breakdown: leftBreakdown,
        questions: leftover,
        questionIds: leftover.map((x) => x.id),
      });
    }
    return sets;
  }

  function shuffleArrayLocal(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  function drawRandomStandardExam(size = 50) {
    const total = state.ALL_QUESTIONS.length;
    if (!total) return null;
    const target = Math.min(size, total);
    const usedSet = new Set((state.store.examCycleUsedIds || []).filter((id) => state.QUESTION_MAP[id]));

    const unseen = state.ALL_QUESTIONS.filter((q) => !usedSet.has(q.id));
    let cycleReset = false;
    const picked = [];
    const pickedIds = new Set();

    const drawProportionalFromPool = (pool, countNeeded) => {
      if (!pool.length || countNeeded <= 0) return [];
      const chQueues = state.DATA.chapters.map((ch) => ({
        chapter: ch.chapter,
        items: shuffleArrayLocal(pool.filter((q) => q.chapter === ch.chapter)),
      }));
      const quotas = allocateProportionalQuotas(chQueues, countNeeded);
      const res = [];
      chQueues.forEach((qObj, idx) => {
        res.push(...qObj.items.slice(0, quotas[idx]));
      });
      return res;
    };

    if (unseen.length >= target) {
      const chosen = drawProportionalFromPool(unseen, target);
      chosen.forEach((q) => {
        picked.push(q);
        pickedIds.add(q.id);
      });
    } else {
      unseen.forEach((q) => {
        picked.push(q);
        pickedIds.add(q.id);
      });
      usedSet.clear();
      cycleReset = true;
      const needMore = target - picked.length;
      if (needMore > 0) {
        const refillPool = state.ALL_QUESTIONS.filter((q) => !pickedIds.has(q.id));
        const extra = drawProportionalFromPool(refillPool, needMore);
        extra.forEach((q) => {
          picked.push(q);
          pickedIds.add(q.id);
        });
      }
    }

    picked.forEach((q) => usedSet.add(q.id));
    state.store.examCycleUsedIds = Array.from(usedSet);
    saveStore();

    return {
      questions: shuffleArrayLocal(picked),
      shuffleOptions: true,
      cycleReset,
      cycleUsedCount: usedSet.size,
      totalBankCount: total,
    };
  }

  function selectSubject(subjectId) {
    const target = SUBJECTS.find((s) => s.id === subjectId);
    if (!target) return;

    touchRecentSubject(target.id);

    if (target.id !== state.currentSubject.id) {
      const sharedSettings = { ...state.store.settings };
      state.currentSubject = target;
      storage.set(ACTIVE_SUBJECT_KEY, state.currentSubject.id);

      indexSubjectData();
      state.store = loadStore();
      state.store.settings = { ...state.store.settings, ...sharedSettings };
      saveStore();

      state.session = null;
      state.lastResultData = null;
      state.bankFilter = 'all';
      state.bankQuery = '';
      state.bankLimit = 40;
      state.handbookSectionFilter = 'all';
      state.handbookQuery = '';
      state.fcSource =
        window.SUBJECT_CHEATSHEETS && window.SUBJECT_CHEATSHEETS[state.currentSubject.id]
          ? 'cheatsheet'
          : 'all';
      if (els.bankSearchInput) {
        els.bankSearchInput.value = '';
        els.btnClearSearch.classList.add('hidden');
      }
      if (els.handbookSearchInput) {
        els.handbookSearchInput.value = '';
        els.btnClearHandbookSearch.classList.add('hidden');
      }

      state.examConfig.chapters = state.DATA.chapters.map((c) => c.chapter);
      state.examConfig.count = Math.min(state.currentSubject.id === 'ttqt' ? 50 : 40, state.ALL_QUESTIONS.length);
      state.examConfig.minutes = state.currentSubject.id === 'ttqt' ? 75 : 30;
      state.examConfig.level = 'all';
      App.fn.applySettings();
    }

    App.fn.switchView('home');
  }

  indexSubjectData();
  state.store = loadStore();

  App.SUBJECTS = SUBJECTS;
  App.ACTIVE_SUBJECT_KEY = ACTIVE_SUBJECT_KEY;
  App.defaultStore = defaultStore;
  App.els = els;
  App.state = state;
  App.$ = $;
  App.structuredCloneSafe = structuredCloneSafe;
  App.indexSubjectData = indexSubjectData;
  App.normalizeStore = normalizeStore;
  App.loadStore = loadStore;
  App.saveStore = saveStore;
  App.storage = storage;
  App.subjectHasCore = subjectHasCore;
  App.subjectHasLevels = subjectHasLevels;
  App.subjectHasDecks = subjectHasDecks;
  App.getDeckQuestions = getDeckQuestions;
  App.filterQuestionsByLevel = filterQuestionsByLevel;
  App.getQuestionCategory = getQuestionCategory;
  App.filterQuestionsByTag = filterQuestionsByTag;
  App.getRecentSubjectOrder = getRecentSubjectOrder;
  App.touchRecentSubject = touchRecentSubject;
  App.getOrderedSubjects = getOrderedSubjects;
  App.getChapterSubDecks = getChapterSubDecks;
  App.buildStandardExamSets = buildStandardExamSets;
  App.drawRandomStandardExam = drawRandomStandardExam;
  App.selectSubject = selectSubject;
})((window.QuizApp = window.QuizApp || { fn: {} }));

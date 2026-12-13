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
      headerTitle: 'Ôn Thi Thuế',
      headerBadge: 'Luật 2025–26',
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
      headerTitle: 'Ôn Thi CNXHKH',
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
      headerTitle: 'Ôn Thi TTTC',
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
      headerTitle: 'Quản Trị NHTM',
      headerBadge: '81 câu • Tự luận',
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
      headerTitle: 'Ôn Thi TTQT',
      headerBadge: 'Đề đóng 50 câu • 75p',
      heroPill: '🎓 Chuẩn bài giảng cô Linh (Buổi 1–11) + ICC',
      heroTitle: 'Ôn Thi Trắc Nghiệm Thanh Toán Quốc Tế',
      heroSub: 'Học trước kiến thức theo chương/bộ đề • Bộ cơ bản, 4 đề thi thử 50 câu (chuẩn VHU) & bẫy thi 9+',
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
     Safe storage layer: localStorage -> sessionStorage -> memory.
     Never throws, frees our own non-essential keys when the quota is full.
     ------------------------------------------------------------------ */
  const memoryStorage = {};
  const FREEABLE_KEYS = ['quiz_yt_music_history_v1'];
  const storage = {
    mode: 'local', // 'local' | 'session' | 'memory'
    lastError: '',
    area(name) {
      try {
        return window[name] || null;
      } catch (e) {
        return null;
      }
    },
    get(key) {
      for (const name of ['localStorage', 'sessionStorage']) {
        try {
          const a = this.area(name);
          const v = a ? a.getItem(key) : null;
          if (v !== null && v !== undefined) return v;
        } catch (e) {}
      }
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
    },
    isQuotaError(e) {
      return Boolean(
        e && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e.code === 22 || e.code === 1014)
      );
    },
    freeSpace(exceptKey) {
      FREEABLE_KEYS.forEach((k) => {
        if (k === exceptKey) return;
        try {
          const a = this.area('localStorage');
          if (a) a.removeItem(k);
        } catch (e) {}
      });
    },
    /** Returns 'local' | 'session' | 'memory' = where the value finally landed. */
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
      let where = '';
      if (tryArea('localStorage')) where = 'local';
      else {
        if (this.lastError === 'full') {
          this.freeSpace(key);
          if (tryArea('localStorage')) where = 'local';
        }
        if (!where && tryArea('sessionStorage')) where = 'session';
        if (!where) {
          memoryStorage[key] = value;
          where = 'memory';
        }
      }
      if (where === 'local') {
        this.lastError = '';
        try {
          const s = this.area('sessionStorage');
          if (s) s.removeItem(key);
        } catch (e) {}
        delete memoryStorage[key];
      } else {
        // drop stale copies in higher-priority layers so reads return the newest value
        try {
          const l = this.area('localStorage');
          if (l) l.removeItem(key);
        } catch (e) {}
        if (where === 'memory') {
          try {
            const s = this.area('sessionStorage');
            if (s) s.removeItem(key);
          } catch (e) {}
        } else {
          delete memoryStorage[key];
        }
      }
      this.mode = where;
      return where;
    },
  };
  const defaultStore = {
    progress: {},
    wrongIds: [],
    bookmarks: [],
    fcKnown: [],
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
    deckSection: $('deckSection'),
    deckList: $('deckList'),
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
        mode: s.mode === 'exam' ? 'exam' : 'practice',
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
      progress,
      wrongIds: cleanIdList(parsed.wrongIds),
      bookmarks: cleanIdList(parsed.bookmarks),
      fcKnown: cleanIdList(parsed.fcKnown),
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
    const reason = storage.lastError === 'full' ? 'đã đầy' : 'đang bị chặn';
    const msg =
      where === 'session'
        ? `⚠️ Bộ nhớ lâu dài ${reason}: đang lưu tạm, đóng tab sẽ mất. Hãy bấm Xuất file sao lưu!`
        : `⚠️ Trình duyệt ${reason} lưu trữ: dữ liệu chỉ giữ tới khi tải lại trang. Hãy bật cookie/lưu trữ cho trang này rồi thử lại.`;
    App.utils.showToast(msg, 4500);
  }

  function saveStore() {
    if (!state.store) return false;
    let json;
    try {
      json = JSON.stringify(state.store);
    } catch (e) {
      return false;
    }
    let where = storage.set(state.STORAGE_KEY, json);
    if (where !== 'local') {
      const s = state.store;
      if (Array.isArray(s.examHistory) && s.examHistory.length > 3) s.examHistory = s.examHistory.slice(0, 3);
      where = storage.set(state.STORAGE_KEY, JSON.stringify(s));
    }
    warnStorage(where);
    return where === 'local';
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
  App.selectSubject = selectSubject;
})((window.QuizApp = window.QuizApp || { fn: {} }));

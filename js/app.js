/* ==========================================================================
   Ôn Thi Trắc Nghiệm Môn Thuế (2025–2026) — Core Application Logic
   ========================================================================== */
(function () {
  'use strict';

  const SUBJECTS = [
    {
      id: 'thue',
      icon: '🏛️',
      label: 'Môn Thuế',
      headerTitle: 'Ôn Thi Thuế',
      headerBadge: 'Luật 2025–2026',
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
      headerBadge: '94 câu ôn tập',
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
      headerTitle: 'Ôn Thi Thị Trường Tài Chính',
      headerBadge: '223 câu tinh gọn • 7 chương',
      heroPill: '🎯 135 câu trọng tâm 9+ • Tổng 223 câu tinh gọn',
      heroTitle: 'Luyện Thi Trắc Nghiệm Thị Trường Tài Chính',
      heroSub: 'Bộ 223 câu tinh gọn (lọc trùng) gồm 135 câu trọng tâm 9+, công thức & bẫy thi Luật CK 2019',
      legalTitle: 'Nguồn tài liệu & văn bản đối chiếu',
      storageKey: 'tttc_quiz_vn_2026_v1',
      data: window.TTTC_QUIZ_DATA,
    },
  ].filter((s) => s.data && s.data.chapters);

  if (!SUBJECTS.length) {
    alert('Không tải được dữ liệu câu hỏi. Vui lòng kiểm tra thư mục data/');
    return;
  }

  const ACTIVE_SUBJECT_KEY = 'quiz_active_subject_v1';
  let currentSubject =
    SUBJECTS.find((s) => s.id === localStorage.getItem(ACTIVE_SUBJECT_KEY)) || SUBJECTS[0];

  let DATA = currentSubject.data;
  let STORAGE_KEY = currentSubject.storageKey;
  let ALL_QUESTIONS = [];
  let QUESTION_MAP = {};
  let CHAPTER_MAP = {};

  function indexSubjectData() {
    DATA = currentSubject.data;
    STORAGE_KEY = currentSubject.storageKey;
    ALL_QUESTIONS = [];
    QUESTION_MAP = {};
    CHAPTER_MAP = {};
    DATA.chapters.forEach((ch) => {
      CHAPTER_MAP[ch.chapter] = ch;
      ch.questions.forEach((q) => {
        ALL_QUESTIONS.push(q);
        QUESTION_MAP[q.id] = q;
      });
    });
  }

  indexSubjectData();

  // ---- Persistent Store ----
  const defaultStore = {
    progress: {},       // qid -> { correct: number, wrong: number, last: 'correct'|'wrong' }
    wrongIds: [],       // active wrong-review pool
    bookmarks: [],      // saved qids
    fcKnown: [],        // mastered flashcard ids
    examHistory: [],    // recent exam results
    activeSession: null,// saved unfinished session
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

  function loadStore(key = STORAGE_KEY) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return structuredCloneSafe(defaultStore);
      const parsed = JSON.parse(raw);
      return {
        ...structuredCloneSafe(defaultStore),
        ...parsed,
        settings: { ...defaultStore.settings, ...(parsed.settings || {}) },
      };
    } catch (e) {
      return structuredCloneSafe(defaultStore);
    }
  }

  function structuredCloneSafe(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  let store = loadStore();

  function saveStore() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch (e) {
      // Ignore quota errors
    }
  }

  // ---- Runtime State ----
  let currentView = 'subjects'; // subjects | home | examSetup | quiz | result | bank | handbook
  let session = null;       // current quiz/exam session
  let examTimerInterval = null;
  let autoAdvanceTimer = null;
  let lastResultData = null;

  // Bank view state
  let bankFilter = 'all';
  let bankQuery = '';
  let bankShowAllAns = false;
  let bankLimit = 40;

  // Handbook & Flashcard state
  let handbookMode = 'handbook'; // handbook | flashcard
  let handbookSectionFilter = 'all';
  let handbookQuery = '';
  let fcSource = 'cheatsheet';
  let fcCards = [];
  let fcIndex = 0;

  // Exam setup state
  let examConfig = {
    count: 40,
    minutes: 30,
    mode: 'random', // random | smart
    tag: 'all',     // all | formula | trap
    chapters: DATA.chapters.map((c) => c.chapter),
    shuffleOptions: true,
  };

  function subjectHasCore() {
    return ALL_QUESTIONS.some((q) => q.isCore);
  }

  function getQuestionCategory(q) {
    const qLow = (q.question || '').toLowerCase();
    const expLow = (q.explanation || '').toLowerCase();
    const refLow = (q.legalRef || '').toLowerCase();
    const hasNum = /\d/.test(q.question || '') || /=|×|÷/.test(expLow);
    const isFormula =
      hasNum &&
      /(tính|bao nhiêu|công thức|nav|eps|bv|vốn hóa|chiết khấu|ký quỹ|trái tức|tỷ lệ|chênh lệch|lần|giá trị|lãi suất thực|thuế phải nộp|giá tính thuế)/i.test(
        `${qLow} ${expLow}`
      );
    const isTrap =
      /(bẫy|dễ nhầm|không được|cấm|ngược chiều|ngoại trừ|khác biệt|phân biệt|so sánh|không có khái niệm|không đúng|sai)/i.test(
        `${qLow} ${refLow} ${expLow}`
      );
    return { isFormula, isTrap };
  }

  function selectSubject(subjectId) {
    const target = SUBJECTS.find((s) => s.id === subjectId);
    if (!target) return;

    if (target.id !== currentSubject.id) {
      const sharedSettings = { ...store.settings };
      currentSubject = target;
      try {
        localStorage.setItem(ACTIVE_SUBJECT_KEY, currentSubject.id);
      } catch (e) {}

      indexSubjectData();
      store = loadStore();
      store.settings = { ...store.settings, ...sharedSettings };
      saveStore();

      session = null;
      lastResultData = null;
      bankFilter = 'all';
      bankQuery = '';
      bankLimit = 40;
      handbookSectionFilter = 'all';
      handbookQuery = '';
      fcSource = window.SUBJECT_CHEATSHEETS && window.SUBJECT_CHEATSHEETS[currentSubject.id] ? 'cheatsheet' : 'all';
      if (els.bankSearchInput) {
        els.bankSearchInput.value = '';
        els.btnClearSearch.classList.add('hidden');
      }
      if (els.handbookSearchInput) {
        els.handbookSearchInput.value = '';
        els.btnClearHandbookSearch.classList.add('hidden');
      }

      examConfig.chapters = DATA.chapters.map((c) => c.chapter);
      examConfig.count = Math.min(40, ALL_QUESTIONS.length);
      applySettings();
    }

    switchView('home');
  }

  // ---- DOM Helpers ----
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
    musicUrlForm: $('musicUrlForm'),
    musicUrlInput: $('musicUrlInput'),
    musicHistory: $('musicHistory'),
    musicControls: $('musicControls'),
    btnMusicMinimize: $('btnMusicMinimize'),
    btnMusicStop: $('btnMusicStop'),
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

    // Views
    viewSubjects: $('viewSubjects'),
    viewHome: $('viewHome'),
    viewExamSetup: $('viewExamSetup'),
    viewQuiz: $('viewQuiz'),
    viewResult: $('viewResult'),
    viewBank: $('viewBank'),
    viewHandbook: $('viewHandbook'),

    // Subjects Landing
    subjectsHeroSub: $('subjectsHeroSub'),
    subjectList: $('subjectList'),

    // Home (Subject Detail)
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
    chapterList: $('chapterList'),
    legalCardTitle: $('legalCardTitle'),
    legalList: $('legalList'),

    // Exam setup
    examCountGroup: $('examCountGroup'),
    examTimeGroup: $('examTimeGroup'),
    examModeGroup: $('examModeGroup'),
    examTagGroup: $('examTagGroup'),
    examChapterChecks: $('examChapterChecks'),
    chkShuffleOptions: $('chkShuffleOptions'),
    btnStartExam: $('btnStartExam'),
    examHistoryList: $('examHistoryList'),

    // Quiz
    quizCounter: $('quizCounter'),
    quizTags: $('quizTags'),
    questionStage: $('questionStage'),
    questionCard: $('questionCard'),
    qChapterLabel: $('qChapterLabel'),
    qText: $('qText'),
    optionsList: $('optionsList'),
    pcExpPlaceholder: $('pcExpPlaceholder'),
    pcExpPhText: $('pcExpPhText'),
    explanationBox: $('explanationBox'),
    expHeader: $('expHeader'),
    expBadge: $('expBadge'),
    expCorrectAns: $('expCorrectAns'),
    lawUpdateAlert: $('lawUpdateAlert'),
    lawUpdateText: $('lawUpdateText'),
    expBody: $('expBody'),
    expRef: $('expRef'),
    expRefText: $('expRefText'),
    btnPrevQ: $('btnPrevQ'),
    btnOpenMap: $('btnOpenMap'),
    qbarMapLabel: $('qbarMapLabel'),
    btnBookmarkQ: $('btnBookmarkQ'),
    btnNextQ: $('btnNextQ'),
    btnNextLabel: $('btnNextLabel'),

    // Result
    resultEmoji: $('resultEmoji'),
    resultTitle: $('resultTitle'),
    resultScoreBig: $('resultScoreBig'),
    resultSub: $('resultSub'),
    resCorrect: $('resCorrect'),
    resWrong: $('resWrong'),
    resSkip: $('resSkip'),
    btnReviewAll: $('btnReviewAll'),
    btnReviewWrong: $('btnReviewWrong'),
    resultChapterBreakdown: $('resultChapterBreakdown'),
    btnBackHomeResult: $('btnBackHomeResult'),

    // Bank
    bankSearchInput: $('bankSearchInput'),
    btnClearSearch: $('btnClearSearch'),
    bankFilterBar: $('bankFilterBar'),
    bankResultCount: $('bankResultCount'),
    btnToggleShowAllAns: $('btnToggleShowAllAns'),
    bankList: $('bankList'),

    // Handbook & Flashcard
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
    fcStage: $('fcStage'),
    fcCard: $('fcCard'),
    fcFrontTag: $('fcFrontTag'),
    fcFrontText: $('fcFrontText'),
    fcBackLabel: $('fcBackLabel'),
    fcBackAnswer: $('fcBackAnswer'),
    fcBackNote: $('fcBackNote'),
    btnFcPrev: $('btnFcPrev'),
    btnFcUnknown: $('btnFcUnknown'),
    btnFcKnown: $('btnFcKnown'),
    btnFcNext: $('btnFcNext'),

    // Sheets & Calc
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
    toast: $('toast'),
  };

  // ---- Utilities ----
  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function removeDiacritics(str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase();
  }

  function shuffleArray(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function canShuffleOptions(q) {
    const joined = Object.values(q.options).join(' ').toLowerCase();
    const lockedPatterns = [
      'tất cả đều',
      'tất cả các',
      'không có câu nào',
      'cả a và',
      'cả a, b',
      'a, b và c',
      'a, b, c',
      'a và b đều',
      'cả 3',
      'cả ba',
      'phương án trên',
      'đáp án trên',
    ];
    return !lockedPatterns.some((p) => joined.includes(p));
  }

  function haptic(pattern) {
    if (store.settings.haptic && navigator.vibrate) {
      try {
        navigator.vibrate(pattern);
      } catch (e) {}
    }
  }

  let toastTimer = null;
  function showToast(msg, ms = 2200) {
    els.toast.textContent = msg;
    els.toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.classList.add('hidden');
    }, ms);
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  // ---- Apply Settings ----
  function applySettings() {
    const {
      theme,
      font,
      instantFeedback,
      autoScrollExp,
      autoAdvance,
      practiceShuffle,
      practiceUnseen,
      haptic: useHaptic,
    } = store.settings;
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-font', font);
    els.metaThemeColor.setAttribute('content', theme === 'dark' ? '#0b1120' : '#1d4ed8');

    els.fontSizeSeg.querySelectorAll('button').forEach((b) => {
      b.classList.toggle('active', b.dataset.font === font);
    });
    els.setInstantFeedback.checked = instantFeedback;
    els.setAutoScrollExp.checked = autoScrollExp;
    if (els.setAutoAdvance) els.setAutoAdvance.checked = Boolean(autoAdvance);
    els.setHaptic.checked = useHaptic;
    if (els.togglePracticeShuffle) {
      els.togglePracticeShuffle.setAttribute('aria-pressed', String(Boolean(practiceShuffle)));
    }
    if (els.togglePracticeUnseen) {
      els.togglePracticeUnseen.setAttribute('aria-pressed', String(Boolean(practiceUnseen)));
    }
  }

  // ---- Navigation ----
  function switchView(viewName) {
    currentView = viewName;
    [
      els.viewSubjects,
      els.viewHome,
      els.viewExamSetup,
      els.viewQuiz,
      els.viewResult,
      els.viewBank,
      els.viewHandbook,
    ].forEach((v) => v && v.classList.remove('active'));

    const isSubjects = viewName === 'subjects';
    const isQuiz = viewName === 'quiz';
    const isResult = viewName === 'result';

    if (els.appShell) {
      els.appShell.classList.toggle('in-quiz', isQuiz);
    }

    els.btnBack.classList.toggle(
      'hidden',
      isSubjects || viewName === 'examSetup' || viewName === 'bank' || viewName === 'handbook'
    );
    els.bottomNav.classList.toggle('hidden', isQuiz || isResult);
    if (els.pcSidebar) {
      els.pcSidebar.classList.toggle('hidden', isQuiz || isResult);
    }
    els.quizBottomBar.classList.toggle('hidden', !isQuiz);
    els.quizProgressTrack.classList.toggle('hidden', !isQuiz);
    if (els.btnQuizCalc) els.btnQuizCalc.classList.toggle('hidden', !isQuiz);
    if (!isQuiz) {
      els.examTimer.classList.add('hidden');
      stopExamTimer();
      clearTimeout(autoAdvanceTimer);
    }

    if (viewName === 'subjects') {
      els.viewSubjects.classList.add('active');
      setHeaderTitle('Ôn Thi Trắc Nghiệm', `${SUBJECTS.length} môn học`);
      renderSubjects();
    } else if (viewName === 'home') {
      els.viewHome.classList.add('active');
      setHeaderTitle(currentSubject.headerTitle, currentSubject.headerBadge);
      renderHome();
    } else if (viewName === 'examSetup') {
      els.viewExamSetup.classList.add('active');
      setHeaderTitle('Thi Thử Tính Giờ', currentSubject.label);
      renderExamSetup();
    } else if (viewName === 'quiz') {
      els.viewQuiz.classList.add('active');
    } else if (viewName === 'result') {
      els.viewResult.classList.add('active');
      setHeaderTitle('Kết Quả Bài Thi', '');
    } else if (viewName === 'bank') {
      els.viewBank.classList.add('active');
      setHeaderTitle('Tra Cứu Câu Hỏi', `${ALL_QUESTIONS.length} câu`);
      renderBankFilters();
      renderBank();
    } else if (viewName === 'handbook') {
      els.viewHandbook.classList.add('active');
      setHeaderTitle('Sổ Tay & Flashcard', currentSubject.label);
      renderHandbookView();
    }

    els.bottomNav.querySelectorAll('.nav-item').forEach((item) => {
      const tab = item.dataset.tab;
      const active =
        (tab === 'subjects' && viewName === 'subjects') ||
        (tab === 'home' && viewName === 'home') ||
        (tab === 'exam' && viewName === 'examSetup') ||
        (tab === 'handbook' && viewName === 'handbook') ||
        (tab === 'bank' && viewName === 'bank');
      item.classList.toggle('active', active);
    });
    if (els.pcNav) {
      els.pcNav.querySelectorAll('.pc-nav-item').forEach((item) => {
        const tab = item.dataset.tab;
        const active =
          (tab === 'subjects' && viewName === 'subjects') ||
          (tab === 'home' && viewName === 'home') ||
          (tab === 'exam' && viewName === 'examSetup') ||
          (tab === 'handbook' && viewName === 'handbook') ||
          (tab === 'bank' && viewName === 'bank');
        item.classList.toggle('active', active);
      });
    }
    renderPcSidebarSubjects();

    if (els.mainContent) els.mainContent.scrollTop = 0;
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  // ---- SUBJECTS LANDING RENDERING ----
  function renderSubjects() {
    const totalAll = SUBJECTS.reduce(
      (sum, s) => sum + s.data.chapters.reduce((cs, c) => cs + c.questions.length, 0),
      0
    );
    if (els.subjectsHeroSub) {
      els.subjectsHeroSub.textContent = `${SUBJECTS.length} môn học • Tổng ${totalAll} câu hỏi • Đầy đủ chế độ ôn tập, thi thử & tra cứu`;
    }

    els.subjectList.innerHTML = SUBJECTS.map((s) => {
      const chCount = s.data.chapters.length;
      const qCount = s.data.chapters.reduce((sum, c) => sum + c.questions.length, 0);
      const sStore = s.id === currentSubject.id ? store : loadStore(s.storageKey);
      const doneIds = Object.keys(sStore.progress || {});
      const doneCount = doneIds.length;

      let totalCorrect = 0;
      let totalAttempts = 0;
      doneIds.forEach((id) => {
        totalCorrect += sStore.progress[id].correct || 0;
        totalAttempts += (sStore.progress[id].correct || 0) + (sStore.progress[id].wrong || 0);
      });

      const pct = qCount ? Math.round((doneCount / qCount) * 100) : 0;
      const acc = totalAttempts ? Math.round((totalCorrect / totalAttempts) * 100) : 0;
      const hasResume = Boolean(sStore.activeSession && sStore.activeSession.items && sStore.activeSession.items.length);

      return `
        <button class="subject-card" data-subject="${s.id}">
          <div class="subject-card-top">
            <div class="subject-icon-box">${s.icon}</div>
            <div class="subject-card-info">
              <div class="subject-card-title">${escapeHtml(s.data.meta.title || s.label)}</div>
              <div class="subject-card-sub">
                <span>${qCount} câu</span>
                <span>•</span>
                <span>${chCount} ${(s.id === 'thue' || s.id === 'tttc') ? 'chương' : 'phần'}</span>
                ${hasResume ? '<span class="subject-resume-pill">▶ Đang làm dở</span>' : ''}
              </div>
            </div>
            <svg class="subject-card-arrow" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M9 18l6-6-6-6"/></svg>
          </div>
          <div class="subject-card-footer">
            <div class="subject-card-stats">
              <span>Đã học: ${doneCount}/${qCount}${totalAttempts ? ` • Đúng ${acc}%` : ''}</span>
              <span>${pct}%</span>
            </div>
            <div class="ch-bar-track">
              <div class="ch-bar-fill" style="width:${pct}%"></div>
            </div>
          </div>
        </button>
      `;
    }).join('');
  }

  function setHeaderTitle(title, badge) {
    els.topBarTitle.innerHTML =
      `<span class="brand-title">${escapeHtml(title)}</span>` +
      (badge ? `<span class="brand-badge">${escapeHtml(badge)}</span>` : '');
  }

  // ---- HOME RENDERING ----
  function renderHome() {
    els.heroPill.textContent = currentSubject.heroPill;
    els.heroTitle.textContent = currentSubject.heroTitle;
    els.heroSub.textContent = currentSubject.heroSub;
    els.legalCardTitle.textContent = currentSubject.legalTitle;

    const total = ALL_QUESTIONS.length;
    els.btnPracticeAll.textContent = `Làm cả ${total} câu →`;
    const doneIds = Object.keys(store.progress);
    const doneCount = doneIds.length;

    let totalCorrect = 0;
    let totalAttempts = 0;
    doneIds.forEach((id) => {
      totalCorrect += store.progress[id].correct || 0;
      totalAttempts += (store.progress[id].correct || 0) + (store.progress[id].wrong || 0);
    });

    const pct = total ? Math.round((doneCount / total) * 100) : 0;
    const acc = totalAttempts ? Math.round((totalCorrect / totalAttempts) * 100) : 0;

    // Progress Ring
    const circumference = 2 * Math.PI * 33;
    els.homeRingFill.style.strokeDashoffset = circumference * (1 - pct / 100);
    els.homePercent.textContent = `${pct}%`;

    els.statDone.textContent = `${doneCount}/${total}`;
    els.statAccuracy.textContent = `${acc}%`;
    els.statWrong.textContent = `${store.wrongIds.length}`;
    els.statSaved.textContent = `${store.bookmarks.length}`;

    // Quick cards counts
    const hasLawUpdated = (DATA.meta.lawUpdatedCount || 0) > 0;
    const hasCore = subjectHasCore();
    const coreCount = hasCore ? ALL_QUESTIONS.filter((q) => q.isCore).length : 0;
    els.qaLawUpdated.classList.toggle('hidden', !hasLawUpdated);
    els.qaPracticeAllQuick.classList.toggle('hidden', hasLawUpdated);
    if (hasLawUpdated) {
      els.qaLawCount.textContent = `${DATA.meta.lawUpdatedCount} câu đổi theo luật mới`;
    } else if (hasCore) {
      els.qaPracticeAllQuick.querySelector('.quick-icon').textContent = '🎯';
      els.qaPracticeAllQuick.querySelector('strong').textContent = 'Trọng tâm 9+';
      els.qaPracticeAllCount.textContent = `${coreCount} câu cốt lõi hay thi`;
    } else {
      els.qaPracticeAllQuick.querySelector('.quick-icon').textContent = '📚';
      els.qaPracticeAllQuick.querySelector('strong').textContent = 'Ôn toàn bộ đề';
      els.qaPracticeAllCount.textContent = `Làm toàn bộ ${total} câu`;
    }
    els.qaWrongCount.textContent = store.wrongIds.length
      ? `${store.wrongIds.length} câu cần ôn lại`
      : 'Chưa có câu sai nào';
    els.qaBookmarkCount.textContent = store.bookmarks.length
      ? `${store.bookmarks.length} câu đã lưu`
      : 'Chưa đánh dấu câu nào';

    // Resume Banner
    if (store.activeSession && store.activeSession.items && store.activeSession.items.length) {
      const s = store.activeSession;
      const answeredCount = Object.keys(s.answers || {}).length;
      els.resumeText.textContent = `Tiếp tục: ${s.title} (${answeredCount}/${s.items.length} câu)`;
      els.btnResumeSession.classList.remove('hidden');
    } else {
      els.btnResumeSession.classList.add('hidden');
    }

    // Chapters list
    els.chapterList.innerHTML = DATA.chapters
      .map((ch) => {
        const qCount = ch.questions.length;
        const chDone = ch.questions.filter((q) => store.progress[q.id]).length;
        const chRight = ch.questions.filter(
          (q) => store.progress[q.id] && store.progress[q.id].last === 'correct'
        ).length;
        const chLaw = ch.questions.filter((q) => q.lawUpdated).length;
        const chCore = ch.questions.filter((q) => q.isCore).length;
        const chPct = qCount ? Math.round((chDone / qCount) * 100) : 0;

        return `
          <button class="chapter-card" data-chapter="${ch.chapter}">
            <div class="ch-top">
              <div class="ch-num-badge">C${ch.chapter}</div>
              <div class="ch-info">
                <div class="ch-title">Chương ${ch.chapter}: ${escapeHtml(ch.title)}</div>
                <div class="ch-meta">
                  <span>${qCount} câu</span>
                  <span>•</span>
                  <span>Đã làm ${chDone}/${qCount}${chDone ? ` (${chRight} đúng)` : ''}</span>
                  ${chLaw ? `<span class="ch-law-pill">⚡ ${chLaw} luật mới</span>` : ''}
                  ${chCore ? `<span class="ch-core-pill">🎯 ${chCore} trọng tâm</span>` : ''}
                </div>
              </div>
            </div>
            <div class="ch-bar-row">
              <div class="ch-bar-track">
                <div class="ch-bar-fill" style="width:${chPct}%"></div>
              </div>
              <span class="ch-bar-pct">${chPct}%</span>
            </div>
          </button>
        `;
      })
      .join('');

    // Legal list
    els.legalList.innerHTML = DATA.meta.laws.map((l) => `<li>${escapeHtml(l)}</li>`).join('');

    renderWeaknessCard();
  }

  function renderWeaknessCard() {
    if (!els.weaknessCard) return;
    let weakestCh = null;
    let lowestAcc = 101;
    let mostWrongCount = 0;

    DATA.chapters.forEach((ch) => {
      let chCorrect = 0;
      let chAttempts = 0;
      let chWrongCurrent = 0;
      ch.questions.forEach((q) => {
        const p = store.progress[q.id];
        if (!p) return;
        chCorrect += p.correct || 0;
        chAttempts += (p.correct || 0) + (p.wrong || 0);
        if (p.last === 'wrong') chWrongCurrent += 1;
      });
      if (chAttempts > 0) {
        const acc = Math.round((chCorrect / chAttempts) * 100);
        if (acc < lowestAcc || (acc === lowestAcc && chWrongCurrent > mostWrongCount)) {
          lowestAcc = acc;
          mostWrongCount = chWrongCurrent;
          weakestCh = { ch, acc, chWrongCurrent };
        }
      }
    });

    const repeatWrongIds = Object.keys(store.progress).filter(
      (id) => (store.progress[id].wrong || 0) >= 2 && QUESTION_MAP[id]
    );

    if ((!weakestCh || (weakestCh.acc === 100 && !repeatWrongIds.length)) && !store.wrongIds.length) {
      els.weaknessCard.classList.add('hidden');
      return;
    }

    const actions = [];
    if (weakestCh && weakestCh.acc < 100) {
      actions.push(
        `<button type="button" class="weak-action-btn" id="btnPracticeWeakCh" data-ch="${weakestCh.ch.chapter}">🎯 Luyện Ch.${weakestCh.ch.chapter}: ${escapeHtml(weakestCh.ch.shortTitle)} (${weakestCh.acc}% đúng)</button>`
      );
    }
    if (repeatWrongIds.length) {
      actions.push(
        `<button type="button" class="weak-action-btn danger" id="btnPracticeRepeatWrong">🔥 Top ${repeatWrongIds.length} câu sai nhiều lần</button>`
      );
    }

    if (!actions.length) {
      els.weaknessCard.classList.add('hidden');
      return;
    }

    els.weaknessSub.textContent = weakestCh ? `Ch.${weakestCh.ch.chapter} đang cần củng cố` : 'Gợi ý ôn tập';
    els.weaknessActions.innerHTML = actions.join('');
    els.weaknessCard.classList.remove('hidden');
  }

  function preparePracticeQuestions(questions) {
    let pool = questions.slice();
    if (store.settings.practiceUnseen) {
      pool = pool.filter((q) => !(store.progress[q.id] && store.progress[q.id].last === 'correct'));
      if (!pool.length) {
        showToast('🎉 Bạn đã trả lời đúng hết các câu trong mục này!');
        return null;
      }
    }
    const shouldShuffle = Boolean(store.settings.practiceShuffle);
    if (shouldShuffle) {
      pool = shuffleArray(pool);
    }
    return { questions: pool, shuffleOptions: shouldShuffle };
  }

  // ---- EXAM SETUP RENDERING ----
  function renderExamSetup() {
    const hasCore = subjectHasCore();
    const coreChip = $('examCoreChip');
    if (coreChip && els.examTagGroup) {
      coreChip.classList.toggle('hidden', !hasCore);
      els.examTagGroup.classList.toggle('chip-group-4', hasCore);
      els.examTagGroup.classList.toggle('chip-group-3', !hasCore);
      if (!hasCore && examConfig.tag === 'core') {
        examConfig.tag = 'all';
      }
      els.examTagGroup.querySelectorAll('.chip').forEach((c) => {
        c.classList.toggle('active', c.dataset.value === examConfig.tag);
      });
    }
    els.examChapterChecks.innerHTML = DATA.chapters
      .map((ch) => {
        const checked = examConfig.chapters.includes(ch.chapter) ? 'checked' : '';
        return `
          <label class="ch-check-item">
            <input type="checkbox" value="${ch.chapter}" ${checked} />
            <span>Chương ${ch.chapter}: ${escapeHtml(ch.shortTitle)}</span>
            <small>${ch.questions.length} câu</small>
          </label>
        `;
      })
      .join('');

    els.chkShuffleOptions.checked = examConfig.shuffleOptions;

    if (!store.examHistory.length) {
      els.examHistoryList.innerHTML =
        '<div class="empty-state">Bạn chưa có bài thi thử nào. Hãy tạo đề và thử sức ngay!</div>';
    } else {
      els.examHistoryList.innerHTML = store.examHistory
        .slice(0, 8)
        .map((h) => {
          const d = new Date(h.date);
          const dateStr = `${d.getDate()}/${d.getMonth() + 1} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
          return `
            <div class="history-item">
              <div>
                <strong>${escapeHtml(h.title || 'Đề thi thử')}</strong>
                <div style="font-size:0.78rem;color:var(--text-muted)">
                  ${dateStr} • Đúng ${h.correct}/${h.total} câu • ${formatTime(h.durationSec)}
                </div>
              </div>
              <div class="hist-score">${h.score10} đ</div>
            </div>
          `;
        })
        .join('');
    }
  }

  // ---- QUIZ ENGINE ----
  function buildSessionItems(questions, shouldShuffleOpts) {
    return questions.map((q) => {
      let optOrder = ['A', 'B', 'C', 'D'];
      if (shouldShuffleOpts && canShuffleOptions(q)) {
        optOrder = shuffleArray(optOrder);
      }
      return {
        id: q.id,
        optOrder, // displayed index 0..3 maps to original letter optOrder[i]
      };
    });
  }

  function startSession({ mode, title, questions, durationSec = 0, shuffleOptions = false, reviewOnly = false }) {
    if (!questions.length) {
      showToast('Không có câu hỏi nào trong danh sách này!');
      return;
    }

    session = {
      mode, // 'practice' | 'exam' | 'review'
      title,
      items: buildSessionItems(questions, shuffleOptions),
      index: 0,
      answers: {}, // qid -> originalLetter ('A'|'B'|'C'|'D')
      startedAt: Date.now(),
      durationSec,
      remainingSec: durationSec,
      submitted: reviewOnly,
    };

    if (mode !== 'review') {
      store.activeSession = session;
      saveStore();
    }

    enterQuizView();
  }

  function resumeSavedSession() {
    if (!store.activeSession) return;
    session = store.activeSession;
    enterQuizView();
  }

  function enterQuizView() {
    switchView('quiz');
    setHeaderTitle(session.title, session.mode === 'exam' && !session.submitted ? 'Thi thử' : '');

    if (session.mode === 'exam' && !session.submitted && session.durationSec > 0) {
      startExamTimer();
    } else {
      els.examTimer.classList.add('hidden');
    }

    renderCurrentQuestion();
  }

  function startExamTimer() {
    stopExamTimer();
    els.examTimer.classList.remove('hidden');
    updateTimerDisplay();
    examTimerInterval = setInterval(() => {
      if (!session || session.submitted) {
        stopExamTimer();
        return;
      }
      session.remainingSec -= 1;
      updateTimerDisplay();
      if (session.remainingSec % 5 === 0) {
        store.activeSession = session;
        saveStore();
      }
      if (session.remainingSec <= 0) {
        stopExamTimer();
        showToast('⏰ Đã hết thời gian làm bài! Hệ thống tự động nộp bài.');
        submitSession();
      }
    }, 1000);
  }

  function stopExamTimer() {
    if (examTimerInterval) {
      clearInterval(examTimerInterval);
      examTimerInterval = null;
    }
  }

  function updateTimerDisplay() {
    els.examTimerText.textContent = formatTime(session.remainingSec);
    els.examTimer.classList.toggle('urgent', session.remainingSec <= 120);
  }

  function renderOptionReasonsHtml(q, optOrder, userAns) {
    const reasons = q && q.optionReasons;
    if (!reasons || typeof reasons !== 'object') {
      return escapeHtml((q && q.explanation) || '');
    }
    const displayLetters = ['A', 'B', 'C', 'D'];
    const order = Array.isArray(optOrder) && optOrder.length ? optOrder : displayLetters;
    const summaryHtml = q.explanation
      ? `<div class="exp-summary">${escapeHtml(q.explanation)}</div>`
      : '';

    const itemsHtml = order
      .map((origLetter, idx) => {
        const dispLetter = displayLetters[idx] || origLetter;
        const isCorrect = origLetter === q.answer;
        const isUserPick = Boolean(userAns) && origLetter === userAns;
        const reasonText = reasons[origLetter] || '';
        if (!reasonText) return '';
        const pickTag = isUserPick
          ? `<span class="exp-reason-pick ${isCorrect ? 'is-right' : 'is-wrong'}">${isCorrect ? 'Bạn chọn' : 'Bạn chọn (sai)'}</span>`
          : '';
        return `
          <div class="exp-reason-item ${isCorrect ? 'is-right' : 'is-wrong'}${isUserPick && !isCorrect ? ' is-user-pick' : ''}">
            <div class="exp-reason-top">
              <span class="exp-reason-letter">${dispLetter}</span>
              <span class="exp-reason-badge">${isCorrect ? '✓ Đúng' : '✕ Sai'}</span>
              ${pickTag}
            </div>
            <p class="exp-reason-text">${escapeHtml(reasonText)}</p>
          </div>
        `;
      })
      .join('');

    if (!itemsHtml) {
      return escapeHtml(q.explanation || '');
    }
    return `${summaryHtml}<div class="exp-reasons-list">${itemsHtml}</div>`;
  }

  function renderCurrentQuestion() {
    if (!session) return;
    const item = session.items[session.index];
    const q = QUESTION_MAP[item.id];
    const total = session.items.length;
    const userAns = session.answers[q.id];

    const showFeedback =
      session.submitted ||
      (session.mode === 'practice' && store.settings.instantFeedback && Boolean(userAns));

    // Top progress & counter
    const pct = ((session.index + 1) / total) * 100;
    els.quizProgressFill.style.width = `${pct}%`;
    els.quizCounter.textContent = `Câu ${session.index + 1} / ${total}`;
    els.qbarMapLabel.textContent = `${session.index + 1}/${total}`;

    // Tags
    const tags = [];
    const cat = getQuestionCategory(q);
    if (q.isCore) {
      tags.push('<span class="q-tag q-tag-core">🎯 Trọng tâm 9+</span>');
    }
    if (q.lawUpdated) {
      tags.push('<span class="q-tag q-tag-law">⚡ Cập nhật luật mới</span>');
    }
    if (cat.isFormula) {
      tags.push('<span class="q-tag q-tag-formula">🧮 Tính toán</span>');
    }
    if (cat.isTrap) {
      tags.push('<span class="q-tag q-tag-trap">⚠️ Bẫy / So sánh</span>');
    }
    if (session.mode === 'review') {
      tags.push('<span class="q-tag q-tag-mode">Chế độ xem lại</span>');
    }
    els.quizTags.innerHTML = tags.join('');

    // Question header & text
    const chObj = CHAPTER_MAP[q.chapter];
    els.qChapterLabel.textContent = `Chương ${q.chapter}: ${chObj.shortTitle} • Câu ${q.num}`;
    els.qText.textContent = q.question;

    // Options
    const displayLetters = ['A', 'B', 'C', 'D'];
    els.optionsList.innerHTML = item.optOrder
      .map((origLetter, idx) => {
        const dispLetter = displayLetters[idx];
        const optText = q.options[origLetter];
        const isSelected = userAns === origLetter;
        const isCorrect = q.answer === origLetter;

        let cls = 'option-btn';
        if (showFeedback) {
          if (isCorrect) cls += ' correct';
          else if (isSelected && !isCorrect) cls += ' wrong';
          else cls += ' dimmed';
        } else if (isSelected) {
          cls += ' selected';
        }

        const disabled = session.submitted || (showFeedback && session.mode === 'practice') ? 'disabled' : '';
        return `
          <button class="${cls}" data-orig="${origLetter}" ${disabled}>
            <span class="option-letter">${dispLetter}</span>
            <span class="option-content">${escapeHtml(optText)}</span>
          </button>
        `;
      })
      .join('');

    // Explanation
    if (showFeedback) {
      const isRight = userAns === q.answer;
      const correctDispIdx = item.optOrder.indexOf(q.answer);
      const correctDispLetter = displayLetters[correctDispIdx] || q.answer;

      if (els.pcExpPlaceholder) els.pcExpPlaceholder.classList.add('hidden');
      els.explanationBox.classList.remove('hidden');
      if (!userAns) {
        els.expBadge.textContent = 'Chưa trả lời';
        els.expBadge.className = 'exp-badge bad';
      } else if (isRight) {
        els.expBadge.textContent = '✓ Chính xác';
        els.expBadge.className = 'exp-badge ok';
      } else {
        els.expBadge.textContent = '✕ Chưa chính xác';
        els.expBadge.className = 'exp-badge bad';
      }
      els.expCorrectAns.textContent = `Đáp án đúng: ${correctDispLetter}`;

      if (q.lawUpdated && q.lawNote) {
        els.lawUpdateAlert.classList.remove('hidden');
        els.lawUpdateText.textContent = q.lawNote;
      } else {
        els.lawUpdateAlert.classList.add('hidden');
      }

      els.expBody.innerHTML = renderOptionReasonsHtml(q, item.optOrder, userAns);

      if (q.legalRef) {
        els.expRef.classList.remove('hidden');
        els.expRefText.textContent = q.legalRef;
      } else {
        els.expRef.classList.add('hidden');
      }
    } else {
      els.explanationBox.classList.add('hidden');
      if (els.pcExpPlaceholder) {
        els.pcExpPlaceholder.classList.remove('hidden');
        if (els.pcExpPhText) {
          els.pcExpPhText.textContent =
            session.mode === 'exam'
              ? 'Chế độ Thi thử: đáp án đúng, phân tích từng phương án và dẫn chứng sẽ hiển thị sau khi bạn nộp bài.'
              : 'Chọn một phương án bên trái để xem phân tích đúng/sai từng lựa chọn và dẫn chứng.';
        }
      }
    }

    // Bottom bar states
    els.btnPrevQ.disabled = session.index === 0;
    const isLast = session.index === total - 1;
    if (isLast && !session.submitted) {
      els.btnNextLabel.textContent = session.mode === 'exam' ? 'Nộp bài' : 'Kết thúc';
    } else if (isLast && session.submitted) {
      els.btnNextLabel.textContent = 'Kết quả';
    } else {
      els.btnNextLabel.textContent = 'Tiếp';
    }

    // Bookmark button
    const isSaved = store.bookmarks.includes(q.id);
    els.btnBookmarkQ.classList.toggle('bookmarked', isSaved);

    // Sync PC live side map
    renderPcLiveMap();
  }

  function selectOption(origLetter) {
    if (!session || session.submitted) return;
    const item = session.items[session.index];
    const q = QUESTION_MAP[item.id];

    // If instant feedback practice and already answered, ignore
    if (session.mode === 'practice' && store.settings.instantFeedback && session.answers[q.id]) {
      return;
    }

    session.answers[q.id] = origLetter;
    const isRight = origLetter === q.answer;

    if (session.mode === 'practice' && store.settings.instantFeedback) {
      recordAnswerProgress(q.id, isRight);
      haptic(isRight ? 18 : [35, 35, 35]);
    } else {
      haptic(12);
    }

    store.activeSession = session;
    saveStore();
    renderCurrentQuestion();

    if (
      window.innerWidth < 960 &&
      session.mode === 'practice' &&
      store.settings.instantFeedback &&
      store.settings.autoScrollExp
    ) {
      setTimeout(() => {
        els.explanationBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 60);
    }

    clearTimeout(autoAdvanceTimer);
    if (store.settings.autoAdvance && session.index < session.items.length - 1) {
      const shouldInstantExam = session.mode === 'exam' || !store.settings.instantFeedback;
      if (shouldInstantExam) {
        autoAdvanceTimer = setTimeout(() => goQuestion(session.index + 1), 320);
      } else if (isRight) {
        autoAdvanceTimer = setTimeout(() => goQuestion(session.index + 1), 1150);
      }
    }
  }

  function recordAnswerProgress(qid, isRight) {
    if (!store.progress[qid]) {
      store.progress[qid] = { correct: 0, wrong: 0, last: '' };
    }
    if (isRight) {
      store.progress[qid].correct += 1;
      store.progress[qid].last = 'correct';
      store.wrongIds = store.wrongIds.filter((id) => id !== qid);
    } else {
      store.progress[qid].wrong += 1;
      store.progress[qid].last = 'wrong';
      if (!store.wrongIds.includes(qid)) {
        store.wrongIds.push(qid);
      }
    }
  }

  function goQuestion(newIdx) {
    if (!session) return;
    clearTimeout(autoAdvanceTimer);
    if (newIdx < 0 || newIdx >= session.items.length) return;
    session.index = newIdx;
    if (session.mode !== 'review') {
      store.activeSession = session;
      saveStore();
    }
    renderCurrentQuestion();
    const mainCol = els.questionCard && els.questionCard.closest('.quiz-pc-main');
    if (mainCol) mainCol.scrollTop = 0;
    const expCol = els.explanationBox && els.explanationBox.closest('.quiz-pc-exp-col');
    if (expCol) expCol.scrollTop = 0;
    if (window.innerWidth < 960) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function handleNextClick() {
    if (!session) return;
    const isLast = session.index === session.items.length - 1;
    if (!isLast) {
      goQuestion(session.index + 1);
      return;
    }
    if (session.submitted) {
      showResultView(lastResultData);
      return;
    }
    if (session.mode === 'exam') {
      const unanswered = session.items.length - Object.keys(session.answers).length;
      if (unanswered > 0) {
        if (!confirm(`Bạn còn ${unanswered} câu chưa trả lời. Xác nhận nộp bài?`)) return;
      }
    }
    submitSession();
  }

  function submitSession() {
    if (!session) return;
    stopExamTimer();
    session.submitted = true;

    const elapsedSec =
      session.mode === 'exam' && session.durationSec > 0
        ? Math.max(1, session.durationSec - session.remainingSec)
        : Math.max(1, Math.round((Date.now() - session.startedAt) / 1000));

    let correct = 0;
    let wrong = 0;
    let skip = 0;
    const chStats = {};

    session.items.forEach((item) => {
      const q = QUESTION_MAP[item.id];
      const ans = session.answers[q.id];
      if (!chStats[q.chapter]) {
        chStats[q.chapter] = { chapter: q.chapter, total: 0, correct: 0 };
      }
      chStats[q.chapter].total += 1;

      if (!ans) {
        skip += 1;
      } else if (ans === q.answer) {
        correct += 1;
        chStats[q.chapter].correct += 1;
        if (session.mode === 'exam' || !store.settings.instantFeedback) {
          recordAnswerProgress(q.id, true);
        }
      } else {
        wrong += 1;
        if (session.mode === 'exam' || !store.settings.instantFeedback) {
          recordAnswerProgress(q.id, false);
        }
      }
    });

    const total = session.items.length;
    const score10 = ((correct / total) * 10).toFixed(2).replace(/\.00$/, '');

    if (session.mode === 'exam') {
      store.examHistory.unshift({
        date: Date.now(),
        title: session.title,
        score10,
        correct,
        total,
        durationSec: elapsedSec,
      });
      store.examHistory = store.examHistory.slice(0, 20);
    }

    store.activeSession = null;
    saveStore();

    lastResultData = {
      sessionSnapshot: session,
      correct,
      wrong,
      skip,
      total,
      score10,
      durationSec: elapsedSec,
      chStats: Object.values(chStats).sort((a, b) => a.chapter - b.chapter),
    };

    showResultView(lastResultData);
  }

  function showResultView(res) {
    if (!res) {
      switchView('home');
      return;
    }
    switchView('result');
    const ratio = res.correct / res.total;
    if (ratio >= 0.85) {
      els.resultEmoji.textContent = '🏆';
      els.resultTitle.textContent = 'Xuất sắc! Nắm rất vững kiến thức';
    } else if (ratio >= 0.65) {
      els.resultEmoji.textContent = '👏';
      els.resultTitle.textContent = 'Khá tốt! Cố thêm chút nữa';
    } else {
      els.resultEmoji.textContent = '📚';
      els.resultTitle.textContent = 'Cần ôn kỹ lại các câu sai nhé';
    }

    els.resultScoreBig.textContent = `${res.score10} / 10`;
    els.resultSub.textContent = `Đúng ${res.correct} / ${res.total} câu • Thời gian: ${formatTime(res.durationSec)}`;
    els.resCorrect.textContent = res.correct;
    els.resWrong.textContent = res.wrong;
    els.resSkip.textContent = res.skip;

    els.btnReviewWrong.classList.toggle('hidden', res.wrong + res.skip === 0);

    els.resultChapterBreakdown.innerHTML = res.chStats
      .map((s) => {
        const pct = Math.round((s.correct / s.total) * 100);
        const ch = CHAPTER_MAP[s.chapter];
        return `
          <div class="bd-item">
            <div class="bd-head">
              <span>Ch.${s.chapter}: ${escapeHtml(ch.shortTitle)}</span>
              <span>${s.correct}/${s.total} (${pct}%)</span>
            </div>
            <div class="ch-bar-track">
              <div class="ch-bar-fill" style="width:${pct}%"></div>
            </div>
          </div>
        `;
      })
      .join('');
  }

  // ---- BOTTOM SHEETS (MAP & SETTINGS) ----
  function openSheet(sheetEl) {
    els.sheetBackdrop.classList.remove('hidden');
    sheetEl.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeAllSheets() {
    els.sheetBackdrop.classList.add('hidden');
    els.sheetMap.classList.add('hidden');
    els.sheetSettings.classList.add('hidden');
    if (els.sheetCalc) els.sheetCalc.classList.add('hidden');
    document.body.style.overflow = '';
  }

  function buildMapGridHtml() {
    if (!session) return '';
    const showFeedback = session.submitted || (session.mode === 'practice' && store.settings.instantFeedback);
    return session.items
      .map((item, idx) => {
        const q = QUESTION_MAP[item.id];
        const ans = session.answers[q.id];
        const cls = ['map-cell'];
        if (idx === session.index) cls.push('current');
        if (ans) {
          if (showFeedback) {
            cls.push(ans === q.answer ? 'correct' : 'wrong');
          } else {
            cls.push('answered');
          }
        }
        if (store.bookmarks.includes(q.id)) cls.push('saved');
        return `<button class="${cls.join(' ')}" data-idx="${idx}">${idx + 1}</button>`;
      })
      .join('');
  }

  function renderPcSidebarSubjects() {
    if (els.pcSideSubjectTitle) {
      els.pcSideSubjectTitle.textContent = `${currentSubject.icon} ${currentSubject.label}`;
    }
    if (els.pcQuickSubjects) {
      els.pcQuickSubjects.innerHTML = SUBJECTS.map(
        (s) => `
          <button type="button" class="pc-qsub-btn ${s.id === currentSubject.id ? 'active' : ''}" data-sub="${s.id}">
            <span>${s.icon}</span>
            <span>${escapeHtml(s.label)}</span>
          </button>
        `
      ).join('');
    }
  }

  function renderPcLiveMap() {
    if (!els.pcMapGrid || !session) return;
    const answered = Object.keys(session.answers).length;
    if (els.pcMapTitle) {
      els.pcMapTitle.textContent = `Bảng câu hỏi (${answered}/${session.items.length})`;
    }
    if (els.btnPcSubmitExam) {
      els.btnPcSubmitExam.classList.toggle('hidden', session.submitted);
      els.btnPcSubmitExam.textContent = session.mode === 'exam' ? 'Nộp bài' : 'Kết thúc';
    }
    els.pcMapGrid.innerHTML = buildMapGridHtml();
  }

  function openQuestionMap() {
    if (!session) return;
    const answered = Object.keys(session.answers).length;
    els.mapSheetTitle.textContent = `Danh sách câu hỏi (${answered}/${session.items.length})`;
    els.btnSubmitExamMap.classList.toggle('hidden', session.submitted);
    els.btnSubmitExamMap.textContent = session.mode === 'exam' ? 'Nộp bài' : 'Kết thúc';

    els.mapGrid.innerHTML = buildMapGridHtml();

    openSheet(els.sheetMap);
  }

  // ---- BANK / SEARCH VIEW ----
  function renderBankFilters() {
    const total = ALL_QUESTIONS.length;
    const hasLaw = (DATA.meta.lawUpdatedCount || 0) > 0;
    const hasCore = subjectHasCore();
    const coreCount = hasCore ? ALL_QUESTIONS.filter((q) => q.isCore).length : 0;
    const pills = [
      { key: 'all', label: `Tất cả (${total})` },
      ...(hasCore ? [{ key: 'core', label: `🎯 Trọng tâm (${coreCount})` }] : []),
      ...(hasLaw ? [{ key: 'law', label: `⚡ Luật mới (${DATA.meta.lawUpdatedCount})` }] : []),
      { key: 'formula', label: '🧮 Tính toán' },
      { key: 'trap', label: '⚠️ Bẫy & So sánh' },
      { key: 'wrong', label: '🔁 Hay sai' },
      { key: 'saved', label: '⭐ Đánh dấu' },
      ...DATA.chapters.map((ch) => ({
        key: `ch${ch.chapter}`,
        label: (currentSubject.id === 'thue' || currentSubject.id === 'tttc') ? `Ch.${ch.chapter}` : ch.shortTitle,
      })),
    ];

    if (!pills.some((p) => p.key === bankFilter)) {
      bankFilter = 'all';
    }

    els.bankFilterBar.innerHTML = pills
      .map(
        (p) =>
          `<button class="filter-pill ${p.key === bankFilter ? 'active' : ''}" data-filter="${p.key}">${escapeHtml(p.label)}</button>`
      )
      .join('');
  }

  function getFilteredBankQuestions() {
    const qNorm = removeDiacritics(bankQuery.trim());
    return ALL_QUESTIONS.filter((q) => {
      if (bankFilter === 'core' && !q.isCore) return false;
      if (bankFilter === 'law' && !q.lawUpdated) return false;
      if (bankFilter === 'formula' && !getQuestionCategory(q).isFormula) return false;
      if (bankFilter === 'trap' && !getQuestionCategory(q).isTrap) return false;
      if (bankFilter === 'wrong' && !store.wrongIds.includes(q.id)) return false;
      if (bankFilter === 'saved' && !store.bookmarks.includes(q.id)) return false;
      if (bankFilter.startsWith('ch')) {
        const chNum = Number(bankFilter.slice(2));
        if (q.chapter !== chNum) return false;
      }
      if (qNorm) {
        const hay = removeDiacritics(
          `${q.question} ${q.options.A} ${q.options.B} ${q.options.C} ${q.options.D} ${q.explanation} ${q.legalRef} ${q.lawNote}`
        );
        if (!hay.includes(qNorm)) return false;
      }
      return true;
    });
  }

  function renderBank() {
    const list = getFilteredBankQuestions();
    els.bankResultCount.textContent = `Tìm thấy ${list.length} câu hỏi`;
    els.btnToggleShowAllAns.textContent = bankShowAllAns ? 'Ẩn tất cả đáp án' : 'Hiện tất cả đáp án';

    if (!list.length) {
      els.bankList.innerHTML = '<div class="empty-state">Không tìm thấy câu hỏi phù hợp.</div>';
      return;
    }

    const slice = list.slice(0, bankLimit);
    let html = slice
      .map((q) => {
        const ch = CHAPTER_MAP[q.chapter];
        const optsHtml = ['A', 'B', 'C', 'D']
          .map((l) => {
            const isCorrect = bankShowAllAns && q.answer === l;
            return `<div class="bank-opt-row ${isCorrect ? 'is-correct' : ''}"><strong>${l}.</strong> ${escapeHtml(q.options[l])}</div>`;
          })
          .join('');

        return `
          <article class="bank-card" data-qid="${q.id}">
            <div class="bank-card-head">
              <span>Ch.${q.chapter}: ${escapeHtml(ch.shortTitle)} • Câu ${q.num}</span>
              ${q.isCore ? '<span class="ch-core-pill">🎯 Trọng tâm</span>' : ''}
              ${q.lawUpdated ? '<span class="ch-law-pill">⚡ Luật mới</span>' : ''}
            </div>
            <p class="bank-q-text">${escapeHtml(q.question)}</p>
            <div class="bank-opts">${optsHtml}</div>
            <button class="bank-toggle-btn" data-toggle-qid="${q.id}">
              ${bankShowAllAns ? '▲ Ẩn giải thích' : '▼ Xem đáp án & giải thích'}
            </button>
            <div class="bank-exp-wrap ${bankShowAllAns ? '' : 'hidden'}" id="bexp_${q.id}">
              <div style="margin-bottom:6px;font-weight:800;color:var(--success)">Đáp án đúng: ${q.answer}</div>
              ${
                q.lawUpdated && q.lawNote
                  ? `<div class="law-update-alert"><div class="law-alert-title">⚡ Cập nhật Luật 2025–2026</div><p>${escapeHtml(q.lawNote)}</p></div>`
                  : ''
              }
              <div>${renderOptionReasonsHtml(q, ['A', 'B', 'C', 'D'], null)}</div>
              ${
                q.legalRef
                  ? `<div class="exp-ref"><strong>Dẫn chứng / Căn cứ:</strong> ${escapeHtml(q.legalRef)}</div>`
                  : ''
              }
            </div>
          </article>
        `;
      })
      .join('');

    if (list.length > bankLimit) {
      html += `<button class="btn-outline btn-block" id="btnLoadMoreBank">Xem thêm (${list.length - bankLimit} câu nữa)</button>`;
    }

    els.bankList.innerHTML = html;
  }

  // ---- HANDBOOK & FLASHCARD ENGINE ----
  function renderHandbookView() {
    if (!els.handbookModeSeg) return;
    els.handbookModeSeg.querySelectorAll('button').forEach((b) => {
      b.classList.toggle('active', b.dataset.mode === handbookMode);
    });
    els.handbookPane.classList.toggle('hidden', handbookMode !== 'handbook');
    els.flashcardPane.classList.toggle('hidden', handbookMode !== 'flashcard');

    if (handbookMode === 'handbook') {
      renderHandbookSections();
    } else {
      initFlashcardSources();
      loadFlashcardDeck(false);
    }
  }

  function renderHandbookSections() {
    const cs = window.SUBJECT_CHEATSHEETS && window.SUBJECT_CHEATSHEETS[currentSubject.id];
    if (!cs || !cs.sections || !cs.sections.length) {
      els.handbookFilterBar.innerHTML = '';
      els.handbookContent.innerHTML =
        '<div class="empty-state">Môn học này chưa có sổ tay tóm tắt riêng. Bạn có thể chuyển sang tab Flashcard để ôn thẻ câu hỏi!</div>';
      return;
    }

    const filterPills = [
      { key: 'all', label: 'Tất cả' },
      ...cs.sections.map((s) => ({ key: s.id, label: s.title.replace(/^[^\s]+\s/, '') })),
    ];
    if (!filterPills.some((p) => p.key === handbookSectionFilter)) {
      handbookSectionFilter = 'all';
    }
    els.handbookFilterBar.innerHTML = filterPills
      .map(
        (p) =>
          `<button class="filter-pill ${p.key === handbookSectionFilter ? 'active' : ''}" data-hfilter="${p.key}">${escapeHtml(p.label)}</button>`
      )
      .join('');

    const qNorm = removeDiacritics(handbookQuery.trim());
    const rendered = cs.sections
      .filter((s) => handbookSectionFilter === 'all' || s.id === handbookSectionFilter)
      .map((s) => {
        const items = s.items.filter((it) => {
          if (!qNorm) return true;
          return removeDiacritics(`${it.name} ${it.formula} ${it.note}`).includes(qNorm);
        });
        if (!items.length) return '';
        return `
          <div class="hb-section-card">
            <div class="hb-section-head">
              <h3>${escapeHtml(s.title)}</h3>
              <span class="hb-badge">${items.length} mục</span>
            </div>
            <div class="hb-items">
              ${items
                .map(
                  (it) => `
                <div class="hb-item">
                  <div class="hb-item-name">${escapeHtml(it.name)}</div>
                  <div class="hb-item-formula">${escapeHtml(it.formula)}</div>
                  ${it.note ? `<div class="hb-item-note">${escapeHtml(it.note)}</div>` : ''}
                </div>
              `
                )
                .join('')}
            </div>
          </div>
        `;
      })
      .filter(Boolean)
      .join('');

    els.handbookContent.innerHTML =
      rendered || '<div class="empty-state">Không tìm thấy nội dung phù hợp trong sổ tay.</div>';
  }

  function initFlashcardSources() {
    const cs = window.SUBJECT_CHEATSHEETS && window.SUBJECT_CHEATSHEETS[currentSubject.id];
    const opts = [];
    if (cs && cs.sections && cs.sections.length) {
      opts.push({ value: 'cheatsheet', label: '📖 Sổ tay: Công thức, Mốc số & Bẫy' });
    }
    opts.push({ value: 'all', label: `📚 Toàn bộ câu hỏi (${ALL_QUESTIONS.length} thẻ)` });
    if (subjectHasCore()) {
      const coreCount = ALL_QUESTIONS.filter((q) => q.isCore).length;
      opts.push({ value: 'core', label: `🎯 Trọng tâm 9+ (${coreCount} thẻ)` });
    }
    opts.push({ value: 'formula', label: '🧮 Câu tính toán / công thức' });
    opts.push({ value: 'trap', label: '⚠️ Câu bẫy & so sánh' });
    opts.push({ value: 'wrong', label: `🔁 Câu làm sai (${store.wrongIds.length})` });
    opts.push({ value: 'saved', label: `⭐ Câu đã đánh dấu (${store.bookmarks.length})` });
    DATA.chapters.forEach((ch) => {
      opts.push({
        value: `ch_${ch.chapter}`,
        label: `Ch.${ch.chapter}: ${ch.shortTitle} (${ch.questions.length})`,
      });
    });

    if (!opts.some((o) => o.value === fcSource)) {
      fcSource = opts[0].value;
    }
    els.fcSourceSelect.innerHTML = opts
      .map((o) => `<option value="${o.value}" ${o.value === fcSource ? 'selected' : ''}>${escapeHtml(o.label)}</option>`)
      .join('');
  }

  function loadFlashcardDeck(shouldShuffle) {
    let cards = [];
    if (fcSource === 'cheatsheet') {
      const cs = window.SUBJECT_CHEATSHEETS && window.SUBJECT_CHEATSHEETS[currentSubject.id];
      if (cs && cs.sections) {
        cs.sections.forEach((sec) => {
          sec.items.forEach((it, idx) => {
            cards.push({
              id: `fc_${currentSubject.id}_${sec.id}_${idx}`,
              tag: sec.title,
              front: it.name,
              answer: it.formula,
              note: it.note || '',
            });
          });
        });
      }
    } else {
      let pool = ALL_QUESTIONS;
      if (fcSource === 'core') pool = pool.filter((q) => q.isCore);
      else if (fcSource === 'formula') pool = pool.filter((q) => getQuestionCategory(q).isFormula);
      else if (fcSource === 'trap') pool = pool.filter((q) => getQuestionCategory(q).isTrap);
      else if (fcSource === 'wrong') pool = store.wrongIds.map((id) => QUESTION_MAP[id]).filter(Boolean);
      else if (fcSource === 'saved') pool = store.bookmarks.map((id) => QUESTION_MAP[id]).filter(Boolean);
      else if (fcSource.startsWith('ch_')) {
        const chNum = Number(fcSource.slice(3));
        pool = (CHAPTER_MAP[chNum] && CHAPTER_MAP[chNum].questions) || [];
      }
      cards = pool.map((q) => ({
        id: `fc_q_${q.id}`,
        tag: `Chương ${q.chapter} • Câu ${q.num}`,
        front: q.question,
        answer: `${q.answer}. ${q.options[q.answer]}`,
        note: q.explanation,
      }));
    }

    if (shouldShuffle) cards = shuffleArray(cards);
    fcCards = cards;
    fcIndex = 0;
    renderFlashcard();
  }

  function renderFlashcard() {
    els.fcCard.classList.remove('flipped');
    const knownSet = new Set(store.fcKnown || []);
    const masteredInDeck = fcCards.filter((c) => knownSet.has(c.id)).length;
    els.fcMasteredStats.textContent = `Đã thuộc: ${masteredInDeck}/${fcCards.length}`;

    if (!fcCards.length) {
      els.fcCounter.textContent = '0 / 0';
      els.fcFrontTag.innerHTML = '';
      els.fcFrontText.textContent = 'Chưa có thẻ nào trong bộ lọc này.';
      els.fcBackAnswer.textContent = '';
      els.fcBackNote.textContent = '';
      return;
    }

    if (fcIndex >= fcCards.length) fcIndex = 0;
    if (fcIndex < 0) fcIndex = fcCards.length - 1;

    const card = fcCards[fcIndex];
    const isKnown = knownSet.has(card.id);
    els.fcCounter.textContent = `Thẻ ${fcIndex + 1} / ${fcCards.length}`;
    els.fcFrontTag.innerHTML =
      `<span class="q-tag q-tag-mode">${escapeHtml(card.tag)}</span>` +
      (isKnown ? '<span class="q-tag q-tag-formula">✅ Đã thuộc</span>' : '');
    els.fcFrontText.textContent = card.front;
    els.fcBackAnswer.textContent = card.answer;
    els.fcBackNote.textContent = card.note;
  }

  // ---- MINI CALCULATOR (SAFE PARSER, NO EVAL) ----
  let calcInput = '';
  let calcLastResult = '0';

  function evalMathExpr(expr) {
    const clean = expr.replace(/\s+/g, '');
    if (!clean || !/^[0-9+\-*/().]+$/.test(clean)) throw new Error('Invalid');
    let pos = 0;
    function peek() { return clean[pos]; }
    function parseExpr() {
      let val = parseTerm();
      while (peek() === '+' || peek() === '-') {
        const op = clean[pos++];
        const r = parseTerm();
        val = op === '+' ? val + r : val - r;
      }
      return val;
    }
    function parseTerm() {
      let val = parseFactor();
      while (peek() === '*' || peek() === '/') {
        const op = clean[pos++];
        const r = parseFactor();
        if (op === '/') {
          if (r === 0) throw new Error('Div0');
          val /= r;
        } else {
          val *= r;
        }
      }
      return val;
    }
    function parseFactor() {
      if (peek() === '+' || peek() === '-') {
        const sign = clean[pos++] === '-' ? -1 : 1;
        return sign * parseFactor();
      }
      if (peek() === '(') {
        pos++;
        const v = parseExpr();
        if (clean[pos++] !== ')') throw new Error('Paren');
        return v;
      }
      const start = pos;
      while (pos < clean.length && /[0-9.]/.test(clean[pos])) pos++;
      if (pos === start) throw new Error('Num');
      const n = Number(clean.slice(start, pos));
      if (!Number.isFinite(n)) throw new Error('NaN');
      return n;
    }
    const res = parseExpr();
    if (pos !== clean.length || !Number.isFinite(res)) throw new Error('Trailing');
    return res;
  }

  function updateCalcDisplay(evalFinal = false) {
    els.calcExpr.textContent = calcInput ? calcInput.replace(/\*/g, '×').replace(/\//g, '÷') : '0';
    if (!calcInput) {
      els.calcRes.textContent = '= 0';
      return;
    }
    try {
      const val = evalMathExpr(calcInput);
      const formatted = Number.isInteger(val) ? val.toLocaleString('vi-VN') : Number(val.toFixed(6)).toLocaleString('vi-VN');
      els.calcRes.textContent = `= ${formatted}`;
      calcLastResult = String(Number(val.toFixed(6)));
      if (evalFinal) {
        calcInput = calcLastResult;
        els.calcExpr.textContent = formatted;
      }
    } catch (e) {
      if (evalFinal) {
        els.calcRes.textContent = 'Lỗi biểu thức';
      }
    }
  }

  // ---- SWIPE GESTURES FOR MOBILE ----
  function bindSwipeGestures() {
    let startX = 0;
    let startY = 0;
    let tracking = false;

    els.questionStage.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length !== 1) return;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        tracking = true;
      },
      { passive: true }
    );

    els.questionStage.addEventListener(
      'touchend',
      (e) => {
        if (!tracking || !session) return;
        tracking = false;
        const endX = e.changedTouches[0].clientX;
        const endY = e.changedTouches[0].clientY;
        const dx = endX - startX;
        const dy = endY - startY;

        if (Math.abs(dx) > 58 && Math.abs(dx) > Math.abs(dy) * 1.5) {
          if (dx < 0) {
            if (session.index < session.items.length - 1) {
              haptic(8);
              goQuestion(session.index + 1);
            }
          } else {
            if (session.index > 0) {
              haptic(8);
              goQuestion(session.index - 1);
            }
          }
        }
      },
      { passive: true }
    );
  }

  // ---- EVENT LISTENERS ----
  function bindEvents() {
    if (els.bottomNav) {
      els.bottomNav.addEventListener('click', (e) => {
        const btn = e.target.closest('.nav-item');
        if (!btn) return;
        const tab = btn.dataset.tab;
        if (tab === 'subjects') switchView('subjects');
        else if (tab === 'home') switchView('home');
        else if (tab === 'exam') switchView('examSetup');
        else if (tab === 'handbook') switchView('handbook');
        else if (tab === 'bank') switchView('bank');
      });
    }

    // Top bar Back
    els.btnBack.addEventListener('click', () => {
      if (currentView === 'home') {
        switchView('subjects');
        return;
      }
      if (currentView === 'quiz' && session && session.mode === 'exam' && !session.submitted) {
        if (!confirm('Thoát khỏi bài thi thử? Tiến độ hiện tại sẽ được lưu để tiếp tục sau.')) return;
        store.activeSession = session;
        saveStore();
      }
      stopExamTimer();
      switchView('home');
    });

    // Theme toggle
    els.btnTheme.addEventListener('click', () => {
      store.settings.theme = store.settings.theme === 'dark' ? 'light' : 'dark';
      saveStore();
      applySettings();
      haptic(10);
    });

    // Settings sheet
    els.btnSettings.addEventListener('click', () => openSheet(els.sheetSettings));
    els.btnCloseSettings.addEventListener('click', closeAllSheets);
    els.sheetBackdrop.addEventListener('click', closeAllSheets);

    els.fontSizeSeg.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-font]');
      if (!btn) return;
      store.settings.font = btn.dataset.font;
      saveStore();
      applySettings();
    });

    els.setInstantFeedback.addEventListener('change', (e) => {
      store.settings.instantFeedback = e.target.checked;
      saveStore();
      if (currentView === 'quiz') renderCurrentQuestion();
    });
    els.setAutoScrollExp.addEventListener('change', (e) => {
      store.settings.autoScrollExp = e.target.checked;
      saveStore();
    });
    if (els.setAutoAdvance) {
      els.setAutoAdvance.addEventListener('change', (e) => {
        store.settings.autoAdvance = e.target.checked;
        saveStore();
      });
    }
    els.setHaptic.addEventListener('change', (e) => {
      store.settings.haptic = e.target.checked;
      saveStore();
    });

    // Export / Import Backup
    if (els.btnExportBackup) {
      els.btnExportBackup.addEventListener('click', () => {
        const payload = {
          app: 'on-thi-trac-nghiem',
          exportedAt: new Date().toISOString(),
          activeSubject: currentSubject.id,
          stores: {},
        };
        SUBJECTS.forEach((s) => {
          payload.stores[s.storageKey] = s.id === currentSubject.id ? store : loadStore(s.storageKey);
        });
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `backup-on-thi-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('📤 Đã tải xuống file sao lưu tiến độ!');
      });
    }
    if (els.btnImportBackup && els.importFileInput) {
      els.btnImportBackup.addEventListener('click', () => els.importFileInput.click());
      els.importFileInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(String(reader.result || '{}'));
            if (!parsed || !parsed.stores || typeof parsed.stores !== 'object') {
              throw new Error('Bad format');
            }
            Object.entries(parsed.stores).forEach(([k, val]) => {
              if (SUBJECTS.some((s) => s.storageKey === k) && val && typeof val === 'object') {
                localStorage.setItem(k, JSON.stringify(val));
              }
            });
            store = loadStore();
            applySettings();
            closeAllSheets();
            showToast('📥 Đã khôi phục tiến độ thành công!');
            switchView(currentView === 'subjects' ? 'subjects' : 'home');
          } catch (err) {
            showToast('❌ File sao lưu không hợp lệ!');
          }
          els.importFileInput.value = '';
        };
        reader.readAsText(file);
      });
    }

    // Mini Calculator
    if (els.btnQuizCalc) {
      els.btnQuizCalc.addEventListener('click', () => {
        updateCalcDisplay(false);
        openSheet(els.sheetCalc);
      });
    }
    if (els.btnCloseCalc) {
      els.btnCloseCalc.addEventListener('click', closeAllSheets);
    }
    if (els.calcGrid) {
      els.calcGrid.addEventListener('click', (e) => {
        const btn = e.target.closest('.calc-btn');
        if (!btn) return;
        const val = btn.dataset.val;
        haptic(8);
        if (val === 'C') {
          calcInput = '';
          updateCalcDisplay(false);
        } else if (val === 'DEL') {
          calcInput = calcInput.slice(0, -1);
          updateCalcDisplay(false);
        } else if (val === '=') {
          updateCalcDisplay(true);
        } else {
          calcInput += val;
          updateCalcDisplay(false);
        }
      });
    }

    els.btnResetProgress.addEventListener('click', () => {
      if (!confirm('Bạn có chắc chắn muốn xóa toàn bộ tiến độ, lịch sử thi và câu đã đánh dấu?')) return;
      const keepSettings = { ...store.settings };
      store = structuredCloneSafe(defaultStore);
      store.settings = keepSettings;
      saveStore();
      closeAllSheets();
      showToast('Đã xóa toàn bộ tiến độ học tập.');
      switchView('home');
    });

    // Subject list click
    if (els.subjectList) {
      els.subjectList.addEventListener('click', (e) => {
        const card = e.target.closest('.subject-card');
        if (!card) return;
        selectSubject(card.dataset.subject);
      });
    }

    // Home quick actions
    els.btnResumeSession.addEventListener('click', resumeSavedSession);
    els.qaExam.addEventListener('click', () => switchView('examSetup'));
    els.qaLawUpdated.addEventListener('click', () => {
      const qs = ALL_QUESTIONS.filter((q) => q.lawUpdated);
      startSession({
        mode: 'practice',
        title: 'Điểm mới Luật Thuế 2025–2026',
        questions: qs,
      });
    });
    els.qaPracticeAllQuick.addEventListener('click', () => {
      const hasCore = subjectHasCore();
      const qs = hasCore ? ALL_QUESTIONS.filter((q) => q.isCore) : ALL_QUESTIONS;
      startSession({
        mode: 'practice',
        title: hasCore ? `Ôn Trọng tâm 9+ (${qs.length} câu)` : `Ôn tập toàn bộ ${qs.length} câu`,
        questions: qs,
      });
    });
    els.qaWrong.addEventListener('click', () => {
      const qs = store.wrongIds.map((id) => QUESTION_MAP[id]).filter(Boolean);
      if (!qs.length) {
        showToast('Tuyệt vời! Bạn chưa có câu làm sai nào.');
        return;
      }
      startSession({
        mode: 'practice',
        title: 'Ôn tập câu làm sai',
        questions: qs,
      });
    });
    els.qaBookmark.addEventListener('click', () => {
      const qs = store.bookmarks.map((id) => QUESTION_MAP[id]).filter(Boolean);
      if (!qs.length) {
        showToast('Bạn chưa đánh dấu câu hỏi nào. Nhấn nút ⭐ khi làm bài nhé!');
        return;
      }
      startSession({
        mode: 'practice',
        title: 'Câu hỏi đã đánh dấu',
        questions: qs,
      });
    });

    // Weakness card actions & Practice toggles
    if (els.weaknessActions) {
      els.weaknessActions.addEventListener('click', (e) => {
        const chBtn = e.target.closest('#btnPracticeWeakCh');
        if (chBtn) {
          const chNum = Number(chBtn.dataset.ch);
          const ch = CHAPTER_MAP[chNum];
          if (!ch) return;
          const prep = preparePracticeQuestions(ch.questions);
          if (!prep) return;
          startSession({
            mode: 'practice',
            title: `Củng cố Chương ${ch.chapter}: ${ch.shortTitle}`,
            questions: prep.questions,
            shuffleOptions: prep.shuffleOptions,
          });
          return;
        }
        const repBtn = e.target.closest('#btnPracticeRepeatWrong');
        if (repBtn) {
          const qs = Object.keys(store.progress)
            .filter((id) => (store.progress[id].wrong || 0) >= 2 && QUESTION_MAP[id])
            .map((id) => QUESTION_MAP[id]);
          startSession({
            mode: 'practice',
            title: 'Ôn câu hay sai nhiều lần',
            questions: qs,
          });
        }
      });
    }

    if (els.togglePracticeShuffle) {
      els.togglePracticeShuffle.addEventListener('click', () => {
        store.settings.practiceShuffle = !store.settings.practiceShuffle;
        saveStore();
        applySettings();
        showToast(store.settings.practiceShuffle ? '🔀 Đã bật trộn câu & đáp án khi ôn' : 'Đã tắt trộn khi ôn chương', 1500);
      });
    }
    if (els.togglePracticeUnseen) {
      els.togglePracticeUnseen.addEventListener('click', () => {
        store.settings.practiceUnseen = !store.settings.practiceUnseen;
        saveStore();
        applySettings();
        showToast(store.settings.practiceUnseen ? '🆕 Chỉ hiện câu chưa làm hoặc làm sai' : 'Hiện toàn bộ câu trong chương', 1500);
      });
    }

    els.btnPracticeAll.addEventListener('click', () => {
      const prep = preparePracticeQuestions(ALL_QUESTIONS);
      if (!prep) return;
      startSession({
        mode: 'practice',
        title: `Ôn tập toàn bộ (${prep.questions.length} câu)`,
        questions: prep.questions,
        shuffleOptions: prep.shuffleOptions,
      });
    });

    // Chapter click
    els.chapterList.addEventListener('click', (e) => {
      const card = e.target.closest('.chapter-card');
      if (!card) return;
      const chNum = Number(card.dataset.chapter);
      const ch = CHAPTER_MAP[chNum];
      const prep = preparePracticeQuestions(ch.questions);
      if (!prep) return;
      startSession({
        mode: 'practice',
        title: `Chương ${ch.chapter}: ${ch.shortTitle}`,
        questions: prep.questions,
        shuffleOptions: prep.shuffleOptions,
      });
    });

    // Exam setup controls
    els.examCountGroup.addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      examConfig.count = Number(chip.dataset.value);
      els.examCountGroup.querySelectorAll('.chip').forEach((c) => c.classList.toggle('active', c === chip));
    });
    els.examTimeGroup.addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      examConfig.minutes = Number(chip.dataset.value);
      els.examTimeGroup.querySelectorAll('.chip').forEach((c) => c.classList.toggle('active', c === chip));
    });
    if (els.examModeGroup) {
      els.examModeGroup.addEventListener('click', (e) => {
        const chip = e.target.closest('.chip');
        if (!chip) return;
        examConfig.mode = chip.dataset.value;
        els.examModeGroup.querySelectorAll('.chip').forEach((c) => c.classList.toggle('active', c === chip));
      });
    }
    if (els.examTagGroup) {
      els.examTagGroup.addEventListener('click', (e) => {
        const chip = e.target.closest('.chip');
        if (!chip) return;
        examConfig.tag = chip.dataset.value;
        els.examTagGroup.querySelectorAll('.chip').forEach((c) => c.classList.toggle('active', c === chip));
      });
    }
    els.examChapterChecks.addEventListener('change', () => {
      examConfig.chapters = Array.from(
        els.examChapterChecks.querySelectorAll('input:checked')
      ).map((inp) => Number(inp.value));
    });
    els.chkShuffleOptions.addEventListener('change', (e) => {
      examConfig.shuffleOptions = e.target.checked;
    });

    els.btnStartExam.addEventListener('click', () => {
      if (!examConfig.chapters.length) {
        showToast('Vui lòng chọn ít nhất 1 chương!');
        return;
      }
      let pool = ALL_QUESTIONS.filter((q) => examConfig.chapters.includes(q.chapter));
      if (examConfig.tag === 'core') {
        pool = pool.filter((q) => q.isCore);
      } else if (examConfig.tag === 'formula') {
        pool = pool.filter((q) => getQuestionCategory(q).isFormula);
      } else if (examConfig.tag === 'trap') {
        pool = pool.filter((q) => getQuestionCategory(q).isTrap);
      }
      if (!pool.length) {
        showToast('Không có câu hỏi nào phù hợp với bộ lọc đã chọn!');
        return;
      }

      let picked;
      if (examConfig.mode === 'smart') {
        const shuffled = shuffleArray(pool);
        shuffled.sort((a, b) => {
          const scorePriority = (q) => {
            const p = store.progress[q.id];
            if (!p) return 2; // never done
            if (p.last === 'wrong' || (p.wrong || 0) > (p.correct || 0)) return 3; // weak/wrong
            return 1; // already mastered
          };
          return scorePriority(b) - scorePriority(a);
        });
        picked = shuffled.slice(0, Math.min(examConfig.count, shuffled.length));
      } else {
        picked = shuffleArray(pool).slice(0, Math.min(examConfig.count, pool.length));
      }

      startSession({
        mode: 'exam',
        title: `Thi thử ${picked.length} câu`,
        questions: picked,
        durationSec: examConfig.minutes * 60,
        shuffleOptions: examConfig.shuffleOptions,
      });
    });

    // Quiz options & bottom bar
    els.optionsList.addEventListener('click', (e) => {
      const btn = e.target.closest('.option-btn');
      if (!btn || btn.disabled) return;
      selectOption(btn.dataset.orig);
    });

    els.btnPrevQ.addEventListener('click', () => goQuestion(session.index - 1));
    els.btnNextQ.addEventListener('click', handleNextClick);
    els.btnOpenMap.addEventListener('click', openQuestionMap);

    els.btnBookmarkQ.addEventListener('click', () => {
      if (!session) return;
      const qid = session.items[session.index].id;
      const idx = store.bookmarks.indexOf(qid);
      if (idx >= 0) {
        store.bookmarks.splice(idx, 1);
        showToast('Đã bỏ đánh dấu câu hỏi', 1400);
      } else {
        store.bookmarks.push(qid);
        showToast('⭐ Đã lưu câu hỏi vào danh sách đánh dấu', 1500);
      }
      saveStore();
      haptic(12);
      renderCurrentQuestion();
    });

    els.mapGrid.addEventListener('click', (e) => {
      const cell = e.target.closest('.map-cell');
      if (!cell) return;
      closeAllSheets();
      goQuestion(Number(cell.dataset.idx));
    });

    els.btnSubmitExamMap.addEventListener('click', () => {
      closeAllSheets();
      if (session && session.mode === 'exam') {
        const unanswered = session.items.length - Object.keys(session.answers).length;
        if (unanswered > 0 && !confirm(`Còn ${unanswered} câu chưa trả lời. Xác nhận nộp bài?`)) return;
      }
      submitSession();
    });

    // Result view actions
    els.btnReviewAll.addEventListener('click', () => {
      if (!lastResultData) return;
      session = {
        ...lastResultData.sessionSnapshot,
        mode: 'review',
        submitted: true,
        index: 0,
      };
      enterQuizView();
    });

    els.btnReviewWrong.addEventListener('click', () => {
      if (!lastResultData) return;
      const snap = lastResultData.sessionSnapshot;
      const wrongItems = snap.items.filter((it) => {
        const q = QUESTION_MAP[it.id];
        return snap.answers[q.id] !== q.answer;
      });
      if (!wrongItems.length) return;
      session = {
        ...snap,
        title: 'Xem lại câu sai / bỏ trống',
        items: wrongItems,
        mode: 'review',
        submitted: true,
        index: 0,
      };
      enterQuizView();
    });

    els.btnBackHomeResult.addEventListener('click', () => switchView('home'));

    // Bank search & filters
    let searchDebounce = null;
    els.bankSearchInput.addEventListener('input', (e) => {
      bankQuery = e.target.value;
      els.btnClearSearch.classList.toggle('hidden', !bankQuery);
      bankLimit = 40;
      clearTimeout(searchDebounce);
      searchDebounce = setTimeout(renderBank, 140);
    });

    els.btnClearSearch.addEventListener('click', () => {
      bankQuery = '';
      els.bankSearchInput.value = '';
      els.btnClearSearch.classList.add('hidden');
      bankLimit = 40;
      renderBank();
    });

    els.bankFilterBar.addEventListener('click', (e) => {
      const pill = e.target.closest('.filter-pill');
      if (!pill) return;
      bankFilter = pill.dataset.filter;
      bankLimit = 40;
      els.bankFilterBar.querySelectorAll('.filter-pill').forEach((p) => p.classList.toggle('active', p === pill));
      renderBank();
    });

    els.btnToggleShowAllAns.addEventListener('click', () => {
      bankShowAllAns = !bankShowAllAns;
      renderBank();
    });

    els.bankList.addEventListener('click', (e) => {
      const loadBtn = e.target.closest('#btnLoadMoreBank');
      if (loadBtn) {
        bankLimit += 50;
        renderBank();
        return;
      }
      const toggleBtn = e.target.closest('.bank-toggle-btn');
      if (toggleBtn) {
        const qid = toggleBtn.dataset.toggleQid;
        const box = document.getElementById(`bexp_${qid}`);
        if (!box) return;
        const hidden = box.classList.toggle('hidden');
        toggleBtn.textContent = hidden ? '▼ Xem đáp án & giải thích' : '▲ Ẩn giải thích';
      }
    });

    // Keyboard shortcuts (desktop convenience)
    document.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;

      if (e.key.toLowerCase() === 'm' && musicState.loaded) {
        toggleMusicMute();
        return;
      }

      if (currentView === 'handbook' && handbookMode === 'flashcard' && fcCards.length) {
        if (e.key === ' ') {
          e.preventDefault();
          els.fcCard.classList.toggle('flipped');
        } else if (e.key === 'ArrowRight') {
          els.btnFcNext.click();
        } else if (e.key === 'ArrowLeft') {
          els.btnFcPrev.click();
        }
        return;
      }

      if (currentView !== 'quiz' || !session) return;

      if (e.key === 'ArrowRight') {
        handleNextClick();
      } else if (e.key === 'ArrowLeft') {
        goQuestion(session.index - 1);
      } else if (['1', '2', '3', '4', 'a', 'b', 'c', 'd', 'A', 'B', 'C', 'D'].includes(e.key)) {
        const mapIdx = { '1': 0, '2': 1, '3': 2, '4': 3, a: 0, b: 1, c: 2, d: 3 };
        const idx = mapIdx[e.key.toLowerCase()];
        const origLetter = session.items[session.index].optOrder[idx];
        if (origLetter) selectOption(origLetter);
      } else if (e.key.toLowerCase() === 's') {
        els.btnBookmarkQ.click();
      } else if (e.key.toLowerCase() === 'c') {
        if (!els.sheetCalc.classList.contains('hidden')) {
          closeAllSheets();
        } else {
          updateCalcDisplay(false);
          openSheet(els.sheetCalc);
        }
      } else if (e.key === 'Escape') {
        closeAllSheets();
        if (musicState.open) setMusicPanelOpen(false);
      }
    });

    // PC Sidebar & Live Map events
    if (els.pcNav) {
      els.pcNav.addEventListener('click', (e) => {
        const btn = e.target.closest('.pc-nav-item');
        if (!btn) return;
        const tab = btn.dataset.tab;
        if (tab === 'subjects') switchView('subjects');
        else if (tab === 'home') switchView('home');
        else if (tab === 'exam') switchView('examSetup');
        else if (tab === 'handbook') switchView('handbook');
        else if (tab === 'bank') switchView('bank');
      });
    }
    if (els.btnPcAllSubjects) {
      els.btnPcAllSubjects.addEventListener('click', () => switchView('subjects'));
    }
    if (els.pcQuickSubjects) {
      els.pcQuickSubjects.addEventListener('click', (e) => {
        const btn = e.target.closest('.pc-qsub-btn');
        if (!btn) return;
        selectSubject(btn.dataset.sub);
      });
    }
    if (els.pcMapGrid) {
      els.pcMapGrid.addEventListener('click', (e) => {
        const cell = e.target.closest('.map-cell');
        if (!cell) return;
        goQuestion(Number(cell.dataset.idx));
      });
    }
    if (els.btnPcSubmitExam) {
      els.btnPcSubmitExam.addEventListener('click', () => {
        if (session && session.mode === 'exam') {
          const unanswered = session.items.length - Object.keys(session.answers).length;
          if (unanswered > 0 && !confirm(`Còn ${unanswered} câu chưa trả lời. Xác nhận nộp bài?`)) return;
        }
        submitSession();
      });
    }
    if (els.btnPcOpenCalc) {
      els.btnPcOpenCalc.addEventListener('click', () => {
        updateCalcDisplay(false);
        openSheet(els.sheetCalc);
      });
    }

    // Handbook & Flashcard events
    if (els.handbookModeSeg) {
      els.handbookModeSeg.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-mode]');
        if (!btn) return;
        handbookMode = btn.dataset.mode;
        renderHandbookView();
      });
    }
    if (els.handbookSearchInput) {
      let hbDebounce = null;
      els.handbookSearchInput.addEventListener('input', (e) => {
        handbookQuery = e.target.value;
        els.btnClearHandbookSearch.classList.toggle('hidden', !handbookQuery);
        clearTimeout(hbDebounce);
        hbDebounce = setTimeout(renderHandbookSections, 120);
      });
      els.btnClearHandbookSearch.addEventListener('click', () => {
        handbookQuery = '';
        els.handbookSearchInput.value = '';
        els.btnClearHandbookSearch.classList.add('hidden');
        renderHandbookSections();
      });
    }
    if (els.handbookFilterBar) {
      els.handbookFilterBar.addEventListener('click', (e) => {
        const pill = e.target.closest('.filter-pill');
        if (!pill) return;
        handbookSectionFilter = pill.dataset.hfilter;
        renderHandbookSections();
      });
    }
    if (els.fcSourceSelect) {
      els.fcSourceSelect.addEventListener('change', (e) => {
        fcSource = e.target.value;
        loadFlashcardDeck(false);
      });
      els.btnFcShuffle.addEventListener('click', () => {
        loadFlashcardDeck(true);
        showToast('🔀 Đã trộn ngẫu nhiên bộ thẻ!', 1400);
      });
      els.fcCard.addEventListener('click', () => {
        els.fcCard.classList.toggle('flipped');
        haptic(8);
      });
      els.btnFcPrev.addEventListener('click', () => {
        if (!fcCards.length) return;
        fcIndex = (fcIndex - 1 + fcCards.length) % fcCards.length;
        renderFlashcard();
      });
      els.btnFcNext.addEventListener('click', () => {
        if (!fcCards.length) return;
        fcIndex = (fcIndex + 1) % fcCards.length;
        renderFlashcard();
      });
      els.btnFcKnown.addEventListener('click', () => {
        if (!fcCards.length) return;
        const id = fcCards[fcIndex].id;
        if (!store.fcKnown) store.fcKnown = [];
        if (!store.fcKnown.includes(id)) store.fcKnown.push(id);
        saveStore();
        haptic(14);
        fcIndex = (fcIndex + 1) % fcCards.length;
        renderFlashcard();
      });
      els.btnFcUnknown.addEventListener('click', () => {
        if (!fcCards.length) return;
        const id = fcCards[fcIndex].id;
        store.fcKnown = (store.fcKnown || []).filter((x) => x !== id);
        saveStore();
        haptic(10);
        fcIndex = (fcIndex + 1) % fcCards.length;
        renderFlashcard();
      });
    }

    bindMusicPlayer();
    bindSwipeGestures();
  }

  // ---- YOUTUBE MINI MUSIC PLAYER ----
  const MUSIC_HIST_KEY = 'quiz_yt_music_history_v1';
  const musicState = {
    open: false,
    loaded: false,
    playing: false,
    muted: false,
    audioOnly: false,
    iframe: null,
  };

  function loadMusicHistory() {
    try {
      const raw = localStorage.getItem(MUSIC_HIST_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr.slice(0, 4) : [];
    } catch (e) {
      return [];
    }
  }

  function saveMusicHistory(list) {
    try {
      localStorage.setItem(MUSIC_HIST_KEY, JSON.stringify(list.slice(0, 4)));
    } catch (e) {}
  }

  function parseYouTubeUrl(input) {
    const raw = (input || '').trim();
    if (!raw) return null;

    if (/^[A-Za-z0-9_-]{11}$/.test(raw)) {
      return { videoId: raw, listId: '', url: `https://youtu.be/${raw}`, label: `Video ${raw}` };
    }

    let urlObj;
    try {
      urlObj = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    } catch (e) {
      return null;
    }

    const host = urlObj.hostname.replace(/^www\.|^m\./i, '').toLowerCase();
    if (!['youtube.com', 'music.youtube.com', 'youtu.be', 'youtube-nocookie.com'].includes(host)) {
      return null;
    }

    let videoId = '';
    const listId = urlObj.searchParams.get('list') || '';
    if (host === 'youtu.be') {
      videoId = urlObj.pathname.replace(/^\//, '').split('/')[0];
    } else {
      videoId = urlObj.searchParams.get('v') || '';
      if (!videoId) {
        const m = urlObj.pathname.match(/^\/(?:shorts|live|embed)\/([A-Za-z0-9_-]{11})/);
        if (m) videoId = m[1];
      }
    }

    if (videoId && !/^[A-Za-z0-9_-]{11}$/.test(videoId)) videoId = '';
    if (!videoId && !listId) return null;

    const label = listId && !videoId ? `Playlist ${listId.slice(0, 10)}…` : `YouTube ${videoId || listId}`;
    return { videoId, listId, url: raw, label };
  }

  function sendYouTubeCmd(func) {
    if (!musicState.iframe || !musicState.iframe.contentWindow) return;
    try {
      musicState.iframe.contentWindow.postMessage(
        JSON.stringify({ event: 'command', func, args: [] }),
        '*'
      );
    } catch (e) {}
  }

  function syncMusicUi() {
    if (!els.musicPanel) return;
    els.musicPanel.classList.toggle('is-unloaded', !musicState.open && !musicState.loaded);
    els.musicPanel.classList.toggle('is-open', musicState.open);
    els.musicPanel.classList.toggle('is-minimized', !musicState.open && musicState.loaded);

    if (els.btnMusic) els.btnMusic.classList.toggle('music-on', musicState.loaded);
    if (els.btnMusicMute) {
      els.btnMusicMute.classList.toggle('hidden', !musicState.loaded);
      els.btnMusicMute.classList.toggle('is-muted', musicState.muted);
      const volOn = els.btnMusicMute.querySelector('.icon-vol-on');
      const volOff = els.btnMusicMute.querySelector('.icon-vol-off');
      if (volOn) volOn.classList.toggle('hidden', musicState.muted);
      if (volOff) volOff.classList.toggle('hidden', !musicState.muted);
    }
    if (els.btnMusicStop) els.btnMusicStop.classList.toggle('hidden', !musicState.loaded);
    if (els.musicControls) els.musicControls.classList.toggle('hidden', !musicState.loaded);
    if (els.musicIframeWrap) {
      els.musicIframeWrap.classList.toggle('hidden', !musicState.loaded);
      els.musicIframeWrap.classList.toggle('is-audio-only', musicState.audioOnly);
    }
    if (els.btnMusicTogglePlay) {
      els.btnMusicTogglePlay.textContent = musicState.playing ? '⏸ Tạm dừng' : '▶ Phát tiếp';
    }
    if (els.btnMusicPanelMute) {
      els.btnMusicPanelMute.textContent = musicState.muted ? '🔊 Bật tiếng' : '🔇 Tắt tiếng';
    }
    if (els.btnMusicToggleVideo) {
      els.btnMusicToggleVideo.textContent = musicState.audioOnly ? '🎬 Hiện hình' : '👁️ Ẩn hình';
    }
  }

  function setMusicPanelOpen(open) {
    musicState.open = open;
    syncMusicUi();
    if (open && !musicState.loaded && els.musicUrlInput) {
      setTimeout(() => els.musicUrlInput.focus(), 40);
    }
  }

  function toggleMusicMute() {
    if (!musicState.loaded) return;
    musicState.muted = !musicState.muted;
    sendYouTubeCmd(musicState.muted ? 'mute' : 'unMute');
    syncMusicUi();
    showToast(musicState.muted ? '🔇 Đã tắt tiếng nhạc YouTube' : '🔊 Đã bật lại tiếng', 1300);
  }

  function renderMusicHistory() {
    if (!els.musicHistory) return;
    const hist = loadMusicHistory();
    if (!hist.length) {
      els.musicHistory.classList.add('hidden');
      els.musicHistory.innerHTML = '';
      return;
    }
    els.musicHistory.classList.remove('hidden');
    els.musicHistory.innerHTML = hist
      .map(
        (item, idx) => `
          <span class="music-hist-chip">
            <button type="button" data-play-hist="${idx}" title="${escapeHtml(item.url)}">▶ ${escapeHtml(item.label)}</button>
            <button type="button" class="music-hist-del" data-del-hist="${idx}" aria-label="Xóa">✕</button>
          </span>
        `
      )
      .join('');
  }

  function loadYouTubeTrack(rawUrl) {
    const parsed = parseYouTubeUrl(rawUrl);
    if (!parsed) {
      showToast('Link YouTube chưa hợp lệ! Hãy dán link youtube.com hoặc youtu.be.');
      return;
    }

    const params = new URLSearchParams({
      autoplay: '1',
      rel: '0',
      enablejsapi: '1',
      playsinline: '1',
    });
    if (/^https?:$/i.test(location.protocol)) {
      params.set('origin', location.origin);
    }

    let embedPath = '';
    if (parsed.videoId && parsed.listId) {
      embedPath = parsed.videoId;
      params.set('list', parsed.listId);
    } else if (parsed.listId) {
      embedPath = 'videoseries';
      params.set('list', parsed.listId);
    } else {
      embedPath = parsed.videoId;
      params.set('loop', '1');
      params.set('playlist', parsed.videoId);
    }

    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${embedPath}?${params.toString()}`;
    iframe.title = 'YouTube Mini Player';
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture';
    iframe.allowFullscreen = true;

    els.musicIframeWrap.innerHTML = '';
    els.musicIframeWrap.appendChild(iframe);

    musicState.iframe = iframe;
    musicState.loaded = true;
    musicState.playing = true;
    musicState.muted = false;
    els.musicUrlInput.value = parsed.url;

    const hist = loadMusicHistory().filter((h) => h.url !== parsed.url);
    hist.unshift({ url: parsed.url, label: parsed.label });
    saveMusicHistory(hist);
    renderMusicHistory();
    syncMusicUi();
  }

  function stopMusicPlayer() {
    if (els.musicIframeWrap) els.musicIframeWrap.innerHTML = '';
    musicState.iframe = null;
    musicState.loaded = false;
    musicState.playing = false;
    musicState.muted = false;
    musicState.open = false;
    syncMusicUi();
  }

  function bindMusicPlayer() {
    if (!els.btnMusic || !els.musicPanel) return;
    renderMusicHistory();
    syncMusicUi();

    els.btnMusic.addEventListener('click', () => {
      setMusicPanelOpen(!musicState.open);
    });
    if (els.btnMusicMute) {
      els.btnMusicMute.addEventListener('click', toggleMusicMute);
    }
    if (els.btnMusicMinimize) {
      els.btnMusicMinimize.addEventListener('click', () => setMusicPanelOpen(false));
    }
    if (els.btnMusicStop) {
      els.btnMusicStop.addEventListener('click', stopMusicPlayer);
    }
    if (els.musicUrlForm) {
      els.musicUrlForm.addEventListener('submit', (e) => {
        e.preventDefault();
        loadYouTubeTrack(els.musicUrlInput.value);
      });
    }
    if (els.btnMusicTogglePlay) {
      els.btnMusicTogglePlay.addEventListener('click', () => {
        if (!musicState.loaded) return;
        musicState.playing = !musicState.playing;
        sendYouTubeCmd(musicState.playing ? 'playVideo' : 'pauseVideo');
        syncMusicUi();
      });
    }
    if (els.btnMusicPanelMute) {
      els.btnMusicPanelMute.addEventListener('click', toggleMusicMute);
    }
    if (els.btnMusicToggleVideo) {
      els.btnMusicToggleVideo.addEventListener('click', () => {
        musicState.audioOnly = !musicState.audioOnly;
        syncMusicUi();
      });
    }
    if (els.musicHistory) {
      els.musicHistory.addEventListener('click', (e) => {
        const playBtn = e.target.closest('[data-play-hist]');
        if (playBtn) {
          const hist = loadMusicHistory();
          const item = hist[Number(playBtn.dataset.playHist)];
          if (item) loadYouTubeTrack(item.url);
          return;
        }
        const delBtn = e.target.closest('[data-del-hist]');
        if (delBtn) {
          const idx = Number(delBtn.dataset.delHist);
          const hist = loadMusicHistory();
          hist.splice(idx, 1);
          saveMusicHistory(hist);
          renderMusicHistory();
        }
      });
    }
  }

  // ---- PWA Service Worker & Auto-Update Checker ----
  function registerServiceWorker() {
    if (!('serviceWorker' in navigator) || !/^https?:$/i.test(location.protocol)) {
      if (els.pwaStatusLine) {
        els.pwaStatusLine.textContent = 'ℹ️ Chạy Offline PWA khả dụng khi mở qua HTTP/HTTPS';
      }
      return;
    }
    navigator.serviceWorker
      .register('./sw.js')
      .then((reg) => {
        if (els.pwaStatusLine) {
          els.pwaStatusLine.textContent = '✅ Sẵn sàng dùng Offline (PWA đã lưu bộ nhớ đệm)';
        }
        reg.update().catch(() => {});
      })
      .catch(() => {});
  }

  async function checkLatestVersion() {
    if (!/^https?:$/i.test(location.protocol)) return;
    try {
      const res = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) return;
      const info = await res.json();
      const latest = info && info.version;
      const current = window.APP_VERSION || '';
      if (!latest || latest === current) return;

      const guardKey = 'tax_quiz_reloaded_v';
      if (sessionStorage.getItem(guardKey) === latest) return;
      sessionStorage.setItem(guardKey, latest);

      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.update()));
      }

      const url = new URL(location.href);
      url.searchParams.set('v', latest);
      location.replace(url.toString());
    } catch (e) {
      // Offline or network error — ignore silently
    }
  }

  // ---- Init ----
  applySettings();
  bindEvents();
  switchView('subjects');
  registerServiceWorker();
  checkLatestVersion();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkLatestVersion();
  });
})();

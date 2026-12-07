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
    examHistory: [],    // recent exam results
    activeSession: null,// saved unfinished session
    settings: {
      theme: 'light',
      font: 'md',
      instantFeedback: true,
      autoScrollExp: true,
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
  let currentView = 'subjects'; // subjects | home | examSetup | quiz | result | bank
  let session = null;       // current quiz/exam session
  let examTimerInterval = null;
  let lastResultData = null;

  // Bank view state
  let bankFilter = 'all';
  let bankQuery = '';
  let bankShowAllAns = false;
  let bankLimit = 40;

  // Exam setup state
  let examConfig = {
    count: 40,
    minutes: 30,
    chapters: DATA.chapters.map((c) => c.chapter),
    shuffleOptions: true,
  };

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
      if (els.bankSearchInput) {
        els.bankSearchInput.value = '';
        els.btnClearSearch.classList.add('hidden');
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
    metaThemeColor: $('metaThemeColor'),
    btnBack: $('btnBack'),
    topBarTitle: $('topBarTitle'),
    examTimer: $('examTimer'),
    examTimerText: $('examTimerText'),
    btnTheme: $('btnTheme'),
    btnSettings: $('btnSettings'),
    quizProgressTrack: $('quizProgressTrack'),
    quizProgressFill: $('quizProgressFill'),
    bottomNav: $('bottomNav'),
    quizBottomBar: $('quizBottomBar'),

    // Views
    viewSubjects: $('viewSubjects'),
    viewHome: $('viewHome'),
    viewExamSetup: $('viewExamSetup'),
    viewQuiz: $('viewQuiz'),
    viewResult: $('viewResult'),
    viewBank: $('viewBank'),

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
    chapterList: $('chapterList'),
    legalCardTitle: $('legalCardTitle'),
    legalList: $('legalList'),

    // Exam setup
    examCountGroup: $('examCountGroup'),
    examTimeGroup: $('examTimeGroup'),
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

    // Sheets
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
    setHaptic: $('setHaptic'),
    btnResetProgress: $('btnResetProgress'),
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
    const { theme, font, instantFeedback, autoScrollExp, haptic: useHaptic } = store.settings;
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-font', font);
    els.metaThemeColor.setAttribute('content', theme === 'dark' ? '#0b1120' : '#1d4ed8');

    els.fontSizeSeg.querySelectorAll('button').forEach((b) => {
      b.classList.toggle('active', b.dataset.font === font);
    });
    els.setInstantFeedback.checked = instantFeedback;
    els.setAutoScrollExp.checked = autoScrollExp;
    els.setHaptic.checked = useHaptic;
  }

  // ---- Navigation ----
  function switchView(viewName) {
    currentView = viewName;
    [els.viewSubjects, els.viewHome, els.viewExamSetup, els.viewQuiz, els.viewResult, els.viewBank].forEach((v) =>
      v.classList.remove('active')
    );

    const isSubjects = viewName === 'subjects';
    const isQuiz = viewName === 'quiz';
    const isResult = viewName === 'result';

    els.btnBack.classList.toggle('hidden', isSubjects || viewName === 'examSetup' || viewName === 'bank');
    els.bottomNav.classList.toggle('hidden', isSubjects || isQuiz || isResult);
    els.quizBottomBar.classList.toggle('hidden', !isQuiz);
    els.quizProgressTrack.classList.toggle('hidden', !isQuiz);
    if (!isQuiz) {
      els.examTimer.classList.add('hidden');
      stopExamTimer();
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
    }

    els.bottomNav.querySelectorAll('.nav-item').forEach((item) => {
      const tab = item.dataset.tab;
      const active =
        (tab === 'home' && viewName === 'home') ||
        (tab === 'exam' && viewName === 'examSetup') ||
        (tab === 'bank' && viewName === 'bank');
      item.classList.toggle('active', active);
    });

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
                <span>${chCount} ${s.id === 'thue' ? 'chương' : 'phần'}</span>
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
    els.qaLawUpdated.classList.toggle('hidden', !hasLawUpdated);
    els.qaPracticeAllQuick.classList.toggle('hidden', hasLawUpdated);
    if (hasLawUpdated) {
      els.qaLawCount.textContent = `${DATA.meta.lawUpdatedCount} câu đổi theo luật mới`;
    } else {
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
  }

  // ---- EXAM SETUP RENDERING ----
  function renderExamSetup() {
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
    if (q.lawUpdated) {
      tags.push('<span class="q-tag q-tag-law">⚡ Cập nhật luật mới</span>');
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

      els.expBody.textContent = q.explanation;

      if (q.legalRef) {
        els.expRef.classList.remove('hidden');
        els.expRefText.textContent = q.legalRef;
      } else {
        els.expRef.classList.add('hidden');
      }
    } else {
      els.explanationBox.classList.add('hidden');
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

    if (session.mode === 'practice' && store.settings.instantFeedback && store.settings.autoScrollExp) {
      setTimeout(() => {
        els.explanationBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 60);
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
    if (newIdx < 0 || newIdx >= session.items.length) return;
    session.index = newIdx;
    if (session.mode !== 'review') {
      store.activeSession = session;
      saveStore();
    }
    renderCurrentQuestion();
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
    document.body.style.overflow = '';
  }

  function openQuestionMap() {
    if (!session) return;
    const answered = Object.keys(session.answers).length;
    els.mapSheetTitle.textContent = `Danh sách câu hỏi (${answered}/${session.items.length})`;
    els.btnSubmitExamMap.classList.toggle('hidden', session.submitted);
    els.btnSubmitExamMap.textContent = session.mode === 'exam' ? 'Nộp bài' : 'Kết thúc';

    const showFeedback = session.submitted || (session.mode === 'practice' && store.settings.instantFeedback);

    els.mapGrid.innerHTML = session.items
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

    openSheet(els.sheetMap);
  }

  // ---- BANK / SEARCH VIEW ----
  function renderBankFilters() {
    const total = ALL_QUESTIONS.length;
    const hasLaw = (DATA.meta.lawUpdatedCount || 0) > 0;
    const pills = [
      { key: 'all', label: `Tất cả (${total})` },
      ...(hasLaw ? [{ key: 'law', label: `⚡ Luật mới (${DATA.meta.lawUpdatedCount})` }] : []),
      { key: 'wrong', label: '🔁 Hay sai' },
      { key: 'saved', label: '⭐ Đánh dấu' },
      ...DATA.chapters.map((ch) => ({
        key: `ch${ch.chapter}`,
        label: currentSubject.id === 'thue' ? `Ch.${ch.chapter}` : ch.shortTitle,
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
      if (bankFilter === 'law' && !q.lawUpdated) return false;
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
              <div>${escapeHtml(q.explanation)}</div>
              ${
                q.legalRef
                  ? `<div class="exp-ref"><strong>Căn cứ:</strong> ${escapeHtml(q.legalRef)}</div>`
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
    // Bottom nav
    els.bottomNav.addEventListener('click', (e) => {
      const btn = e.target.closest('.nav-item');
      if (!btn) return;
      const tab = btn.dataset.tab;
      if (tab === 'home') switchView('home');
      else if (tab === 'exam') switchView('examSetup');
      else if (tab === 'bank') switchView('bank');
    });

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
    els.setHaptic.addEventListener('change', (e) => {
      store.settings.haptic = e.target.checked;
      saveStore();
    });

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
      startSession({
        mode: 'practice',
        title: `Ôn tập toàn bộ ${ALL_QUESTIONS.length} câu`,
        questions: ALL_QUESTIONS,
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

    els.btnPracticeAll.addEventListener('click', () => {
      startSession({
        mode: 'practice',
        title: `Ôn tập toàn bộ ${ALL_QUESTIONS.length} câu`,
        questions: ALL_QUESTIONS,
      });
    });

    // Chapter click
    els.chapterList.addEventListener('click', (e) => {
      const card = e.target.closest('.chapter-card');
      if (!card) return;
      const chNum = Number(card.dataset.chapter);
      const ch = CHAPTER_MAP[chNum];
      startSession({
        mode: 'practice',
        title: `Chương ${ch.chapter}: ${ch.shortTitle}`,
        questions: ch.questions,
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
      const pool = ALL_QUESTIONS.filter((q) => examConfig.chapters.includes(q.chapter));
      const picked = shuffleArray(pool).slice(0, Math.min(examConfig.count, pool.length));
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
      if (currentView !== 'quiz' || !session) return;
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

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
      }
    });

    bindSwipeGestures();
  }

  // ---- Auto-Update Checker (Zero-Cache Hassle) ----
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
        await Promise.all(regs.map((r) => r.unregister()));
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
  checkLatestVersion();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkLatestVersion();
  });
})();

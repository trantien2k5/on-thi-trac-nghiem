/* ==========================================================================
   Quiz Engine: Session, Timer, Per-Option Reasons, Results & Navigation Map
   ========================================================================== */
(function (App) {
  'use strict';

  const { els, state, utils } = App;

  function getItemKey(sessionObj, item) {
    if (!item) return '';
    return item.uid ? item.uid : item.id;
  }

  function buildSessionItems(questions, shouldShuffleOpts, smartTagsMap = null) {
    return questions.map((q) => {
      const tag = smartTagsMap && smartTagsMap[q.id] ? smartTagsMap[q.id] : '';
      return App.ai.makeQuizItem(q, shouldShuffleOpts, tag, false);
    });
  }

  function commitSessionProgress(sessionObj) {
    if (!sessionObj || !Array.isArray(sessionObj.items) || !sessionObj.answers) return;
    if (!sessionObj.recorded || typeof sessionObj.recorded !== 'object') {
      sessionObj.recorded = {};
    }
    sessionObj.items.forEach((item) => {
      const q = item && state.QUESTION_MAP[item.id];
      if (!q) return;
      const ansKey = getItemKey(sessionObj, item);
      const ans = sessionObj.answers[ansKey];
      if (ans && !sessionObj.recorded[ansKey]) {
        const isRight = ans === q.answer;
        recordAnswerProgress(q.id, isRight);
        App.ai.updateSmartMemoryStats(q, isRight, 0);
        sessionObj.recorded[ansKey] = true;
      }
    });
  }

  function persistActiveSession(s = state.session) {
    if (!s || s.submitted || s.mode === 'review') return;
    s.updatedAt = Date.now();
    state.store.activeSession = s;
    if (s.deckKey) {
      if (!state.store.savedSessions || typeof state.store.savedSessions !== 'object') {
        state.store.savedSessions = {};
      }
      state.store.savedSessions[s.deckKey] = s;
    }
    App.saveStore();
  }

  function clearSavedDeckSession(deckKey) {
    if (!deckKey || !state.store) return;
    if (state.store.savedSessions && state.store.savedSessions[deckKey]) {
      delete state.store.savedSessions[deckKey];
    }
    if (state.store.activeSession && state.store.activeSession.deckKey === deckKey) {
      state.store.activeSession = null;
    }
  }

  function getSavedDeckSession(deckKey) {
    const store = state.store;
    if (!store || !deckKey) return null;
    let raw = store.savedSessions && store.savedSessions[deckKey];
    if ((!raw || raw.submitted) && store.activeSession && !store.activeSession.submitted && store.activeSession.deckKey === deckKey) {
      raw = store.activeSession;
    }
    if (!raw || raw.submitted || !Array.isArray(raw.items)) return null;
    const validItems = raw.items.filter((it) => it && state.QUESTION_MAP[it.id]);
    if (!validItems.length) return null;
    const currentIdx = Math.max(0, Math.min(Number(raw.index) || 0, validItems.length - 1));
    const answeredCount = validItems.filter((it) => {
      const k = raw.mode === 'exam' ? it.id : getItemKey(raw, it);
      return Boolean(raw.answers && raw.answers[k]);
    }).length;
    return {
      session: raw,
      deckKey,
      mode: raw.mode,
      title: raw.title,
      currentIdx,
      currentNum: currentIdx + 1,
      totalNum: validItems.length,
      answeredCount,
      remainingSec: Number(raw.remainingSec) || 0,
      updatedAt: Number(raw.updatedAt) || Number(raw.startedAt) || 0,
    };
  }

  function startSession({ mode, title, questions, durationSec = 0, shuffleOptions = false, reviewOnly = false, loopUntilMastered = false, smartTagsMap = null, deckKey = '' }) {
    if (!questions.length) {
      utils.showToast('Không có câu hỏi nào trong danh sách này!');
      return;
    }

    if (
      mode !== 'review' &&
      state.store.activeSession &&
      (state.store.activeSession.mode === 'practice' || state.store.activeSession.mode === 'smart') &&
      !state.store.activeSession.submitted
    ) {
      commitSessionProgress(state.store.activeSession);
    }

    state.mapFilter = 'all';
    state.lastExamRound = 0;

    state.session = {
      mode,
      title,
      deckKey: !reviewOnly && !loopUntilMastered && typeof deckKey === 'string' ? deckKey : '',
      updatedAt: Date.now(),
      items: buildSessionItems(questions, shuffleOptions, smartTagsMap),
      index: 0,
      answers: {},
      recorded: {},
      eliminated: {},
      guessIds: [],
      loopUntilMastered: Boolean(loopUntilMastered),
      startedAt: Date.now(),
      durationSec,
      remainingSec: durationSec,
      submitted: reviewOnly,
    };

    if (mode !== 'review') {
      persistActiveSession(state.session);
      if (typeof App.touchRecentSubject === 'function') {
        App.touchRecentSubject(state.currentSubject.id);
      }
    }

    enterQuizView();
  }

  function startSmartPractice() {
    if (!state.ALL_QUESTIONS.length) {
      utils.showToast('Chưa có câu hỏi trong môn học này!');
      return;
    }
    if (
      state.store.activeSession &&
      (state.store.activeSession.mode === 'practice' || state.store.activeSession.mode === 'smart') &&
      !state.store.activeSession.submitted
    ) {
      commitSessionProgress(state.store.activeSession);
    }

    state.mapFilter = 'all';
    state.lastExamRound = 0;

    const items = App.ai.buildSmartBatch(state.ALL_QUESTIONS, Math.min(15, state.ALL_QUESTIONS.length));
    state.session = {
      mode: 'smart',
      title: 'Luyện tập thông minh',
      deckKey: '',
      updatedAt: Date.now(),
      items,
      index: 0,
      answers: {},
      recorded: {},
      eliminated: {},
      guessIds: [],
      loopUntilMastered: false,
      startedAt: Date.now(),
      durationSec: 0,
      remainingSec: 0,
      submitted: false,
    };

    persistActiveSession(state.session);
    if (typeof App.touchRecentSubject === 'function') {
      App.touchRecentSubject(state.currentSubject.id);
    }
    enterQuizView();
  }

  function resumeSavedSession(customOrDeckKey = null) {
    let saved = null;
    if (typeof customOrDeckKey === 'string' && customOrDeckKey) {
      const found = getSavedDeckSession(customOrDeckKey);
      saved = found ? found.session : null;
    } else if (customOrDeckKey && typeof customOrDeckKey === 'object') {
      saved = customOrDeckKey;
    } else {
      saved = state.store.activeSession;
    }
    if (!saved || !Array.isArray(saved.items)) return;

    const validItems = saved.items.filter((it) => it && state.QUESTION_MAP[it.id]);
    if (!validItems.length) {
      if (saved.deckKey) clearSavedDeckSession(saved.deckKey);
      else state.store.activeSession = null;
      App.saveStore();
      utils.showToast('Bài làm cũ không còn câu hỏi hợp lệ — hãy chọn bài mới nhé!');
      App.fn.renderHome();
      return;
    }

    if (
      state.store.activeSession &&
      state.store.activeSession !== saved &&
      (state.store.activeSession.mode === 'practice' || state.store.activeSession.mode === 'smart') &&
      !state.store.activeSession.submitted
    ) {
      commitSessionProgress(state.store.activeSession);
    }

    saved.items = validItems;
    saved.answers = saved.answers && typeof saved.answers === 'object' ? saved.answers : {};
    saved.recorded = saved.recorded && typeof saved.recorded === 'object' ? saved.recorded : {};
    saved.eliminated = saved.eliminated && typeof saved.eliminated === 'object' ? saved.eliminated : {};
    saved.guessIds = Array.isArray(saved.guessIds) ? saved.guessIds : [];
    saved.loopUntilMastered = Boolean(saved.loopUntilMastered);
    saved.index = Math.max(0, Math.min(Number(saved.index) || 0, validItems.length - 1));
    state.mapFilter = 'all';
    state.lastExamRound = 0;
    state.session = saved;
    persistActiveSession(saved);
    if (typeof App.touchRecentSubject === 'function') {
      App.touchRecentSubject(state.currentSubject.id);
    }
    enterQuizView();
  }

  function enterQuizView() {
    state.showExpDetail = false;
    state.expExpanded = false;
    App.fn.switchView('quiz');
    const s = state.session;
    App.fn.setHeaderTitle(s.title, s.mode === 'exam' && !s.submitted ? 'Thi thử' : '');

    if (s.mode === 'exam' && !s.submitted && s.durationSec > 0) {
      startExamTimer();
    } else {
      stopExamTimer();
      els.examTimer.classList.add('hidden');
    }

    syncQuizToolButtons();
    renderCurrentQuestion();
  }

  function syncQuizToolButtons() {
    const s = state.session;
    const isPracticeLike = s && (s.mode === 'practice' || s.mode === 'smart') && !s.submitted;
    const settings = state.store.settings || {};
    if (els.btnToggleRecallQuiz) {
      els.btnToggleRecallQuiz.classList.toggle('hidden', !isPracticeLike);
      els.btnToggleRecallQuiz.setAttribute('aria-pressed', String(Boolean(settings.recall15s)));
    }
    if (els.btnToggleKwQuiz) {
      els.btnToggleKwQuiz.setAttribute('aria-pressed', String(Boolean(settings.keywordHighlight)));
    }
  }

  function getExamRoundInfo(s) {
    if (!s || s.mode !== 'exam' || s.submitted || !s.durationSec) return null;
    const elapsedRatio = Math.max(0, Math.min(1, (s.durationSec - s.remainingSec) / s.durationSec));
    if (elapsedRatio < 0.5) {
      return {
        round: 1,
        pct: Math.round(elapsedRatio * 100),
        cls: 'round-1',
        title: '⚡ Vòng 1 (50% đầu): Quét nhanh câu dễ',
        tip: 'Chắc mới khoanh; gặp câu tính dài/khó bấm ☆ bỏ qua ngay.',
      };
    }
    if (elapsedRatio < 0.85) {
      return {
        round: 2,
        pct: Math.round(elapsedRatio * 100),
        cls: 'round-2',
        title: '🧮 Vòng 2 (35% giữa): Bấm máy & Xử lý tình huống',
        tip: 'Lọc "Chưa làm" / "Đánh dấu" để giải các câu đã bỏ qua.',
      };
    }
    return {
      round: 3,
      pct: Math.round(elapsedRatio * 100),
      cls: 'round-3',
      title: '🛡️ Vòng 3 (15% cuối): Chốt hạ & Soát chéo',
      tip: 'Khoanh hết câu trống; phân vân 50/50 giữ nguyên lựa chọn đầu.',
    };
  }

  function renderExamRoundBars() {
    const info = getExamRoundInfo(state.session);
    const targets = [els.pcExamRoundBar, els.mobileExamRoundBar].filter(Boolean);
    if (!info) {
      targets.forEach((el) => el.classList.add('hidden'));
      return;
    }
    if (state.lastExamRound && info.round > state.lastExamRound) {
      if (info.round === 2) {
        utils.showToast('🧮 Vào Vòng 2 (35% giữa): Xử lý câu tính toán & câu đã đánh dấu!', 3000);
      } else if (info.round === 3) {
        utils.showToast('🛡️ Vào Vòng 3 (15% cuối): Khoanh hết câu trống, không để sót câu nào!', 3200);
      }
    }
    state.lastExamRound = info.round;
    const html = `
      <div class="exam-round-head">
        <strong>${info.title}</strong>
      </div>
      <div class="exam-round-tip">${info.tip}</div>
    `;
    targets.forEach((el) => {
      el.className = `exam-round-bar ${info.cls}`;
      el.innerHTML = html;
    });
  }

  function stopRecallTimer() {
    if (state.recallTimerInterval) {
      clearInterval(state.recallTimerInterval);
      state.recallTimerInterval = null;
    }
  }

  function updateRecallTimerBadge(isAnswered) {
    const el = els.recallTimerBadge;
    const s = state.session;
    const active =
      Boolean(el) &&
      Boolean(s) &&
      !s.submitted &&
      (s.mode === 'practice' || s.mode === 'smart') &&
      Boolean(state.store.settings && state.store.settings.recall15s) &&
      !isAnswered;

    if (!el) return;
    if (!active) {
      el.classList.add('hidden');
      el.classList.remove('is-warn', 'is-expired');
      return;
    }
    el.classList.remove('hidden');
    if (state.recallSecLeft <= 0) {
      el.textContent = '⚡ Hết 15s — Chọn ngay!';
      el.classList.remove('is-warn');
      el.classList.add('is-expired');
    } else {
      el.textContent = `⏱ ${state.recallSecLeft}s`;
      el.classList.toggle('is-warn', state.recallSecLeft <= 5);
      el.classList.remove('is-expired');
    }
  }

  function startRecallTimer(isAnswered) {
    stopRecallTimer();
    const s = state.session;
    const shouldRun =
      Boolean(s) &&
      !s.submitted &&
      (s.mode === 'practice' || s.mode === 'smart') &&
      Boolean(state.store.settings && state.store.settings.recall15s) &&
      !isAnswered;

    if (!shouldRun) {
      updateRecallTimerBadge(true);
      return;
    }
    state.recallSecLeft = 15;
    updateRecallTimerBadge(false);
    state.recallTimerInterval = setInterval(() => {
      if (!state.session || state.session.submitted || !state.store.settings.recall15s) {
        stopRecallTimer();
        updateRecallTimerBadge(true);
        return;
      }
      state.recallSecLeft = Math.max(0, state.recallSecLeft - 1);
      updateRecallTimerBadge(false);
      if (state.recallSecLeft <= 0) {
        stopRecallTimer();
      }
    }, 1000);
  }

  function startExamTimer() {
    stopExamTimer();
    els.examTimer.classList.remove('hidden');
    updateTimerDisplay();
    state.examTimerInterval = setInterval(() => {
      const s = state.session;
      if (!s || s.submitted) {
        stopExamTimer();
        return;
      }
      s.remainingSec -= 1;
      updateTimerDisplay();
      renderExamRoundBars();
      if (s.remainingSec % 5 === 0) {
        persistActiveSession(s);
      }
      if (s.remainingSec <= 0) {
        stopExamTimer();
        utils.showToast('⏰ Đã hết thời gian làm bài! Hệ thống tự động nộp bài.');
        submitSession();
      }
    }, 1000);
  }

  function stopExamTimer() {
    if (state.examTimerInterval) {
      clearInterval(state.examTimerInterval);
      state.examTimerInterval = null;
    }
  }

  function updateTimerDisplay() {
    els.examTimerText.textContent = utils.formatTime(state.session.remainingSec);
    els.examTimer.classList.toggle('urgent', state.session.remainingSec <= 120);
  }

  function formatInlineMarkdown(text) {
    return utils.escapeHtml(text || '').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  }

  function renderOptionReasonsHtml(q, optOrder, userAns) {
    const reasons = q && q.optionReasons;
    if (!reasons || typeof reasons !== 'object') {
      return formatInlineMarkdown((q && q.explanation) || '');
    }
    const displayLetters = ['A', 'B', 'C', 'D'];
    const order = Array.isArray(optOrder) && optOrder.length ? optOrder : displayLetters;
    const summaryHtml = q.explanation
      ? `<div class="exp-summary">${formatInlineMarkdown(q.explanation)}</div>`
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
            <p class="exp-reason-text">${formatInlineMarkdown(reasonText)}</p>
          </div>
        `;
      })
      .join('');

    if (!itemsHtml) {
      return formatInlineMarkdown(q.explanation || '');
    }
    return `${summaryHtml}<div class="exp-reasons-list">${itemsHtml}</div>`;
  }

  function formatExamQuestionText(text) {
    const highlightTraps = Boolean(state.store && state.store.settings && state.store.settings.keywordHighlight);
    return utils.highlightExamKeywords(text || '', highlightTraps);
  }

  function toggleOptionElimination(origLetter, targetIdx = null) {
    const s = state.session;
    if (!s || s.submitted || !origLetter) return;
    const idx = typeof targetIdx === 'number' && !Number.isNaN(targetIdx) ? targetIdx : s.index;
    const item = s.items[idx];
    const q = item && state.QUESTION_MAP[item.id];
    if (!q) return;

    const itemKey = s.mode === 'exam' ? q.id : getItemKey(s, item);
    if (!s.eliminated || typeof s.eliminated !== 'object') s.eliminated = {};
    const list = Array.isArray(s.eliminated[itemKey]) ? s.eliminated[itemKey].slice() : [];
    const pos = list.indexOf(origLetter);
    if (pos >= 0) {
      list.splice(pos, 1);
    } else {
      list.push(origLetter);
      if (s.answers && s.answers[itemKey] === origLetter) {
        delete s.answers[itemKey];
      }
    }
    if (list.length) s.eliminated[itemKey] = list;
    else delete s.eliminated[itemKey];

    utils.haptic(8);
    persistActiveSession(s);

    if (s.mode === 'exam' && els.examA4Sheet) {
      updateA4QuestionOption(idx);
      renderPcLiveMap();
    } else {
      renderCurrentQuestion();
    }
  }

  function renderA4ExamSheet() {
    const s = state.session;
    if (!s || !els.examA4Sheet) return;
    const total = s.items.length;
    const answered = Object.keys(s.answers || {}).length;
    const subName =
      state.currentSubject && state.currentSubject.data && state.currentSubject.data.meta
        ? state.currentSubject.data.meta.title
        : state.currentSubject.label;
    const timeStr = s.durationSec > 0 ? `${Math.round(s.durationSec / 60)} phút` : 'Không giới hạn';
    const displayLetters = ['A', 'B', 'C', 'D'];
    const highlightTraps = Boolean(state.store && state.store.settings && state.store.settings.keywordHighlight);

    const qBlocks = s.items
      .map((item, idx) => {
        const q = item && state.QUESTION_MAP[item.id];
        if (!q) return '';
        const userAns = s.answers[q.id];
        const elimList = (s.eliminated && s.eliminated[q.id]) || [];
        const isBookmarked = state.store.bookmarks.includes(q.id);
        const isFocused = idx === s.index;
        const isRight = Boolean(userAns) && userAns === q.answer;

        const optsHtml = item.optOrder
          .map((origLetter, optIdx) => {
            const dispLetter = displayLetters[optIdx];
            const isSelected = userAns === origLetter;
            const isCorrect = q.answer === origLetter;
            const isElim = !s.submitted && elimList.includes(origLetter);
            let cls = 'option-btn a4-opt-btn';
            if (s.submitted) {
              if (isCorrect) cls += ' correct';
              else if (isSelected && !isCorrect) cls += ' wrong';
              else cls += ' dimmed';
            } else {
              if (isSelected) cls += ' selected';
              if (isElim) cls += ' eliminated';
            }
            const elimBtn = s.submitted
              ? ''
              : `<button type="button" class="opt-elim-btn${isElim ? ' active' : ''}" data-qidx="${idx}" data-orig="${origLetter}" title="Loại trừ đáp án ${dispLetter} (hoặc chuột phải)" aria-label="Loại trừ đáp án ${dispLetter}">${isElim ? '↩' : '✕'}</button>`;
            return `
              <div class="option-row">
                <button type="button" class="${cls}" data-qidx="${idx}" data-orig="${origLetter}" ${s.submitted ? 'disabled' : ''}>
                  <span class="option-letter">${dispLetter}.</span>
                  <span class="option-content">${utils.highlightExamKeywords(q.options[origLetter], highlightTraps)}</span>
                </button>
                ${elimBtn}
              </div>
            `;
          })
          .join('');

        let gradedHtml = '';
        if (s.submitted) {
          const correctDispLetter = displayLetters[item.optOrder.indexOf(q.answer)] || q.answer;
          const badgeText = !userAns ? 'Bỏ trống' : isRight ? '✓ Đúng' : '✕ Sai';
          gradedHtml = `
            <div class="a4-q-graded">
              <div class="a4-q-graded-head">
                <span class="exp-badge ${isRight ? 'ok' : 'bad'}">${badgeText}</span>
                <span class="a4-q-correct-ans">Đáp án đúng: <strong>${correctDispLetter}</strong></span>
              </div>
              <div class="a4-q-exp">${renderOptionReasonsHtml(q, item.optOrder, userAns)}</div>
              ${q.legalRef ? `<div class="a4-q-ref"><strong>Căn cứ:</strong> ${utils.escapeHtml(q.legalRef)}</div>` : ''}
            </div>
          `;
        }

        return `
          <div class="a4-q${isFocused ? ' is-focused' : ''}" id="a4q_${idx}" data-qidx="${idx}">
            <div class="a4-q-head">
              <div class="a4-q-stem"><strong>Câu ${idx + 1}.</strong> ${formatExamQuestionText(q.question)}</div>
              <button type="button" class="a4-q-bm${isBookmarked ? ' active' : ''}" data-qid="${q.id}" title="Đánh dấu câu này" aria-label="Đánh dấu câu ${idx + 1}">${isBookmarked ? '★' : '☆'}</button>
            </div>
            <div class="options-list a4-opts">${optsHtml}</div>
            ${gradedHtml}
          </div>
        `;
      })
      .join('');

    els.examA4Sheet.innerHTML = `
      <header class="a4-paper-header">
        <div class="a4-paper-org">${utils.escapeHtml(subName.toUpperCase())}</div>
        <h2 class="a4-paper-title">${utils.escapeHtml(s.title)}</h2>
        <div class="a4-paper-meta">
          <span>Thời gian làm bài: <strong>${timeStr}</strong></span>
          <span>Số câu hỏi: <strong>${total} câu</strong></span>
          <span class="a4-q-progress" id="a4ProgressCount">Đã làm: <strong>${answered}/${total}</strong></span>
        </div>
        ${s.submitted ? '' : '<p class="a4-paper-note">Thí sinh chọn một phương án đúng nhất (A, B, C hoặc D) cho mỗi câu hỏi.</p>'}
      </header>
      <div class="a4-q-list">${qBlocks}</div>
      <footer class="a4-paper-end">— HẾT —</footer>
    `;
    state._a4RenderKey = `${s.startedAt}_${total}_${s.submitted ? 1 : 0}_${highlightTraps ? 1 : 0}`;
  }

  function updateA4QuestionOption(qIdx) {
    const s = state.session;
    if (!s || !els.examA4Sheet) return;
    const item = s.items[qIdx];
    const q = item && state.QUESTION_MAP[item.id];
    if (!q) return;
    const qEl = els.examA4Sheet.querySelector(`.a4-q[data-qidx="${qIdx}"]`);
    if (qEl) {
      const userAns = s.answers[q.id];
      const elimList = (s.eliminated && s.eliminated[q.id]) || [];
      qEl.querySelectorAll('.a4-opt-btn').forEach((btn) => {
        const orig = btn.dataset.orig;
        btn.classList.toggle('selected', orig === userAns);
        btn.classList.toggle('eliminated', !s.submitted && elimList.includes(orig));
      });
      qEl.querySelectorAll('.opt-elim-btn').forEach((btn) => {
        const isElim = elimList.includes(btn.dataset.orig);
        btn.classList.toggle('active', isElim);
        btn.textContent = isElim ? '↩' : '✕';
      });
    }
    const answered = Object.keys(s.answers || {}).length;
    const total = s.items.length;
    const progEl = document.getElementById('a4ProgressCount');
    if (progEl) progEl.innerHTML = `Đã làm: <strong>${answered}/${total}</strong>`;
    els.quizProgressFill.style.width = `${(answered / Math.max(1, total)) * 100}%`;
    els.quizCounter.textContent = `Đã làm ${answered} / ${total}`;
    els.qbarMapLabel.textContent = `${answered}/${total}`;
  }

  function renderCurrentQuestion() {
    const s = state.session;
    if (!s || !Array.isArray(s.items) || !s.items.length) return;
    if (s.index < 0 || s.index >= s.items.length) s.index = 0;
    const item = s.items[s.index];
    const q = item && state.QUESTION_MAP[item.id];
    if (!q) return;
    const total = s.items.length;
    const isA4Exam = s.mode === 'exam' && Boolean(els.examA4Sheet);

    if (els.appShell) {
      els.appShell.classList.toggle('in-exam-a4', isA4Exam);
    }
    if (els.examA4Sheet) {
      els.examA4Sheet.classList.toggle('hidden', !isA4Exam);
    }
    if (els.questionCard) {
      els.questionCard.classList.toggle('hidden', isA4Exam);
    }

    if (isA4Exam) {
      if (els.appShell) els.appShell.classList.remove('has-feedback');
      stopRecallTimer();
      updateRecallTimerBadge(true);
      syncQuizToolButtons();
      const kwFlag = state.store && state.store.settings && state.store.settings.keywordHighlight ? 1 : 0;
      const expectedKey = `${s.startedAt}_${total}_${s.submitted ? 1 : 0}_${kwFlag}`;
      if (state._a4RenderKey !== expectedKey || !els.examA4Sheet.innerHTML) {
        renderA4ExamSheet();
      }
      const answered = Object.keys(s.answers || {}).length;
      els.quizProgressFill.style.width = `${(answered / Math.max(1, total)) * 100}%`;
      els.quizCounter.textContent = `Đã làm ${answered} / ${total}`;
      els.qbarMapLabel.textContent = `${answered}/${total}`;
      els.quizTags.innerHTML = '<span class="q-tag">Giấy thi A4</span>';
      if (els.quizQuickResult) els.quizQuickResult.classList.add('hidden');
      if (els.quickNoteBar) els.quickNoteBar.classList.add('hidden');
      els.explanationBox.classList.add('hidden');
      els.btnPrevQ.disabled = true;
      els.btnNextLabel.textContent = s.submitted ? 'Kết quả' : 'Nộp bài';
      els.btnBookmarkQ.classList.toggle('bookmarked', state.store.bookmarks.includes(q.id));
      renderExamRoundBars();
      renderPcLiveMap();
      return;
    }

    const itemKey = getItemKey(s, item);
    const userAns = s.answers[itemKey];
    const isPracticeLike = s.mode === 'practice' || s.mode === 'smart';
    const showFeedback =
      s.submitted || (isPracticeLike && state.store.settings.instantFeedback && Boolean(userAns));
    const showExp = showFeedback && Boolean(state.showExpDetail);
    const highlightTraps = Boolean(state.store && state.store.settings && state.store.settings.keywordHighlight);
    const elimList = (s.eliminated && s.eliminated[itemKey]) || [];
    const savedNote = (state.store.notes && state.store.notes[q.id]) || '';

    syncQuizToolButtons();
    renderExamRoundBars();
    if (!userAns && !s.submitted) {
      state.questionShownAt = Date.now();
    }
    startRecallTimer(Boolean(userAns) || showFeedback);

    if (els.appShell) {
      els.appShell.classList.toggle('has-feedback', showExp);
    }

    const chObj = state.CHAPTER_MAP[q.chapter];
    const pct = ((s.index + 1) / total) * 100;
    els.quizProgressFill.style.width = `${pct}%`;
    const unitLbl = (state.currentSubject && state.currentSubject.unitLabel) || 'Chương';
    els.quizCounter.textContent = `${unitLbl} ${q.chapter}: ${chObj.shortTitle}`;
    els.qbarMapLabel.textContent = `${s.index + 1}/${total}`;

    const tags = [];
    if (item.smartTag && s.mode !== 'exam') {
      tags.push(`<span class="q-tag q-tag-mode">${utils.escapeHtml(item.smartTag)}</span>`);
    } else if (s.mode === 'smart') {
      tags.push('<span class="q-tag q-tag-mode">🧠 Tự động</span>');
    }
    if (s.loopUntilMastered) {
      const remCount = s.items.slice(s.index).filter((it) => !s.answers[getItemKey(s, it)]).length;
      tags.push(`<span class="q-tag q-tag-master">🎯 Đúng 100% (còn ${remCount})</span>`);
    }
    if (q.isCore && !String(item.smartTag || '').includes('Trọng tâm')) {
      tags.push('<span class="q-tag q-tag-core">Trọng tâm</span>');
    }
    if (q.lawUpdated) tags.push('<span class="q-tag q-tag-law">Luật mới</span>');
    if (!showFeedback && savedNote) tags.push('<span class="q-tag q-tag-note">📝 Có ghi chú</span>');
    if (s.mode === 'review') tags.push('<span class="q-tag q-tag-mode">Xem lại</span>');
    els.quizTags.innerHTML = tags.join('<span class="q-tag-sep">·</span>');

    els.qChapterLabel.textContent = '';
    els.qText.innerHTML = `<strong class="q-num-inline">Câu ${s.index + 1}.</strong> ${formatExamQuestionText(q.question)}`;

    const displayLetters = ['A', 'B', 'C', 'D'];
    const canEliminate = !s.submitted && !(showFeedback && isPracticeLike);
    els.optionsList.innerHTML = item.optOrder
      .map((origLetter, idx) => {
        const dispLetter = displayLetters[idx];
        const optText = q.options[origLetter];
        const isSelected = userAns === origLetter;
        const isCorrect = q.answer === origLetter;
        const isElim = canEliminate && elimList.includes(origLetter);

        let cls = 'option-btn';
        if (showFeedback) {
          if (isCorrect) cls += ' correct';
          else if (isSelected && !isCorrect) cls += ' wrong';
          else cls += ' dimmed';
        } else {
          if (isSelected) cls += ' selected';
          if (isElim) cls += ' eliminated';
        }

        const disabled = canEliminate ? '' : 'disabled';
        const elimBtn = canEliminate
          ? `<button type="button" class="opt-elim-btn${isElim ? ' active' : ''}" data-orig="${origLetter}" title="Loại trừ đáp án ${dispLetter} (hoặc chuột phải)" aria-label="Loại trừ đáp án ${dispLetter}">${isElim ? '↩' : '✕'}</button>`
          : '';
        return `
          <div class="option-row">
            <button type="button" class="${cls}" data-orig="${origLetter}" ${disabled}>
              <span class="option-letter">${dispLetter}.</span>
              <span class="option-content">${utils.highlightExamKeywords(optText, highlightTraps)}</span>
            </button>
            ${elimBtn}
          </div>
        `;
      })
      .join('');

    if (showFeedback) {
      const isRight = userAns === q.answer;
      const correctDispIdx = item.optOrder.indexOf(q.answer);
      const correctDispLetter = displayLetters[correctDispIdx] || q.answer;
      const statusText = !userAns ? 'Chưa trả lời' : isRight ? '✓ Chính xác' : '✕ Chưa chính xác';
      const statusCls = isRight ? 'exp-badge ok' : 'exp-badge bad';
      const isBookmarked = state.store.bookmarks.includes(q.id);

      if (els.quizQuickResult) {
        els.quizQuickResult.classList.remove('hidden');
        if (els.quizQuickBadge) {
          els.quizQuickBadge.textContent = statusText;
          els.quizQuickBadge.className = statusCls;
        }
        if (els.quizQuickAns) {
          els.quizQuickAns.textContent = isRight ? '' : `Đáp án đúng: ${correctDispLetter}`;
        }
        if (els.btnGuessSave) {
          const showGuessBtn = isRight && isPracticeLike;
          els.btnGuessSave.classList.toggle('hidden', !showGuessBtn);
          if (showGuessBtn) {
            els.btnGuessSave.classList.toggle('active', isBookmarked);
            els.btnGuessSave.textContent = isBookmarked ? '★ Đã lưu ôn lại' : '🎲 Đoán trúng? Lưu';
          }
        }
        if (els.btnToggleExpBox) {
          els.btnToggleExpBox.textContent = showExp ? '▴ Ẩn giải thích' : '💡 Giải thích';
          els.btnToggleExpBox.classList.toggle('active', showExp);
        }
      }
      if (els.quickNoteBar && els.quickNoteInput) {
        els.quickNoteBar.classList.remove('hidden');
        if (els.quickNoteInput.dataset.qid !== q.id) {
          els.quickNoteInput.value = savedNote;
          els.quickNoteInput.dataset.qid = q.id;
        } else if (savedNote && !els.quickNoteInput.value) {
          els.quickNoteInput.value = savedNote;
        }
      }

      if (showExp) {
        if (els.pcExpPlaceholder) els.pcExpPlaceholder.classList.add('hidden');
        els.explanationBox.classList.remove('hidden');
        els.expBadge.textContent = statusText;
        els.expBadge.className = statusCls;
        els.expCorrectAns.textContent = `Đáp án đúng: ${correctDispLetter}`;

        if (q.lawUpdated && q.lawNote) {
          els.lawUpdateAlert.classList.remove('hidden');
          els.lawUpdateText.textContent = q.lawNote;
        } else {
          els.lawUpdateAlert.classList.add('hidden');
        }

        els.expBody.innerHTML = renderOptionReasonsHtml(q, item.optOrder, userAns);

        const hasReasonsList = Boolean(q && q.optionReasons && typeof q.optionReasons === 'object');
        const hasSummary = Boolean(q && q.explanation);
        els.explanationBox.classList.toggle('is-right-pick', Boolean(userAns && isRight));
        els.explanationBox.classList.toggle('is-wrong-pick', Boolean(userAns && !isRight));
        els.explanationBox.classList.toggle('has-summary', hasSummary);
        els.explanationBox.classList.toggle('exp-expanded', Boolean(state.expExpanded));
        if (els.btnToggleExpMore) {
          els.btnToggleExpMore.classList.toggle('hidden', !hasReasonsList);
          els.btnToggleExpMore.textContent = state.expExpanded
            ? '▴ Thu gọn phân tích 4 đáp án'
            : '▾ Xem phân tích cả 4 đáp án';
        }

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
          if (els.pcExpPhTitle) {
            els.pcExpPhTitle.textContent = `${statusText}${isRight ? '' : ` • Đáp án đúng: ${correctDispLetter}`}`;
          }
          if (els.pcExpPhText) {
            els.pcExpPhText.textContent = 'Bấm nút bên dưới nếu bạn muốn xem phân tích và dẫn chứng chi tiết.';
          }
          if (els.btnPcShowExp) {
            els.btnPcShowExp.classList.remove('hidden');
          }
        }
      }
    } else {
      if (els.quizQuickResult) els.quizQuickResult.classList.add('hidden');
      if (els.quickNoteBar) els.quickNoteBar.classList.add('hidden');
      els.explanationBox.classList.add('hidden');
      if (els.pcExpPlaceholder) {
        els.pcExpPlaceholder.classList.remove('hidden');
        if (els.pcExpPhTitle) els.pcExpPhTitle.textContent = 'Giải thích & Dẫn chứng';
        if (els.pcExpPhText) {
          els.pcExpPhText.textContent =
            s.mode === 'exam'
              ? 'Chế độ Thi thử: đáp án đúng và giải thích sẽ sẵn sàng sau khi bạn nộp bài.'
              : 'Chọn một phương án bên trái để biết đúng/sai ngay.';
        }
        if (els.btnPcShowExp) {
          els.btnPcShowExp.classList.add('hidden');
        }
      }
    }

    els.btnPrevQ.disabled = s.index === 0;
    const isLast = s.index === total - 1;
    if (s.mode === 'smart' && !s.submitted) {
      els.btnNextLabel.textContent = 'Câu tiếp';
    } else if (isLast && !s.submitted) {
      els.btnNextLabel.textContent = s.mode === 'exam' ? 'Nộp bài' : 'Kết thúc';
    } else if (isLast && s.submitted) {
      els.btnNextLabel.textContent = 'Kết quả';
    } else {
      els.btnNextLabel.textContent = 'Tiếp';
    }

    els.btnBookmarkQ.classList.toggle('bookmarked', state.store.bookmarks.includes(q.id));
    renderPcLiveMap();
  }

  function recordAnswerProgress(qid, isRight) {
    const { store } = state;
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

  function selectOption(origLetter, targetIdx = null) {
    const s = state.session;
    if (!s || s.submitted) return;
    const idx = typeof targetIdx === 'number' && !Number.isNaN(targetIdx) ? targetIdx : s.index;
    const item = s.items[idx];
    const q = item && state.QUESTION_MAP[item.id];
    if (!q) return;

    if (s.mode === 'exam') {
      s.index = idx;
      s.answers[q.id] = origLetter;
      if (s.eliminated && Array.isArray(s.eliminated[q.id])) {
        s.eliminated[q.id] = s.eliminated[q.id].filter((l) => l !== origLetter);
        if (!s.eliminated[q.id].length) delete s.eliminated[q.id];
      }
      utils.haptic(10);
      persistActiveSession(s);
      if (els.examA4Sheet) {
        updateA4QuestionOption(idx);
        els.examA4Sheet.querySelectorAll('.a4-q').forEach((el, i) => {
          el.classList.toggle('is-focused', i === idx);
        });
      }
      els.btnBookmarkQ.classList.toggle('bookmarked', state.store.bookmarks.includes(q.id));
      renderPcLiveMap();
      return;
    }

    const ansKey = getItemKey(s, item);
    const isPracticeLike = s.mode === 'practice' || s.mode === 'smart';
    if (isPracticeLike && state.store.settings.instantFeedback && s.answers[ansKey]) {
      return;
    }

    if (!s.recorded || typeof s.recorded !== 'object') {
      s.recorded = {};
    }
    if (s.eliminated && Array.isArray(s.eliminated[ansKey])) {
      s.eliminated[ansKey] = s.eliminated[ansKey].filter((l) => l !== origLetter);
      if (!s.eliminated[ansKey].length) delete s.eliminated[ansKey];
    }
    s.answers[ansKey] = origLetter;
    const isRight = origLetter === q.answer;
    const elapsedMs = state.questionShownAt ? Date.now() - state.questionShownAt : 0;

    if (isPracticeLike && state.store.settings.instantFeedback) {
      stopRecallTimer();
      if (!s.recorded[ansKey]) {
        recordAnswerProgress(q.id, isRight);
        s.recorded[ansKey] = true;
      }
      if (!isRight) {
        state.showExpDetail = true;
      }
      if (s.mode === 'smart') {
        App.ai.updateSmartAfterAnswer(s, q, isRight, elapsedMs);
      } else {
        App.ai.updateSmartMemoryStats(q, isRight, elapsedMs);
        if (s.loopUntilMastered && !isRight) {
          const upcoming = s.items.slice(idx + 1);
          if (!upcoming.some((it) => it && it.id === q.id)) {
            s.items.push(App.ai.makeQuizItem(q, true, '↻ Làm lại đến khi đúng', true));
            utils.showToast('↻ Sai rồi — câu này đã xếp lại cuối lượt để làm lại!', 1800);
          }
        }
      }
      utils.haptic(isRight ? 18 : [35, 35, 35]);
    } else {
      stopRecallTimer();
      if (s.mode === 'smart' && !s.recorded[ansKey]) {
        recordAnswerProgress(q.id, isRight);
        s.recorded[ansKey] = true;
        App.ai.updateSmartAfterAnswer(s, q, isRight, elapsedMs);
      } else if (isPracticeLike && !s.recorded[ansKey]) {
        App.ai.updateSmartMemoryStats(q, isRight, elapsedMs);
      }
      utils.haptic(12);
    }

    persistActiveSession(s);
    renderCurrentQuestion();

    clearTimeout(state.autoAdvanceTimer);
    if (state.store.settings.autoAdvance && s.index < s.items.length - 1) {
      const shouldInstantExam = !state.store.settings.instantFeedback && s.mode !== 'smart';
      if (shouldInstantExam) {
        state.autoAdvanceTimer = setTimeout(() => goQuestion(s.index + 1), 320);
      } else if (isRight) {
        state.autoAdvanceTimer = setTimeout(() => goQuestion(s.index + 1), 1150);
      }
    }
  }

  function goQuestion(newIdx) {
    const s = state.session;
    if (!s) return;
    clearTimeout(state.autoAdvanceTimer);
    if (newIdx < 0 || newIdx >= s.items.length) return;
    state.showExpDetail = false;
    state.expExpanded = false;
    s.index = newIdx;
    persistActiveSession(s);
    if (s.mode === 'exam' && els.examA4Sheet) {
      els.examA4Sheet.querySelectorAll('.a4-q').forEach((el, i) => {
        el.classList.toggle('is-focused', i === newIdx);
      });
      const targetEl = document.getElementById(`a4q_${newIdx}`);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      els.btnBookmarkQ.classList.toggle(
        'bookmarked',
        state.store.bookmarks.includes(s.items[newIdx].id)
      );
      renderPcLiveMap();
      return;
    }
    renderCurrentQuestion();
    const mainCol = els.questionCard && els.questionCard.closest('.quiz-pc-main');
    if (mainCol) mainCol.scrollTop = 0;
    const expCol = els.explanationBox && els.explanationBox.closest('.quiz-pc-exp-col');
    if (expCol) expCol.scrollTop = 0;
    if (window.innerWidth < 960) {
      if (els.mainContent) els.mainContent.scrollTop = 0;
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }

  function jumpToNextUnansweredExam() {
    const s = state.session;
    if (!s || !s.items.length) return false;
    const total = s.items.length;
    for (let offset = 1; offset <= total; offset += 1) {
      const idx = (s.index + offset) % total;
      const item = s.items[idx];
      if (item && !s.answers[getItemKey(s, item)]) {
        goQuestion(idx);
        return true;
      }
    }
    return false;
  }

  function confirmSubmitIfNeeded() {
    const s = state.session;
    if (s && s.mode === 'exam') {
      const unanswered = s.items.length - Object.keys(s.answers).length;
      if (
        unanswered > 0 &&
        !confirm(
          `Bạn còn ${unanswered} câu chưa trả lời!\n(Vòng 3: Trắc nghiệm không trừ điểm sai — nên chọn hết đáp án trước khi nộp.)\n\nBấm OK để nộp luôn, hoặc Cancel để nhảy tới câu chưa làm.`
        )
      ) {
        const firstEmpty = s.items.findIndex((it) => it && !s.answers[getItemKey(s, it)]);
        if (firstEmpty >= 0) goQuestion(firstEmpty);
        return false;
      }
    }
    return true;
  }

  function handleNextClick() {
    const s = state.session;
    if (!s) return;
    if (s.mode === 'exam') {
      if (s.submitted) {
        showResultView(state.lastResultData);
        return;
      }
      if (!confirmSubmitIfNeeded()) return;
      submitSession();
      return;
    }
    if (s.mode === 'smart' && s.index >= s.items.length - 1 && !s.submitted) {
      const recentIds = s.items.slice(Math.max(0, s.index - 4)).map((it) => it.id);
      const more = App.ai.buildSmartBatch(state.ALL_QUESTIONS, 10, recentIds);
      if (more.length) {
        s.items.push(...more);
        persistActiveSession(s);
        goQuestion(s.index + 1);
        return;
      }
    }
    const isLast = s.index === s.items.length - 1;
    if (!isLast) {
      goQuestion(s.index + 1);
      return;
    }
    if (s.submitted) {
      showResultView(state.lastResultData);
      return;
    }
    if (!confirmSubmitIfNeeded()) return;
    submitSession();
  }

  function submitSession() {
    const s = state.session;
    if (!s) return;
    stopExamTimer();
    stopRecallTimer();
    updateRecallTimerBadge(true);
    s.submitted = true;

    const elapsedSec =
      s.mode === 'exam' && s.durationSec > 0
        ? Math.max(1, s.durationSec - s.remainingSec)
        : Math.max(1, Math.round((Date.now() - s.startedAt) / 1000));

    let correct = 0;
    let wrong = 0;
    let skip = 0;
    const chStats = {};

    s.items.forEach((item) => {
      const q = item && state.QUESTION_MAP[item.id];
      if (!q) return;
      const ans = s.answers[getItemKey(s, item)];
      if (!chStats[q.chapter]) {
        chStats[q.chapter] = { chapter: q.chapter, total: 0, correct: 0 };
      }
      chStats[q.chapter].total += 1;

      if (!ans) {
        skip += 1;
      } else if (ans === q.answer) {
        correct += 1;
        chStats[q.chapter].correct += 1;
      } else {
        wrong += 1;
      }
    });

    commitSessionProgress(s);

    const total = Math.max(1, correct + wrong + skip);
    const score10 = ((correct / total) * 10).toFixed(2).replace(/\.00$/, '');

    if (s.mode === 'exam') {
      state.store.examHistory.unshift({
        date: Date.now(),
        title: s.title,
        score10,
        correct,
        total,
        durationSec: elapsedSec,
      });
      state.store.examHistory = state.store.examHistory.slice(0, 20);
    }

    if (s.deckKey) clearSavedDeckSession(s.deckKey);
    state.store.activeSession = null;
    App.saveStore();
    if (typeof App.touchRecentSubject === 'function') {
      App.touchRecentSubject(state.currentSubject.id);
    }

    state.lastResultData = {
      sessionSnapshot: s,
      correct,
      wrong,
      skip,
      total,
      score10,
      durationSec: elapsedSec,
      chStats: Object.values(chStats).sort((a, b) => a.chapter - b.chapter),
    };

    showResultView(state.lastResultData);
  }

  function showResultView(res) {
    if (!res) {
      App.fn.switchView('home');
      return;
    }
    App.fn.switchView('result');
    const ratio = res.correct / res.total;
    if (res.sessionSnapshot && res.sessionSnapshot.loopUntilMastered && res.wrong === 0 && res.skip === 0) {
      els.resultEmoji.textContent = '🎯';
      els.resultTitle.textContent = 'Hoàn thành 100% nhóm câu Đã lưu!';
    } else if (ratio >= 0.85) {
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
    els.resultSub.textContent = `Đúng ${res.correct} / ${res.total} câu • Thời gian: ${utils.formatTime(res.durationSec)}`;
    els.resCorrect.textContent = res.correct;
    els.resWrong.textContent = res.wrong;
    els.resSkip.textContent = res.skip;

    els.btnReviewWrong.classList.toggle('hidden', res.wrong + res.skip === 0);

    els.resultChapterBreakdown.innerHTML = res.chStats
      .map((st) => {
        const pct = Math.round((st.correct / st.total) * 100);
        const ch = state.CHAPTER_MAP[st.chapter];
        return `
          <div class="bd-item">
            <div class="bd-head">
              <span>Ch.${st.chapter}: ${utils.escapeHtml(ch.shortTitle)}</span>
              <span>${st.correct}/${st.total} (${pct}%)</span>
            </div>
            <div class="ch-bar-track">
              <div class="ch-bar-fill" style="width:${pct}%"></div>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function renderMapFilterBar(targetEl) {
    const s = state.session;
    if (!targetEl || !s) return;
    const total = s.items.length;
    const unansweredCount = s.items.filter((it) => it && !s.answers[getItemKey(s, it)]).length;
    const savedCount = s.items.filter((it) => it && state.store.bookmarks.includes(it.id)).length;
    const showFilters = total > 5 && !s.submitted;
    targetEl.classList.toggle('hidden', !showFilters);
    if (!showFilters) return;
    targetEl.innerHTML = `
      <button type="button" class="map-f-pill${state.mapFilter === 'all' ? ' active' : ''}" data-mfilter="all">Tất cả (${total})</button>
      <button type="button" class="map-f-pill${state.mapFilter === 'unanswered' ? ' active' : ''}" data-mfilter="unanswered">Chưa làm (${unansweredCount})</button>
      <button type="button" class="map-f-pill${state.mapFilter === 'saved' ? ' active' : ''}" data-mfilter="saved">Đánh dấu (${savedCount})</button>
      ${s.mode === 'exam' && unansweredCount > 0 ? '<button type="button" class="map-f-jump" data-maction="next-empty" title="Nhảy tới câu chưa làm tiếp theo">⏭ Nhảy tới câu trống tiếp theo</button>' : ''}
    `;
  }

  function buildMapGridHtml() {
    const s = state.session;
    if (!s) return '';
    const showFeedback =
      s.submitted || ((s.mode === 'practice' || s.mode === 'smart') && state.store.settings.instantFeedback);
    const activeFilter = state.mapFilter || 'all';
    const cells = s.items
      .map((item, idx) => {
        const q = item && state.QUESTION_MAP[item.id];
        if (!q) return '';
        const ans = s.answers[getItemKey(s, item)];
        const isSaved = state.store.bookmarks.includes(q.id);
        if (activeFilter === 'unanswered' && ans) return '';
        if (activeFilter === 'saved' && !isSaved) return '';
        const cls = ['map-cell'];
        if (idx === s.index) cls.push('current');
        if (ans) {
          if (showFeedback) {
            cls.push(ans === q.answer ? 'correct' : 'wrong');
          } else {
            cls.push('answered');
          }
        }
        if (isSaved) cls.push('saved');
        return `<button class="${cls.join(' ')}" data-idx="${idx}">${idx + 1}</button>`;
      })
      .filter(Boolean);
    if (!cells.length) {
      return '<div class="map-empty-msg">Không có câu nào trong nhóm lọc này.</div>';
    }
    return cells.join('');
  }

  function renderPcLiveMap() {
    const s = state.session;
    if (!els.pcMapGrid || !s) return;
    const answered = Object.keys(s.answers).length;
    if (els.pcMapTitle) {
      els.pcMapTitle.textContent = `Bảng câu hỏi (${answered}/${s.items.length})`;
    }
    if (els.btnPcSubmitExam) {
      els.btnPcSubmitExam.classList.toggle('hidden', s.submitted);
      els.btnPcSubmitExam.textContent = s.mode === 'exam' ? 'Nộp bài' : 'Kết thúc';
    }
    renderExamRoundBars();
    renderMapFilterBar(els.pcMapFilterBar);
    els.pcMapGrid.innerHTML = buildMapGridHtml();
  }

  function openQuestionMap() {
    const s = state.session;
    if (!s) return;
    const answered = Object.keys(s.answers).length;
    els.mapSheetTitle.textContent = `Danh sách câu hỏi (${answered}/${s.items.length})`;
    els.btnSubmitExamMap.classList.toggle('hidden', s.submitted);
    els.btnSubmitExamMap.textContent = s.mode === 'exam' ? 'Nộp bài' : 'Kết thúc';
    renderExamRoundBars();
    renderMapFilterBar(els.mobileMapFilterBar);
    els.mapGrid.innerHTML = buildMapGridHtml();
    App.fn.openSheet(els.sheetMap);
  }

  function bindSwipeGestures() {
    let startX = 0;
    let startY = 0;
    let tracking = false;

    els.questionStage.addEventListener(
      'touchstart',
      (e) => {
        if (state.session && state.session.mode === 'exam') return;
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
        if (!tracking || !state.session) return;
        tracking = false;
        const dx = e.changedTouches[0].clientX - startX;
        const dy = e.changedTouches[0].clientY - startY;

        if (Math.abs(dx) > 58 && Math.abs(dx) > Math.abs(dy) * 1.5) {
          if (dx < 0 && state.session.index < state.session.items.length - 1) {
            utils.haptic(8);
            goQuestion(state.session.index + 1);
          } else if (dx > 0 && state.session.index > 0) {
            utils.haptic(8);
            goQuestion(state.session.index - 1);
          }
        }
      },
      { passive: true }
    );
  }

  Object.assign(App.fn, {
    commitSessionProgress,
    persistActiveSession,
    clearSavedDeckSession,
    getSavedDeckSession,
    startSession,
    startSmartPractice,
    resumeSavedSession,
    enterQuizView,
    syncQuizToolButtons,
    startExamTimer,
    stopExamTimer,
    stopRecallTimer,
    renderOptionReasonsHtml,
    renderCurrentQuestion,
    toggleOptionElimination,
    selectOption,
    goQuestion,
    jumpToNextUnansweredExam,
    confirmSubmitIfNeeded,
    handleNextClick,
    submitSession,
    showResultView,
    renderPcLiveMap,
    openQuestionMap,
    bindSwipeGestures,
  });
})(window.QuizApp);

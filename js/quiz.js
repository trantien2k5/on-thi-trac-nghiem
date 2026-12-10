/* ==========================================================================
   Quiz Engine: Session, Timer, Per-Option Reasons, Results & Navigation Map
   ========================================================================== */
(function (App) {
  'use strict';

  const { els, state, utils } = App;

  function buildSessionItems(questions, shouldShuffleOpts) {
    return questions.map((q) => {
      let optOrder = ['A', 'B', 'C', 'D'];
      if (shouldShuffleOpts && utils.canShuffleOptions(q)) {
        optOrder = utils.shuffleArray(optOrder);
      }
      return { id: q.id, optOrder };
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
      const ans = sessionObj.answers[q.id];
      if (ans && !sessionObj.recorded[q.id]) {
        recordAnswerProgress(q.id, ans === q.answer);
        sessionObj.recorded[q.id] = true;
      }
    });
  }

  function startSession({ mode, title, questions, durationSec = 0, shuffleOptions = false, reviewOnly = false }) {
    if (!questions.length) {
      utils.showToast('Không có câu hỏi nào trong danh sách này!');
      return;
    }

    if (
      mode !== 'review' &&
      state.store.activeSession &&
      state.store.activeSession.mode === 'practice' &&
      !state.store.activeSession.submitted
    ) {
      commitSessionProgress(state.store.activeSession);
    }

    state.session = {
      mode,
      title,
      items: buildSessionItems(questions, shuffleOptions),
      index: 0,
      answers: {},
      recorded: {},
      startedAt: Date.now(),
      durationSec,
      remainingSec: durationSec,
      submitted: reviewOnly,
    };

    if (mode !== 'review') {
      state.store.activeSession = state.session;
      App.saveStore();
    }

    enterQuizView();
  }

  function resumeSavedSession() {
    const saved = state.store.activeSession;
    if (!saved || !Array.isArray(saved.items)) return;

    const validItems = saved.items.filter((it) => it && state.QUESTION_MAP[it.id]);
    if (!validItems.length) {
      state.store.activeSession = null;
      App.saveStore();
      utils.showToast('Bài làm cũ không còn câu hỏi hợp lệ — hãy chọn bài mới nhé!');
      App.fn.renderHome();
      return;
    }

    saved.items = validItems;
    saved.answers = saved.answers && typeof saved.answers === 'object' ? saved.answers : {};
    saved.recorded = saved.recorded && typeof saved.recorded === 'object' ? saved.recorded : {};
    saved.index = Math.max(0, Math.min(Number(saved.index) || 0, validItems.length - 1));
    state.session = saved;
    App.saveStore();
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
      els.examTimer.classList.add('hidden');
    }

    renderCurrentQuestion();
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
      if (s.remainingSec % 5 === 0) {
        state.store.activeSession = s;
        App.saveStore();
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

  function renderOptionReasonsHtml(q, optOrder, userAns) {
    const reasons = q && q.optionReasons;
    if (!reasons || typeof reasons !== 'object') {
      return utils.escapeHtml((q && q.explanation) || '');
    }
    const displayLetters = ['A', 'B', 'C', 'D'];
    const order = Array.isArray(optOrder) && optOrder.length ? optOrder : displayLetters;
    const summaryHtml = q.explanation
      ? `<div class="exp-summary">${utils.escapeHtml(q.explanation)}</div>`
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
            <p class="exp-reason-text">${utils.escapeHtml(reasonText)}</p>
          </div>
        `;
      })
      .join('');

    if (!itemsHtml) {
      return utils.escapeHtml(q.explanation || '');
    }
    return `${summaryHtml}<div class="exp-reasons-list">${itemsHtml}</div>`;
  }

  function renderCurrentQuestion() {
    const s = state.session;
    if (!s || !Array.isArray(s.items) || !s.items.length) return;
    if (s.index < 0 || s.index >= s.items.length) s.index = 0;
    const item = s.items[s.index];
    const q = item && state.QUESTION_MAP[item.id];
    if (!q) return;
    const total = s.items.length;
    const userAns = s.answers[q.id];
    const showFeedback =
      s.submitted || (s.mode === 'practice' && state.store.settings.instantFeedback && Boolean(userAns));
    const showExp = showFeedback && Boolean(state.showExpDetail);

    if (els.appShell) {
      els.appShell.classList.toggle('has-feedback', showExp);
    }

    const pct = ((s.index + 1) / total) * 100;
    els.quizProgressFill.style.width = `${pct}%`;
    els.quizCounter.textContent = `Câu ${s.index + 1} / ${total}`;
    els.qbarMapLabel.textContent = `${s.index + 1}/${total}`;

    const tags = [];
    const cat = App.getQuestionCategory(q);
    if (q.isCore) tags.push('<span class="q-tag q-tag-core">🎯 Trọng tâm 9+</span>');
    if (q.lawUpdated) tags.push('<span class="q-tag q-tag-law">⚡ Cập nhật luật mới</span>');
    if (cat.isFormula) tags.push('<span class="q-tag q-tag-formula">🧮 Tính toán</span>');
    if (cat.isTrap) tags.push('<span class="q-tag q-tag-trap">⚠️ Bẫy / So sánh</span>');
    if (s.mode === 'review') tags.push('<span class="q-tag q-tag-mode">Chế độ xem lại</span>');
    els.quizTags.innerHTML = tags.join('');

    const chObj = state.CHAPTER_MAP[q.chapter];
    els.qChapterLabel.textContent = `Chương ${q.chapter}: ${chObj.shortTitle} • Câu ${q.num}`;
    els.qText.textContent = q.question;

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

        const disabled = s.submitted || (showFeedback && s.mode === 'practice') ? 'disabled' : '';
        return `
          <button class="${cls}" data-orig="${origLetter}" ${disabled}>
            <span class="option-letter">${dispLetter}</span>
            <span class="option-content">${utils.escapeHtml(optText)}</span>
          </button>
        `;
      })
      .join('');

    if (showFeedback) {
      const isRight = userAns === q.answer;
      const correctDispIdx = item.optOrder.indexOf(q.answer);
      const correctDispLetter = displayLetters[correctDispIdx] || q.answer;
      const statusText = !userAns ? 'Chưa trả lời' : isRight ? '✓ Chính xác' : '✕ Chưa chính xác';
      const statusCls = isRight ? 'exp-badge ok' : 'exp-badge bad';

      if (els.quizQuickResult) {
        els.quizQuickResult.classList.remove('hidden');
        if (els.quizQuickBadge) {
          els.quizQuickBadge.textContent = statusText;
          els.quizQuickBadge.className = statusCls;
        }
        if (els.quizQuickAns) {
          els.quizQuickAns.textContent = isRight ? '' : `Đáp án đúng: ${correctDispLetter}`;
        }
        if (els.btnToggleExpBox) {
          els.btnToggleExpBox.textContent = showExp ? '▴ Ẩn giải thích' : '💡 Giải thích';
          els.btnToggleExpBox.classList.toggle('active', showExp);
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
    if (isLast && !s.submitted) {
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

  function selectOption(origLetter) {
    const s = state.session;
    if (!s || s.submitted) return;
    const item = s.items[s.index];
    const q = state.QUESTION_MAP[item.id];

    if (s.mode === 'practice' && state.store.settings.instantFeedback && s.answers[q.id]) {
      return;
    }

    if (!s.recorded || typeof s.recorded !== 'object') {
      s.recorded = {};
    }
    s.answers[q.id] = origLetter;
    const isRight = origLetter === q.answer;

    if (s.mode === 'practice' && state.store.settings.instantFeedback) {
      if (!s.recorded[q.id]) {
        recordAnswerProgress(q.id, isRight);
        s.recorded[q.id] = true;
      }
      utils.haptic(isRight ? 18 : [35, 35, 35]);
    } else {
      utils.haptic(12);
    }

    if (s.mode !== 'review') {
      state.store.activeSession = s;
      App.saveStore();
    }
    renderCurrentQuestion();

    clearTimeout(state.autoAdvanceTimer);
    if (state.store.settings.autoAdvance && s.index < s.items.length - 1) {
      const shouldInstantExam = s.mode === 'exam' || !state.store.settings.instantFeedback;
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
    if (s.mode !== 'review') {
      state.store.activeSession = s;
      App.saveStore();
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

  function confirmSubmitIfNeeded() {
    const s = state.session;
    if (s && s.mode === 'exam') {
      const unanswered = s.items.length - Object.keys(s.answers).length;
      if (unanswered > 0 && !confirm(`Bạn còn ${unanswered} câu chưa trả lời. Xác nhận nộp bài?`)) {
        return false;
      }
    }
    return true;
  }

  function handleNextClick() {
    const s = state.session;
    if (!s) return;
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
      const ans = s.answers[q.id];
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

    state.store.activeSession = null;
    App.saveStore();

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

  function buildMapGridHtml() {
    const s = state.session;
    if (!s) return '';
    const showFeedback = s.submitted || (s.mode === 'practice' && state.store.settings.instantFeedback);
    return s.items
      .map((item, idx) => {
        const q = item && state.QUESTION_MAP[item.id];
        if (!q) return '';
        const ans = s.answers[q.id];
        const cls = ['map-cell'];
        if (idx === s.index) cls.push('current');
        if (ans) {
          if (showFeedback) {
            cls.push(ans === q.answer ? 'correct' : 'wrong');
          } else {
            cls.push('answered');
          }
        }
        if (state.store.bookmarks.includes(q.id)) cls.push('saved');
        return `<button class="${cls.join(' ')}" data-idx="${idx}">${idx + 1}</button>`;
      })
      .join('');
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
    els.pcMapGrid.innerHTML = buildMapGridHtml();
  }

  function openQuestionMap() {
    const s = state.session;
    if (!s) return;
    const answered = Object.keys(s.answers).length;
    els.mapSheetTitle.textContent = `Danh sách câu hỏi (${answered}/${s.items.length})`;
    els.btnSubmitExamMap.classList.toggle('hidden', s.submitted);
    els.btnSubmitExamMap.textContent = s.mode === 'exam' ? 'Nộp bài' : 'Kết thúc';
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
    startSession,
    resumeSavedSession,
    enterQuizView,
    startExamTimer,
    stopExamTimer,
    renderOptionReasonsHtml,
    renderCurrentQuestion,
    selectOption,
    goQuestion,
    confirmSubmitIfNeeded,
    handleNextClick,
    submitSession,
    showResultView,
    openQuestionMap,
    bindSwipeGestures,
  });
})(window.QuizApp);

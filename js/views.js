/* ==========================================================================
   View Rendering: Navigation, Subjects, Home, Exam Setup, Bank & Handbook
   ========================================================================== */
(function (App) {
  'use strict';

  const { SUBJECTS, els, state, utils } = App;

  function applySettings() {
    const {
      theme,
      font,
      fontFamily = 'be-vietnam',
      instantFeedback,
      autoScrollExp,
      autoAdvance,
      practiceShuffle,
      practiceUnseen,
      haptic: useHaptic,
    } = state.store.settings;

    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-font', font);
    document.documentElement.setAttribute('data-font-family', fontFamily);
    els.metaThemeColor.setAttribute('content', theme === 'dark' ? '#0b1120' : '#1d4ed8');

    els.fontSizeSeg.querySelectorAll('button').forEach((b) => {
      b.classList.toggle('active', b.dataset.font === font);
    });
    if (els.fontFamilySeg) {
      els.fontFamilySeg.querySelectorAll('button').forEach((b) => {
        b.classList.toggle('active', b.dataset.fontFamily === fontFamily);
      });
    }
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
    if (els.toggleRecall15s) {
      els.toggleRecall15s.setAttribute('aria-pressed', String(Boolean(state.store.settings.recall15s)));
    }
    if (els.toggleKeywordHighlight) {
      els.toggleKeywordHighlight.setAttribute('aria-pressed', String(Boolean(state.store.settings.keywordHighlight)));
    }
  }

  function setHeaderTitle(title, badge) {
    els.topBarTitle.innerHTML = `
      <span class="brand-title">${utils.escapeHtml(title)}</span>
      ${badge ? `<span class="brand-badge">${utils.escapeHtml(badge)}</span>` : ''}
    `;
  }

  function syncNavActive(container, selector, viewName) {
    if (!container) return;
    const viewByTab = {
      subjects: 'subjects',
      home: 'home',
      exam: 'examSetup',
      handbook: 'handbook',
      bank: 'bank',
    };
    container.querySelectorAll(selector).forEach((item) => {
      item.classList.toggle('active', viewByTab[item.dataset.tab] === viewName);
    });
  }

  function renderPcSidebarSubjects() {
    if (els.pcSideSubjectTitle) {
      els.pcSideSubjectTitle.textContent = `${state.currentSubject.icon} ${state.currentSubject.label}`;
    }
    if (els.pcQuickSubjects) {
      const ordered = typeof App.getOrderedSubjects === 'function' ? App.getOrderedSubjects() : SUBJECTS;
      els.pcQuickSubjects.innerHTML = ordered
        .map(
          (s) => `
          <button type="button" class="pc-qsub-btn ${s.id === state.currentSubject.id ? 'active' : ''}" data-sub="${s.id}">
            <span>${s.icon}</span>
            <span>${utils.escapeHtml(s.label)}</span>
          </button>
        `
        )
        .join('');
    }
  }

  function switchView(viewName) {
    state.currentView = viewName;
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
      if (!isQuiz) {
        els.appShell.classList.remove('has-feedback', 'in-exam-a4');
      }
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
      App.fn.stopExamTimer();
      if (App.fn.stopRecallTimer) App.fn.stopRecallTimer();
      clearTimeout(state.autoAdvanceTimer);
    }

    if (viewName === 'subjects') {
      els.viewSubjects.classList.add('active');
      setHeaderTitle('Ôn Thi Trắc Nghiệm', `${SUBJECTS.length} môn học`);
      renderSubjects();
    } else if (viewName === 'home') {
      els.viewHome.classList.add('active');
      setHeaderTitle(state.currentSubject.headerTitle || state.currentSubject.label, `${state.ALL_QUESTIONS.length} câu`);
      renderHome();
    } else if (viewName === 'examSetup') {
      els.viewExamSetup.classList.add('active');
      setHeaderTitle('Thi Thử Tính Giờ', state.currentSubject.label);
      renderExamSetup();
    } else if (viewName === 'quiz') {
      els.viewQuiz.classList.add('active');
    } else if (viewName === 'result') {
      els.viewResult.classList.add('active');
      setHeaderTitle('Kết Quả Bài Thi', '');
    } else if (viewName === 'bank') {
      els.viewBank.classList.add('active');
      setHeaderTitle('Tra Cứu Câu Hỏi', `${state.ALL_QUESTIONS.length} câu`);
      renderBankFilters();
      renderBank();
    } else if (viewName === 'handbook') {
      els.viewHandbook.classList.add('active');
      setHeaderTitle('Sổ Tay & Flashcard', state.currentSubject.label);
      renderHandbookView();
    }

    syncNavActive(els.bottomNav, '.nav-item', viewName);
    syncNavActive(els.pcNav, '.pc-nav-item', viewName);
    renderPcSidebarSubjects();

    if (els.mainContent) els.mainContent.scrollTop = 0;
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function renderSubjects() {
    const ordered = typeof App.getOrderedSubjects === 'function' ? App.getOrderedSubjects() : SUBJECTS;
    const recentOrder = typeof App.getRecentSubjectOrder === 'function' ? App.getRecentSubjectOrder() : [];

    els.subjectList.innerHTML = ordered
      .map((s, idx) => {
        const chCount = s.data.chapters.length;
        const qIdSet = new Set();
        s.data.chapters.forEach((c) => c.questions.forEach((q) => qIdSet.add(q.id)));
        const qCount = qIdSet.size;
        const sStore = s.id === state.currentSubject.id ? state.store : App.loadStore(s.storageKey);
        const doneIds = Object.keys(sStore.progress || {}).filter((id) => qIdSet.has(id));
        const doneCount = doneIds.length;

        let totalCorrect = 0;
        let totalAttempts = 0;
        doneIds.forEach((id) => {
          totalCorrect += sStore.progress[id].correct || 0;
          totalAttempts += (sStore.progress[id].correct || 0) + (sStore.progress[id].wrong || 0);
        });

        const pct = qCount ? Math.round((doneCount / qCount) * 100) : 0;
        const acc = totalAttempts ? Math.round((totalCorrect / totalAttempts) * 100) : 0;
        const hasSavedDeck = Boolean(
          sStore.savedSessions &&
            typeof sStore.savedSessions === 'object' &&
            Object.values(sStore.savedSessions).some(
              (sv) => sv && !sv.submitted && Array.isArray(sv.items) && sv.items.some((it) => it && qIdSet.has(it.id))
            )
        );
        const hasResume = Boolean(
          hasSavedDeck ||
            (sStore.activeSession &&
              !sStore.activeSession.submitted &&
              Array.isArray(sStore.activeSession.items) &&
              sStore.activeSession.items.some((it) => it && qIdSet.has(it.id)))
        );
        const hasHistory =
          Boolean(sStore.activeSession) ||
          doneCount > 0 ||
          (Array.isArray(sStore.examHistory) && sStore.examHistory.length > 0);
        const isTopRecent = idx === 0 && (recentOrder[0] === s.id || hasHistory);

        return `
        <button class="subject-card${isTopRecent ? ' is-recent' : ''}" data-subject="${s.id}">
          <div class="subject-card-top">
            <div class="subject-icon-box">${s.icon}</div>
            <div class="subject-card-info">
              <div class="subject-card-title">${utils.escapeHtml(s.data.meta.title || s.label)}</div>
              <div class="subject-card-sub">
                <span>${qCount} câu</span>
                <span>•</span>
                <span>${chCount} ${s.unitLabel ? s.unitLabel.toLowerCase() : s.id === 'cnxhkh' ? 'phần' : 'chương'}</span>
                ${isTopRecent ? '<span class="subject-recent-pill">🕒 Vừa học</span>' : ''}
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
      })
      .join('');
  }

  function renderHome() {
    const { ALL_QUESTIONS, DATA, store, currentSubject } = state;
    if (els.legalCardTitle) els.legalCardTitle.textContent = currentSubject.legalTitle;

    const total = ALL_QUESTIONS.length;
    if (els.btnPracticeAll) els.btnPracticeAll.textContent = `Làm cả ${total} câu →`;

    const doneIds = Object.keys(store.progress).filter((id) => state.QUESTION_MAP[id]);
    const doneCount = doneIds.length;

    const validWrongIds = (store.wrongIds || []).filter((id) => state.QUESTION_MAP[id]);
    const validBookmarks = (store.bookmarks || []).filter((id) => state.QUESTION_MAP[id]);
    if (validWrongIds.length !== (store.wrongIds || []).length || validBookmarks.length !== (store.bookmarks || []).length) {
      store.wrongIds = validWrongIds;
      store.bookmarks = validBookmarks;
      App.saveStore();
    }

    const hasWrong = validWrongIds.length > 0;
    const hasBm = validBookmarks.length > 0;
    if (els.qaWrong) {
      els.qaWrong.classList.toggle('hidden', !hasWrong);
      els.qaWrong.classList.toggle('is-wide', hasWrong && !hasBm);
    }
    if (els.qaWrongCount) {
      els.qaWrongCount.textContent = `Ôn ${validWrongIds.length} câu sai`;
    }
    if (els.qaBookmark) {
      els.qaBookmark.classList.toggle('hidden', !hasBm);
      els.qaBookmark.classList.toggle('is-wide', hasBm && !hasWrong);
    }
    if (els.qaBookmarkCount) {
      els.qaBookmarkCount.textContent = `Ôn ${validBookmarks.length} đã lưu (100%)`;
    }

    if (els.smartPracticeSub) {
      const ov = App.fn.getSmartStudyOverview ? App.fn.getSmartStudyOverview() : null;
      if (ov) {
        const parts = [];
        if (ov.wrongCount) parts.push(`Ưu tiên ${ov.wrongCount} câu sai`);
        if (ov.guessCount) parts.push(`${ov.guessCount} câu đoán/chậm`);
        if (ov.unseenCount) parts.push(`${ov.unseenCount} câu chưa làm`);
        if (ov.dueCount) parts.push(`${ov.dueCount} câu sắp quên`);
        const chTip = ov.weakestChapter ? ` • Chú trọng Ch.${ov.weakestChapter.chapter}` : '';
        els.smartPracticeSub.textContent = parts.length
          ? `${parts.join(' → ')}${chTip}`
          : `Đã phủ 100% (${doneCount}/${total} câu) • Ôn chống quên tối ưu`;
      } else {
        els.smartPracticeSub.textContent = `Đã làm ${doneCount}/${total} câu • Vòng lặp ôn tập giữ trí nhớ`;
      }
    }

    if (
      store.activeSession &&
      !store.activeSession.submitted &&
      Array.isArray(store.activeSession.items) &&
      store.activeSession.items.some((it) => it && state.QUESTION_MAP[it.id])
    ) {
      const s = store.activeSession;
      const validItems = s.items.filter((it) => it && state.QUESTION_MAP[it.id]);
      const answeredCount = validItems.filter((it) => {
        const key = s.mode === 'smart' && it.uid ? it.uid : it.id;
        return Boolean(s.answers && s.answers[key]);
      }).length;
      els.resumeText.textContent = `Tiếp tục: ${s.title} (${answeredCount}/${validItems.length} câu)`;
      els.btnResumeSession.classList.remove('hidden');
    } else {
      if (store.activeSession) {
        store.activeSession = null;
        App.saveStore();
      }
      els.btnResumeSession.classList.add('hidden');
    }

    const isExamUnit = currentSubject.unitLabel === 'Đề';
    if (els.homeChapterTitle) {
      els.homeChapterTitle.textContent = isExamUnit ? 'Bộ đề trắc nghiệm (50 câu / đề)' : 'Ôn tập theo chương';
    }

    els.chapterList.innerHTML = DATA.chapters
      .map((ch) => {
        const qCount = ch.questions.length;
        const chDone = ch.questions.filter((q) => store.progress[q.id]).length;
        const chRight = ch.questions.filter(
          (q) => store.progress[q.id] && store.progress[q.id].last === 'correct'
        ).length;
        const chLaw = ch.questions.filter((q) => q.lawUpdated).length;
        const chPct = qCount ? Math.round((chDone / qCount) * 100) : 0;
        const savedPr = App.fn.getSavedDeckSession ? App.fn.getSavedDeckSession(`chapter:${ch.chapter}:practice`) : null;
        const savedEx = App.fn.getSavedDeckSession ? App.fn.getSavedDeckSession(`chapter:${ch.chapter}:exam`) : null;
        const latestSaved = [savedPr, savedEx].filter(Boolean).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))[0] || null;
        const badgeTxt = isExamUnit ? `Đ${ch.chapter}` : `C${ch.chapter}`;
        const cardTitle = isExamUnit ? utils.escapeHtml(ch.title) : `Chương ${ch.chapter}: ${utils.escapeHtml(ch.title)}`;

        return `
          <div class="chapter-card" role="button" tabindex="0" data-chapter="${ch.chapter}">
            <div class="ch-top">
              <div class="ch-num-badge">${badgeTxt}</div>
              <div class="ch-info">
                <div class="ch-title">${cardTitle}</div>
                <div class="ch-meta">
                  <span>${qCount} câu</span>
                  <span>•</span>
                  <span>Đã làm ${chDone}/${qCount}${chDone ? ` (${chRight} đúng)` : ''}</span>
                  ${latestSaved ? `<span class="ch-resume-pill">▶ Đang ở câu ${latestSaved.currentNum}/${latestSaved.totalNum}</span>` : ''}
                  ${chLaw ? `<span class="ch-law-pill">⚡ ${chLaw} luật mới</span>` : ''}
                </div>
              </div>
              <span class="ch-chevron" aria-hidden="true">›</span>
            </div>
            <div class="ch-bar-row">
              <div class="ch-bar-track">
                <div class="ch-bar-fill" style="width:${chPct}%"></div>
              </div>
              <span class="ch-bar-pct">${chPct}%</span>
            </div>
          </div>
        `;
      })
      .join('');

    const targetStdCount = currentSubject.standardExamCount || 0;
    const stdSets = currentSubject.hideStandardExamSets
      ? []
      : App.buildStandardExamSets(ALL_QUESTIONS, DATA.chapters, 50, targetStdCount);
    state.standardExamSets = stdSets;
    if (els.standardExamSection && els.standardExamList) {
      els.standardExamSection.classList.toggle('hidden', Boolean(currentSubject.hideStandardExamSets) || !stdSets.length);
      if (els.standardExamSub) {
        const usedInCycle = (store.examCycleUsedIds || []).filter((id) => state.QUESTION_MAP[id]).length;
        const remainCycle = Math.max(0, total - usedInCycle);
        els.standardExamSub.textContent = targetStdCount >= 9
          ? `${stdSets.length} đề chuẩn 50 câu (3 tầng Biết → Hiểu → Vận dụng, Đề 1–6 phủ 100% kho ${total} câu) • Random còn ${remainCycle}/${total}`
          : `${stdSets.length} đề phủ 100% kho (${total} câu, 0 trùng) • Lượt Random còn ${remainCycle}/${total} câu chưa bốc`;
      }
      els.standardExamList.innerHTML = stdSets
        .map((st) => {
          const done = st.questions.filter((q) => store.progress[q.id]).length;
          const pctSet = st.count ? Math.round((done / st.count) * 100) : 0;
          const chCount = st.breakdown.length;
          const savedEx = App.fn.getSavedDeckSession ? App.fn.getSavedDeckSession(`standard:${st.id}:exam`) : null;
          const savedPr = App.fn.getSavedDeckSession ? App.fn.getSavedDeckSession(`standard:${st.id}:practice`) : null;
          const latestSaved = [savedEx, savedPr].filter(Boolean).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))[0] || null;
          const tagRole = st.isPartial
            ? 'Phần còn lại trong kho'
            : st.isSynthesis
              ? 'Tổng hợp 3 tầng VHU'
              : 'Đề gốc 0 trùng';
          return `
            <div class="std-exam-card" role="button" tabindex="0" data-std-exam="${utils.escapeHtml(st.id)}">
              <div class="ch-top">
                <div class="ch-num-badge std-badge">${st.index < 10 ? `Đ${st.index}` : st.index}</div>
                <div class="ch-info">
                  <div class="ch-title">${utils.escapeHtml(st.title)} <span class="std-q-pill">${st.count} câu</span></div>
                  <div class="ch-meta">
                    <span>Phủ ${chCount}/${DATA.chapters.length} chương</span>
                    <span>•</span>
                    <span>${tagRole}</span>
                    <span>•</span>
                    <span>Đã làm ${done}/${st.count}</span>
                    ${latestSaved ? `<span class="ch-resume-pill">▶ Đang ở câu ${latestSaved.currentNum}/${latestSaved.totalNum}</span>` : ''}
                  </div>
                </div>
                <span class="ch-chevron" aria-hidden="true">›</span>
              </div>
              <div class="ch-bar-row">
                <div class="ch-bar-track">
                  <div class="ch-bar-fill" style="width:${pctSet}%"></div>
                </div>
                <span class="ch-bar-pct">${pctSet}%</span>
              </div>
            </div>
          `;
        })
        .join('');
    }

    els.legalList.innerHTML = DATA.meta.laws.map((l) => `<li>${utils.escapeHtml(l)}</li>`).join('');
  }

  function sortQuestionsByDifficulty(pool) {
    const rank = { easy: 0, medium: 1, hard: 2 };
    return pool.slice().sort((a, b) => {
      const ra = Object.prototype.hasOwnProperty.call(rank, a.level) ? rank[a.level] : 1;
      const rb = Object.prototype.hasOwnProperty.call(rank, b.level) ? rank[b.level] : 1;
      if (ra !== rb) return ra - rb;
      return (a.chapter - b.chapter) || ((a.num || 0) - (b.num || 0));
    });
  }

  function preparePracticeQuestions(questions, forceUnseenOnly = false, preserveExamOrder = false) {
    let pool = questions.slice();
    if (forceUnseenOnly) {
      pool = pool.filter((q) => !state.store.progress[q.id]);
      if (!pool.length) {
        utils.showToast('🎉 Bạn đã chạm qua tất cả các câu trong mục này!');
        return null;
      }
    } else if (state.store.settings.practiceUnseen) {
      pool = pool.filter((q) => !(state.store.progress[q.id] && state.store.progress[q.id].last === 'correct'));
      if (!pool.length) {
        utils.showToast('🎉 Bạn đã trả lời đúng hết các câu trong mục này!');
        return null;
      }
    }
    const shouldShuffle = Boolean(state.store.settings.practiceShuffle);
    let smartTagsMap = null;
    if (preserveExamOrder) {
      if (shouldShuffle && App.orderQuestionsByThreeTiers) {
        pool = App.orderQuestionsByThreeTiers(pool, true);
      }
    } else if (App.fn && typeof App.fn.orderQuestionsByAi === 'function') {
      const ordered = App.fn.orderQuestionsByAi(pool, []);
      pool = ordered.questions;
      smartTagsMap = ordered.tagsById;
    } else if (shouldShuffle) {
      pool = utils.shuffleArray(pool);
    } else if (App.subjectHasLevels()) {
      pool = sortQuestionsByDifficulty(pool);
    }
    return { questions: pool, shuffleOptions: shouldShuffle, smartTagsMap };
  }

  function startDeckSession(deckId, forceShuffle = null) {
    const deck = state.DECK_MAP && state.DECK_MAP[deckId];
    if (!deck) return;
    let pool = App.getDeckQuestions(deck);
    if (!pool.length) {
      utils.showToast('Bộ đề này chưa có câu hỏi!');
      return;
    }
    const isExam = deck.mode === 'exam';
    const shouldShuffle = forceShuffle !== null ? forceShuffle : isExam || Boolean(state.store.settings.practiceShuffle);
    let smartTagsMap = null;
    if (isExam) {
      pool = shouldShuffle ? utils.shuffleArray(pool) : pool;
    } else if (App.fn && typeof App.fn.orderQuestionsByAi === 'function') {
      const ordered = App.fn.orderQuestionsByAi(pool, []);
      pool = ordered.questions;
      smartTagsMap = ordered.tagsById;
    } else if (shouldShuffle) {
      pool = utils.shuffleArray(pool);
    } else if (App.subjectHasLevels()) {
      pool = sortQuestionsByDifficulty(pool);
    }
    App.fn.startSession({
      mode: isExam ? 'exam' : 'practice',
      title: deck.title,
      questions: pool,
      durationSec: isExam && deck.durationMin ? deck.durationMin * 60 : 0,
      shuffleOptions: shouldShuffle,
      smartTagsMap,
    });
  }

  function getExamMinutesForCount(qCount) {
    if (state.currentSubject.id === 'ttqt' || state.currentSubject.id === 'qhqt') {
      return Math.max(10, Math.round(qCount * 1.5));
    }
    return Math.max(10, Math.round(qCount * 0.75));
  }

  function openDeckActionPopup(kind, id) {
    state.deckActionTarget = { kind, id };
    state.deckActionMode = kind === 'standard' ? 'exam' : 'practice';
    renderDeckActionPopup();
    openSheet(els.sheetDeckAction);
  }

  function buildResumePromptHtml(savedList) {
    const valid = savedList.filter(Boolean).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    if (!valid.length) return '';
    const rowsHtml = valid
      .map((info) => {
        const modeLabel = info.mode === 'exam' ? '⏱️ Thi thử' : '📝 Luyện tập';
        const timePart = info.mode === 'exam' && info.remainingSec > 0 ? ` • Còn ${utils.formatTime(info.remainingSec)}` : '';
        return `
          <div class="deck-resume-row">
            <div class="deck-resume-info">
              <strong>${modeLabel}: Đang ở Câu ${info.currentNum}/${info.totalNum}</strong>
              <span>Đã trả lời ${info.answeredCount}/${info.totalNum} câu${timePart}</span>
            </div>
            <div class="deck-resume-btns">
              <button type="button" class="deck-resume-go" data-resume-deck-key="${utils.escapeHtml(info.deckKey)}">
                ▶ Tiếp tục Câu ${info.currentNum}
              </button>
              <button type="button" class="deck-resume-reset" data-restart-deck-key="${utils.escapeHtml(info.deckKey)}" data-restart-mode="${info.mode}">
                ↺ Làm mới
              </button>
            </div>
          </div>
        `;
      })
      .join('');
    return `
      <div class="deck-resume-card">
        <div class="deck-resume-head">🔄 Bạn đang làm dở bài này — Muốn tiếp tục câu cũ không?</div>
        ${rowsHtml}
      </div>
    `;
  }

  function renderDeckActionPopup() {
    const tgt = state.deckActionTarget;
    if (!tgt) return;
    const { DATA, CHAPTER_MAP, store, ALL_QUESTIONS } = state;

    if (tgt.kind === 'chapter') {
      const ch = CHAPTER_MAP[Number(tgt.id)];
      if (!ch) return;
      const isExamUnit = state.currentSubject && state.currentSubject.unitLabel === 'Đề';
      const totalQ = ch.questions.length;
      const doneCount = ch.questions.filter((q) => store.progress[q.id]).length;
      const remainCount = Math.max(0, totalQ - doneCount);
      const mins = getExamMinutesForCount(totalQ);
      const hasStudy = Boolean(DATA.preStudy && DATA.preStudy.byChapter && DATA.preStudy.byChapter[ch.chapter]);
      const savedPr = App.fn.getSavedDeckSession ? App.fn.getSavedDeckSession(`chapter:${ch.chapter}:practice`) : null;
      const savedEx = App.fn.getSavedDeckSession ? App.fn.getSavedDeckSession(`chapter:${ch.chapter}:exam`) : null;
      const resumeHtml = buildResumePromptHtml([savedPr, savedEx]);

      if (els.deckActionBadge) {
        els.deckActionBadge.textContent = isExamUnit ? `Đề gốc ${ch.chapter} • ${totalQ} câu` : `Chương ${ch.chapter} • ${totalQ} câu`;
      }
      if (els.deckActionTitle) els.deckActionTitle.textContent = ch.title;
      if (els.deckActionSub) {
        els.deckActionSub.textContent = isExamUnit
          ? `Đã làm ${doneCount}/${totalQ} câu • Giữ nguyên cấu trúc 50 câu của đề`
          : `Đã làm ${doneCount}/${totalQ} câu • Toàn bộ câu hỏi của chương`;
      }
      if (els.btnActionStudy) els.btnActionStudy.classList.toggle('hidden', !hasStudy);
      if (els.deckActionChaptersMeta) {
        els.deckActionChaptersMeta.classList.add('hidden');
        els.deckActionChaptersMeta.innerHTML = '';
      }

      if (els.deckActionList) {
        const unseenBtn = !savedPr && doneCount > 0 && remainCount > 0
          ? `
            <button type="button" class="deck-sub-item is-all" data-direct-mode="practice-unseen">
              <div class="deck-sub-info">
                <strong>▶ Làm tiếp ${remainCount} câu chưa làm</strong>
                <span>Bỏ qua ${doneCount} câu đã làm trước đó</span>
              </div>
              <span class="deck-sub-go">Làm tiếp ›</span>
            </button>
          `
          : '';
        els.deckActionList.innerHTML = `
          ${resumeHtml}
          <button type="button" class="deck-sub-item ${savedPr ? '' : 'is-primary-launch'}" data-direct-mode="practice">
            <div class="deck-sub-info">
              <strong>📝 ${savedPr ? 'Luyện tập lại từ đầu' : 'Luyện tập'} (${totalQ} câu)</strong>
              <span>Làm toàn bộ ${totalQ} câu ${isExamUnit ? 'của đề' : `chương ${ch.chapter}`}, xem đáp án &amp; giải thích ngay</span>
            </div>
            <span class="deck-sub-go">Luyện tập ›</span>
          </button>
          ${unseenBtn}
          <button type="button" class="deck-sub-item is-all" data-direct-mode="exam">
            <div class="deck-sub-info">
              <strong>⏱️ ${savedEx ? 'Thi thử lại từ đầu' : 'Thi thử'} (${totalQ} câu • ${mins} phút)</strong>
              <span>Tự động trộn thứ tự câu hỏi và 4 đáp án A/B/C/D</span>
            </div>
            <span class="deck-sub-go">Vào thi ›</span>
          </button>
        `;
      }
    } else if (tgt.kind === 'standard') {
      const stdSet = (state.standardExamSets || []).find((s) => s.id === tgt.id);
      if (!stdSet) return;
      const done = stdSet.questions.filter((q) => store.progress[q.id]).length;
      const remain = Math.max(0, stdSet.count - done);
      const mins = getExamMinutesForCount(stdSet.count);
      const hasPreAll = Boolean(DATA.preStudy && DATA.preStudy.byChapter);
      const savedEx = App.fn.getSavedDeckSession ? App.fn.getSavedDeckSession(`standard:${stdSet.id}:exam`) : null;
      const savedPr = App.fn.getSavedDeckSession ? App.fn.getSavedDeckSession(`standard:${stdSet.id}:practice`) : null;
      const resumeHtml = buildResumePromptHtml([savedEx, savedPr]);

      if (els.deckActionBadge) els.deckActionBadge.textContent = `Bộ đề chuẩn cấu trúc • ${stdSet.count} câu`;
      if (els.deckActionTitle) els.deckActionTitle.textContent = `${stdSet.title} (${stdSet.count} câu)`;
      if (els.deckActionSub) {
        els.deckActionSub.textContent = `Đã làm ${done}/${stdSet.count} câu • Không trùng câu với các đề còn lại`;
      }
      if (els.btnActionStudy) els.btnActionStudy.classList.toggle('hidden', !hasPreAll);
      if (els.deckActionChaptersMeta) {
        els.deckActionChaptersMeta.classList.remove('hidden');
        els.deckActionChaptersMeta.innerHTML = stdSet.breakdown
          .map((b) => `<span class="std-ch-chip">Ch.${b.chapter}: ${b.count} câu</span>`)
          .join('');
      }

      if (els.deckActionList) {
        const unseenBtn = !savedPr && done > 0 && remain > 0
          ? `
            <button type="button" class="deck-sub-item is-all" data-direct-mode="practice-unseen">
              <div class="deck-sub-info">
                <strong>▶ Làm tiếp ${remain} câu chưa làm</strong>
                <span>Bỏ qua ${done} câu đã làm trong đề này</span>
              </div>
              <span class="deck-sub-go">Làm tiếp ›</span>
            </button>
          `
          : '';
        els.deckActionList.innerHTML = `
          ${resumeHtml}
          <button type="button" class="deck-sub-item ${savedEx ? '' : 'is-primary-launch'}" data-direct-mode="exam">
            <div class="deck-sub-info">
              <strong>⏱️ ${savedEx ? 'Thi thử lại từ đầu' : 'Thi thử'} (${stdSet.count} câu • ${mins} phút)</strong>
              <span>Tự động trộn câu hỏi và 4 đáp án A/B/C/D</span>
            </div>
            <span class="deck-sub-go">Vào thi ›</span>
          </button>
          <button type="button" class="deck-sub-item is-all" data-direct-mode="practice">
            <div class="deck-sub-info">
              <strong>📝 ${savedPr ? 'Luyện tập lại từ đầu' : 'Luyện tập'} (${stdSet.count} câu)</strong>
              <span>Xem đáp án và giải thích chi tiết từng câu</span>
            </div>
            <span class="deck-sub-go">Luyện tập ›</span>
          </button>
          ${unseenBtn}
        `;
      }
    } else if (tgt.kind === 'all') {
      const totalQ = ALL_QUESTIONS.length;
      const doneCount = ALL_QUESTIONS.filter((q) => store.progress[q.id]).length;
      const remain = Math.max(0, totalQ - doneCount);
      const savedAll = App.fn.getSavedDeckSession ? App.fn.getSavedDeckSession('all:practice') : null;
      const resumeHtml = buildResumePromptHtml([savedAll]);

      if (els.deckActionBadge) els.deckActionBadge.textContent = `Toàn bộ ngân hàng • ${totalQ} câu`;
      if (els.deckActionTitle) els.deckActionTitle.textContent = 'Ôn tập toàn bộ môn học';
      if (els.deckActionSub) {
        els.deckActionSub.textContent = `Đã làm ${doneCount}/${totalQ} câu • Bao phủ toàn bộ các chương`;
      }
      if (els.btnActionStudy) els.btnActionStudy.classList.add('hidden');
      if (els.deckActionChaptersMeta) {
        els.deckActionChaptersMeta.classList.add('hidden');
        els.deckActionChaptersMeta.innerHTML = '';
      }
      if (els.deckActionList) {
        const unseenBtn = !savedAll && doneCount > 0 && remain > 0
          ? `
            <button type="button" class="deck-sub-item is-all" data-direct-mode="practice-unseen">
              <div class="deck-sub-info">
                <strong>▶ Làm tiếp ${remain} câu chưa làm</strong>
                <span>Bỏ qua ${doneCount} câu đã làm trước đó</span>
              </div>
              <span class="deck-sub-go">Làm tiếp ›</span>
            </button>
          `
          : '';
        els.deckActionList.innerHTML = `
          ${resumeHtml}
          <button type="button" class="deck-sub-item ${savedAll ? '' : 'is-primary-launch'}" data-direct-mode="practice">
            <div class="deck-sub-info">
              <strong>📝 ${savedAll ? 'Bắt đầu lại từ đầu' : 'Luyện tập toàn bộ'} (${totalQ} câu)</strong>
              <span>Ôn toàn bộ kho câu hỏi, xem đáp án &amp; giải thích ngay</span>
            </div>
            <span class="deck-sub-go">Làm mới ›</span>
          </button>
          ${unseenBtn}
        `;
      }
    }
  }

  function startFromDeckAction(actionMode) {
    const tgt = state.deckActionTarget;
    if (!tgt) return;
    const isUnseenOnly = actionMode === 'practice-unseen';
    const isExamMode = actionMode === 'exam' || (actionMode !== 'practice' && !isUnseenOnly && state.deckActionMode === 'exam');
    const modeSuffix = isExamMode ? 'exam' : 'practice';
    const deckKey = tgt.kind === 'all' ? 'all:practice' : `${tgt.kind}:${tgt.id}:${modeSuffix}`;

    let pool = [];
    let title = '';

    if (tgt.kind === 'chapter') {
      const ch = state.CHAPTER_MAP[Number(tgt.id)];
      if (!ch) return;
      const isExamUnit = state.currentSubject && state.currentSubject.unitLabel === 'Đề';
      pool = ch.questions.slice();
      title = isExamUnit
        ? `${ch.shortTitle || ch.title} (${pool.length} câu)`
        : `Ch.${ch.chapter}: ${ch.shortTitle || ch.title} (${pool.length} câu)`;
    } else if (tgt.kind === 'standard') {
      const stdSet = (state.standardExamSets || []).find((s) => s.id === tgt.id);
      if (!stdSet) return;
      pool = stdSet.questions.slice();
      title = `${stdSet.title} (${stdSet.count} câu)`;
    } else if (tgt.kind === 'all') {
      pool = state.ALL_QUESTIONS.slice();
      title = `Ôn tập toàn bộ (${pool.length} câu)`;
    }

    if (!pool.length) {
      utils.showToast('Chưa có câu hỏi trong mục này!');
      return;
    }

    if (isExamMode) {
      pool =
        tgt.kind === 'standard' && App.orderQuestionsByThreeTiers
          ? App.orderQuestionsByThreeTiers(pool, true)
          : utils.shuffleArray(pool);
      closeAllSheets();
      App.fn.startSession({
        mode: 'exam',
        title,
        deckKey,
        questions: pool,
        durationSec: getExamMinutesForCount(pool.length) * 60,
        shuffleOptions: true,
      });
      return;
    }

    const prep = preparePracticeQuestions(pool, isUnseenOnly, tgt.kind === 'standard');
    if (!prep) return;
    closeAllSheets();
    App.fn.startSession({
      mode: 'practice',
      title: isUnseenOnly ? `${title} · Chưa làm (${prep.questions.length} câu)` : title,
      deckKey,
      questions: prep.questions,
      durationSec: 0,
      shuffleOptions: prep.shuffleOptions,
      smartTagsMap: prep.smartTagsMap,
    });
  }

  function resumeFromDeckAction(deckKey) {
    closeAllSheets();
    App.fn.resumeSavedSession(deckKey);
  }

  function restartFromDeckAction(deckKey, restartMode) {
    if (App.fn.clearSavedDeckSession) {
      App.fn.clearSavedDeckSession(deckKey);
    }
    startFromDeckAction(restartMode);
  }

  function startRandomStandardExam() {
    const draw = App.drawRandomStandardExam(50);
    if (!draw || !draw.questions.length) {
      utils.showToast('Chưa có câu hỏi trong kho!');
      return;
    }
    const mins = getExamMinutesForCount(draw.questions.length);
    if (draw.cycleReset) {
      utils.showToast(`🔄 Đã bốc hết vòng câu hỏi, bắt đầu vòng mới không trùng (${draw.questions.length} câu)!`, 2600);
    }
    App.fn.startSession({
      mode: 'exam',
      title: `Đề Random chuẩn thi (${draw.questions.length} câu)`,
      questions: draw.questions,
      durationSec: mins * 60,
      shuffleOptions: true,
    });
  }

  function openPreStudy(kind, id) {
    const { DATA, CHAPTER_MAP, DECK_MAP } = state;
    const pre = DATA.preStudy;
    if (!pre) return;

    let guide = null;
    let title = '';
    let badge = '';
    let count = 0;
    let isExam = false;
    let durationMin = 0;

    if (kind === 'chapter') {
      const ch = CHAPTER_MAP[Number(id)];
      guide = pre.byChapter && pre.byChapter[Number(id)];
      if (!ch || !guide) return;
      title = `Chương ${ch.chapter}: ${ch.shortTitle}`;
      badge = `Kiến thức bài giảng • ${ch.questions.length} câu`;
      count = ch.questions.length;
    } else if (kind === 'all') {
      if (!pre.byChapter) return;
      const groups = DATA.chapters
        .map((ch) => {
          const g = pre.byChapter[ch.chapter];
          return g && Array.isArray(g.lessons)
            ? { heading: `Chương ${ch.chapter}: ${ch.title}`, lessons: g.lessons }
            : null;
        })
        .filter(Boolean);
      if (!groups.length) return;
      guide = { intro: 'Tổng hợp kiến thức trọng tâm toàn bộ các chương trước khi làm đề chuẩn thi.', groups };
      title = `${state.currentSubject.headerTitle} — Tổng hợp kiến thức`;
      badge = `Kiến thức đầy đủ • ${state.ALL_QUESTIONS.length} câu`;
      count = state.ALL_QUESTIONS.length;
    } else if (kind === 'deck') {
      const deck = DECK_MAP && DECK_MAP[id];
      guide = pre.byDeck && pre.byDeck[id];
      if (!deck || !guide) return;
      const dQs = App.getDeckQuestions(deck);
      title = deck.title;
      badge = `Kiến thức bộ đề • ${dQs.length} câu${deck.durationMin ? ` • ${deck.durationMin} phút` : ''}`;
      count = dQs.length;
      isExam = deck.mode === 'exam';
      durationMin = deck.durationMin || 0;
    }

    if (!guide) return;
    state.preStudyTarget = { kind, id };
    if (els.preStudyBadge) els.preStudyBadge.textContent = badge;
    if (els.preStudyTitle) els.preStudyTitle.textContent = title;

    const blocks = [];
    if (guide.intro) {
      blocks.push(`<p class="ps-intro">${utils.escapeHtml(guide.intro)}</p>`);
    }

    let resolvedGroups = Array.isArray(guide.groups) ? guide.groups : null;
    if (!resolvedGroups && Array.isArray(guide.lessonIds) && pre.byChapter) {
      const wantIds = new Set(guide.lessonIds);
      resolvedGroups = [];
      DATA.chapters.forEach((ch) => {
        const chGuide = pre.byChapter[ch.chapter];
        const chLessons = chGuide && Array.isArray(chGuide.lessons)
          ? chGuide.lessons.filter((ls) => wantIds.has(ls.id))
          : [];
        if (chLessons.length) {
          resolvedGroups.push({
            heading: `Chương ${ch.chapter}: ${ch.title}`,
            lessons: chLessons,
          });
        }
      });
    }

    if (Array.isArray(resolvedGroups) && resolvedGroups.length) {
      resolvedGroups.forEach((grp) => {
        const itemsHtml = (grp.lessons || [])
          .map(
            (ls) => `
          <article class="ps-lesson">
            <h4 class="ps-lesson-title">${utils.escapeHtml(ls.title)}</h4>
            <p class="ps-lesson-body">${utils.escapeHtml(ls.body)}</p>
            ${ls.formula ? `<div class="ps-lesson-formula">${utils.escapeHtml(ls.formula)}</div>` : ''}
            ${ls.example ? `<div class="ps-lesson-example"><strong>Ví dụ:</strong> ${utils.escapeHtml(ls.example)}</div>` : ''}
          </article>
        `
          )
          .join('');
        blocks.push(`
          <section class="ps-group">
            ${grp.heading ? `<h3 class="ps-group-heading">${utils.escapeHtml(grp.heading)}</h3>` : ''}
            ${itemsHtml}
          </section>
        `);
      });
    } else if (Array.isArray(guide.lessons) && guide.lessons.length) {
      const itemsHtml = guide.lessons
        .map(
          (ls) => `
        <article class="ps-lesson">
          <h4 class="ps-lesson-title">${utils.escapeHtml(ls.title)}</h4>
          <p class="ps-lesson-body">${utils.escapeHtml(ls.body)}</p>
          ${ls.formula ? `<div class="ps-lesson-formula">${utils.escapeHtml(ls.formula)}</div>` : ''}
          ${ls.example ? `<div class="ps-lesson-example"><strong>Ví dụ:</strong> ${utils.escapeHtml(ls.example)}</div>` : ''}
        </article>
      `
        )
        .join('');
      blocks.push(`<section class="ps-group">${itemsHtml}</section>`);
    }

    if (els.preStudyBody) {
      if (!blocks.length && guide.concepts && Array.isArray(guide.concepts)) {
        const fallbackLessons = guide.concepts
          .map(
            (c) => `
          <article class="ps-lesson">
            <h4 class="ps-lesson-title">${utils.escapeHtml(c.title)}</h4>
            <p class="ps-lesson-body">${utils.escapeHtml(c.body)}</p>
          </article>
        `
          )
          .join('');
        blocks.push(`<section class="ps-group">${fallbackLessons}</section>`);
      }
      if (!blocks.length) {
        const srcQs =
          kind === 'deck' && DECK_MAP[id]
            ? App.getDeckQuestions(DECK_MAP[id])
            : kind === 'chapter' && CHAPTER_MAP[Number(id)]
              ? CHAPTER_MAP[Number(id)].questions || []
              : [];
        const qsLessons = srcQs
          .slice(0, 20)
          .map(
            (q, i) => `
          <article class="ps-lesson">
            <h4 class="ps-lesson-title">${i + 1}. ${utils.escapeHtml(q.legalRef || q.question)}</h4>
            <p class="ps-lesson-body">${utils.escapeHtml(q.explanation || q.question)}</p>
          </article>
        `
          )
          .join('');
        if (qsLessons) blocks.push(`<section class="ps-group">${qsLessons}</section>`);
      }
      els.preStudyBody.innerHTML = blocks.join('');
      els.preStudyBody.scrollTop = 0;
    }
    if (els.btnStartFromPreStudy) {
      els.btnStartFromPreStudy.textContent = isExam
        ? `⏱️ Vào thi (${count} câu • ${durationMin}p)`
        : `▶ Làm ${count} câu (Dễ → Khó)`;
    }
    if (els.btnStartShuffledFromPreStudy) {
      els.btnStartShuffledFromPreStudy.classList.toggle('hidden', isExam);
    }

    openSheet(els.sheetPreStudy);
  }

  function startFromPreStudy(shouldShuffle) {
    const tgt = state.preStudyTarget;
    closeAllSheets();
    if (!tgt) return;
    if (tgt.kind === 'deck') {
      startDeckSession(tgt.id, shouldShuffle);
      return;
    }
    if (tgt.kind === 'chapter') {
      const ch = state.CHAPTER_MAP[Number(tgt.id)];
      if (!ch) return;
      const prep = preparePracticeQuestions(ch.questions);
      if (!prep) return;
      App.fn.startSession({
        mode: 'practice',
        title: `Chương ${ch.chapter}: ${ch.shortTitle}`,
        deckKey: `chapter:${ch.chapter}:practice`,
        questions: prep.questions,
        shuffleOptions: Boolean(shouldShuffle) || prep.shuffleOptions,
        smartTagsMap: prep.smartTagsMap,
      });
    }
  }

  function renderExamSetup() {
    const { DATA, store, examConfig } = state;
    if (els.examCountGroup) {
      els.examCountGroup.querySelectorAll('.chip').forEach((c) => {
        c.classList.toggle('active', Number(c.dataset.value) === examConfig.count);
      });
    }
    if (els.examTimeGroup) {
      els.examTimeGroup.querySelectorAll('.chip').forEach((c) => {
        c.classList.toggle('active', Number(c.dataset.value) === examConfig.minutes);
      });
    }
    if (els.examLevelBox) {
      els.examLevelBox.classList.add('hidden');
      examConfig.level = 'all';
    }
    const hasCore = App.subjectHasCore();
    const coreChip = App.$('examCoreChip');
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
            <span>Chương ${ch.chapter}: ${utils.escapeHtml(ch.shortTitle)}</span>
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
                <strong>${utils.escapeHtml(h.title || 'Đề thi thử')}</strong>
                <div style="font-size:0.78rem;color:var(--text-muted)">
                  ${dateStr} • Đúng ${h.correct}/${h.total} câu • ${utils.formatTime(h.durationSec)}
                </div>
              </div>
              <div class="hist-score">${h.score10} đ</div>
            </div>
          `;
        })
        .join('');
    }
  }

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
    if (els.sheetPreStudy) els.sheetPreStudy.classList.add('hidden');
    if (els.sheetDeckAction) els.sheetDeckAction.classList.add('hidden');
    document.body.style.overflow = '';
  }

  Object.assign(App.fn, {
    applySettings,
    setHeaderTitle,
    switchView,
    renderSubjects,
    renderHome,
    sortQuestionsByDifficulty,
    preparePracticeQuestions,
    startDeckSession,
    openDeckActionPopup,
    startFromDeckAction,
    resumeFromDeckAction,
    restartFromDeckAction,
    startRandomStandardExam,
    openPreStudy,
    startFromPreStudy,
    renderExamSetup,
    openSheet,
    closeAllSheets,
  });
})(window.QuizApp);

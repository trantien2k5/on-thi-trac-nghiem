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
      instantFeedback,
      autoScrollExp,
      autoAdvance,
      practiceShuffle,
      practiceUnseen,
      haptic: useHaptic,
    } = state.store.settings;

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
        const hasResume = Boolean(
          sStore.activeSession &&
            !sStore.activeSession.submitted &&
            Array.isArray(sStore.activeSession.items) &&
            sStore.activeSession.items.some((it) => it && qIdSet.has(it.id))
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
                <span>${chCount} ${s.id === 'cnxhkh' ? 'phần' : 'chương'}</span>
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
    if (els.heroPill) els.heroPill.textContent = currentSubject.heroPill;
    if (els.heroTitle) els.heroTitle.textContent = currentSubject.heroTitle;
    if (els.heroSub) els.heroSub.textContent = currentSubject.heroSub;
    if (els.legalCardTitle) els.legalCardTitle.textContent = currentSubject.legalTitle;

    const total = ALL_QUESTIONS.length;
    if (els.btnPracticeAll) els.btnPracticeAll.textContent = `Làm cả ${total} câu →`;

    const doneIds = Object.keys(store.progress).filter((id) => state.QUESTION_MAP[id]);
    const doneCount = doneIds.length;
    const totalAttempts = doneIds.reduce(
      (sum, id) => sum + (store.progress[id].correct || 0) + (store.progress[id].wrong || 0),
      0
    );
    const totalCorrectAttempts = doneIds.reduce((sum, id) => sum + (store.progress[id].correct || 0), 0);
    const acc = totalAttempts ? Math.round((totalCorrectAttempts / totalAttempts) * 100) : 0;
    const pct = total ? Math.round((doneCount / total) * 100) : 0;

    const validWrongIds = (store.wrongIds || []).filter((id) => state.QUESTION_MAP[id]);
    const validBookmarks = (store.bookmarks || []).filter((id) => state.QUESTION_MAP[id]);
    if (validWrongIds.length !== (store.wrongIds || []).length || validBookmarks.length !== (store.bookmarks || []).length) {
      store.wrongIds = validWrongIds;
      store.bookmarks = validBookmarks;
      App.saveStore();
    }

    const circumference = 207.35;
    if (els.homeRingFill) els.homeRingFill.style.strokeDashoffset = String(circumference * (1 - pct / 100));
    if (els.homePercent) els.homePercent.textContent = `${pct}%`;
    if (els.statDone) els.statDone.textContent = `${doneCount}/${total}`;
    if (els.statAccuracy) els.statAccuracy.textContent = `${acc}%`;
    if (els.statWrong) els.statWrong.textContent = `${validWrongIds.length}`;
    if (els.statSaved) els.statSaved.textContent = `${validBookmarks.length}`;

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
      els.qaBookmarkCount.textContent = `Ôn ${validBookmarks.length} đã lưu`;
    }

    if (els.smartPracticeSub) {
      const smartStep = Number(store.smartStep) || 0;
      const smartStats = store.smartStats || {};
      const dueCount = ALL_QUESTIONS.filter((q) => {
        const st = smartStats[q.id];
        return st && st.streak >= 1 && smartStep >= st.nextDueStep && !validWrongIds.includes(q.id);
      }).length;
      const unseenCount = ALL_QUESTIONS.filter((q) => !store.progress[q.id]).length;
      const parts = [];
      if (validWrongIds.length) parts.push(`Ưu tiên ${validWrongIds.length} câu sai`);
      if (dueCount) parts.push(`${dueCount} câu đến hạn ôn`);
      if (unseenCount) parts.push(`${unseenCount} câu mới`);
      els.smartPracticeSub.textContent = parts.length
        ? `${parts.join(' • ')} • Tự chọn câu kế tiếp`
        : `Đã làm ${doneCount}/${total} câu • Vòng lặp ôn tập giữ trí nhớ`;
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

    const hasPreStudyCh = Boolean(DATA.preStudy && DATA.preStudy.byChapter);
    els.chapterList.innerHTML = DATA.chapters
      .map((ch) => {
        const qCount = ch.questions.length;
        const chDone = ch.questions.filter((q) => store.progress[q.id]).length;
        const chRight = ch.questions.filter(
          (q) => store.progress[q.id] && store.progress[q.id].last === 'correct'
        ).length;
        const chLaw = ch.questions.filter((q) => q.lawUpdated).length;
        const chPct = qCount ? Math.round((chDone / qCount) * 100) : 0;
        const subDecks = App.getChapterSubDecks(ch, 20);
        const subLabel = subDecks.length > 1 ? `${subDecks.length} đề (20 câu)` : `1 đề (${qCount} câu)`;

        return `
          <div class="chapter-card" role="button" tabindex="0" data-chapter="${ch.chapter}">
            <div class="ch-top">
              <div class="ch-num-badge">C${ch.chapter}</div>
              <div class="ch-info">
                <div class="ch-title">Chương ${ch.chapter}: ${utils.escapeHtml(ch.title)}</div>
                <div class="ch-meta">
                  <span>${qCount} câu</span>
                  <span>•</span>
                  <span>${subLabel}</span>
                  <span>•</span>
                  <span>Đã làm ${chDone}/${qCount}${chDone ? ` (${chRight} đúng)` : ''}</span>
                  ${chLaw ? `<span class="ch-law-pill">⚡ ${chLaw} luật mới</span>` : ''}
                </div>
              </div>
              <span class="ch-chevron" aria-hidden="true">${hasPreStudyCh && DATA.preStudy.byChapter[ch.chapter] ? '📖 ›' : '›'}</span>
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

    const stdSets = App.buildStandardExamSets(ALL_QUESTIONS, DATA.chapters, 50);
    state.standardExamSets = stdSets;
    if (els.standardExamSection && els.standardExamList) {
      els.standardExamSection.classList.toggle('hidden', !stdSets.length);
      if (els.standardExamSub) {
        const usedInCycle = (store.examCycleUsedIds || []).filter((id) => state.QUESTION_MAP[id]).length;
        const remainCycle = Math.max(0, total - usedInCycle);
        els.standardExamSub.textContent =
          `${stdSets.length} đề phủ 100% kho (${total} câu, 0 trùng) • Lượt Random còn ${remainCycle}/${total} câu chưa bốc`;
      }
      els.standardExamList.innerHTML = stdSets
        .map((st) => {
          const done = st.questions.filter((q) => store.progress[q.id]).length;
          const pctSet = st.count ? Math.round((done / st.count) * 100) : 0;
          const chCount = st.breakdown.length;
          return `
            <div class="std-exam-card" role="button" tabindex="0" data-std-exam="${utils.escapeHtml(st.id)}">
              <div class="ch-top">
                <div class="ch-num-badge std-badge">${st.index < 10 ? `Đ${st.index}` : st.index}</div>
                <div class="ch-info">
                  <div class="ch-title">${utils.escapeHtml(st.title)} <span class="std-q-pill">${st.count} câu</span></div>
                  <div class="ch-meta">
                    <span>Phủ ${chCount}/${DATA.chapters.length} chương</span>
                    <span>•</span>
                    <span>${st.isPartial ? 'Phần còn lại trong kho' : 'Chuẩn cấu trúc thi'}</span>
                    <span>•</span>
                    <span>Đã làm ${done}/${st.count}</span>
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
    renderWeaknessCard();
  }

  function renderWeaknessCard() {
    if (!els.weaknessCard) return;
    const { DATA, QUESTION_MAP, store } = state;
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
        `<button type="button" class="weak-action-btn" id="btnPracticeWeakCh" data-ch="${weakestCh.ch.chapter}">🎯 Luyện Ch.${weakestCh.ch.chapter}: ${utils.escapeHtml(weakestCh.ch.shortTitle)} (${weakestCh.acc}% đúng)</button>`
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

  function sortQuestionsByDifficulty(pool) {
    const rank = { easy: 0, medium: 1, hard: 2 };
    return pool.slice().sort((a, b) => {
      const ra = Object.prototype.hasOwnProperty.call(rank, a.level) ? rank[a.level] : 1;
      const rb = Object.prototype.hasOwnProperty.call(rank, b.level) ? rank[b.level] : 1;
      if (ra !== rb) return ra - rb;
      return (a.chapter - b.chapter) || ((a.num || 0) - (b.num || 0));
    });
  }

  function preparePracticeQuestions(questions) {
    let pool = questions.slice();
    if (state.store.settings.practiceUnseen) {
      pool = pool.filter((q) => !(state.store.progress[q.id] && state.store.progress[q.id].last === 'correct'));
      if (!pool.length) {
        utils.showToast('🎉 Bạn đã trả lời đúng hết các câu trong mục này!');
        return null;
      }
    }
    const shouldShuffle = Boolean(state.store.settings.practiceShuffle);
    if (shouldShuffle) {
      pool = utils.shuffleArray(pool);
    } else if (App.subjectHasLevels()) {
      pool = sortQuestionsByDifficulty(pool);
    }
    return { questions: pool, shuffleOptions: shouldShuffle };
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
    if (shouldShuffle) {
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
    });
  }

  function getExamMinutesForCount(qCount) {
    if (state.currentSubject.id === 'ttqt') {
      return Math.max(10, Math.round(qCount * 1.5));
    }
    return Math.max(10, Math.round(qCount * 0.75));
  }

  function openDeckActionPopup(kind, id) {
    state.deckActionTarget = { kind, id };
    state.deckActionMode = kind === 'standard' ? 'exam' : 'practice';
    if (els.chkActionShuffle) els.chkActionShuffle.checked = true;
    if (els.chkActionUnseen) els.chkActionUnseen.checked = Boolean(state.store.settings.practiceUnseen);
    renderDeckActionPopup();
    openSheet(els.sheetDeckAction);
  }

  function setDeckActionMode(mode) {
    state.deckActionMode = mode === 'exam' ? 'exam' : 'practice';
    renderDeckActionPopup();
  }

  function renderDeckActionPopup() {
    const tgt = state.deckActionTarget;
    if (!tgt) return;
    const { DATA, CHAPTER_MAP, store, deckActionMode } = state;
    const isExamMode = deckActionMode === 'exam';

    if (els.actionModeSeg) {
      els.actionModeSeg.querySelectorAll('[data-action-mode]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.actionMode === deckActionMode);
      });
    }
    if (els.wrapActionUnseen) {
      els.wrapActionUnseen.classList.toggle('hidden', isExamMode);
    }

    if (tgt.kind === 'chapter') {
      const ch = CHAPTER_MAP[Number(tgt.id)];
      if (!ch) return;
      const subDecks = App.getChapterSubDecks(ch, 20);
      const doneCount = ch.questions.filter((q) => store.progress[q.id]).length;
      const hasStudy = Boolean(DATA.preStudy && DATA.preStudy.byChapter && DATA.preStudy.byChapter[ch.chapter]);

      if (els.deckActionBadge) els.deckActionBadge.textContent = `Chương ${ch.chapter} • ${ch.questions.length} câu`;
      if (els.deckActionTitle) els.deckActionTitle.textContent = ch.title;
      if (els.deckActionSub) {
        els.deckActionSub.textContent = `Đã làm ${doneCount}/${ch.questions.length} câu • Chia ${subDecks.length} đề (tối đa 20 câu/đề)`;
      }
      if (els.btnActionStudy) els.btnActionStudy.classList.toggle('hidden', !hasStudy);
      if (els.deckActionChaptersMeta) {
        els.deckActionChaptersMeta.classList.add('hidden');
        els.deckActionChaptersMeta.innerHTML = '';
      }

      const itemsHtml = subDecks
        .map((sd) => {
          const sdDone = sd.questions.filter((q) => store.progress[q.id]).length;
          const mins = getExamMinutesForCount(sd.count);
          const rightLbl = isExamMode ? `⏱️ Thi (${mins}p)` : '▶ Luyện';
          return `
            <button type="button" class="deck-sub-item" data-sub-idx="${sd.index}">
              <div class="deck-sub-info">
                <strong>${utils.escapeHtml(sd.title)} (${sd.count} câu)</strong>
                <span>${utils.escapeHtml(sd.rangeLabel)} • Đã làm ${sdDone}/${sd.count}</span>
              </div>
              <span class="deck-sub-go">${rightLbl}</span>
            </button>
          `;
        })
        .join('');

      const allRow =
        subDecks.length > 1
          ? `
            <button type="button" class="deck-sub-item is-all" data-sub-idx="all">
              <div class="deck-sub-info">
                <strong>Làm cả Chương ${ch.chapter} (${ch.questions.length} câu)</strong>
                <span>Gồm toàn bộ ${subDecks.length} đề gộp chung</span>
              </div>
              <span class="deck-sub-go">${isExamMode ? `⏱️ Thi (${getExamMinutesForCount(ch.questions.length)}p)` : '▶ Luyện'}</span>
            </button>
          `
          : '';

      if (els.deckActionList) els.deckActionList.innerHTML = itemsHtml + allRow;
    } else if (tgt.kind === 'standard') {
      const stdSet = (state.standardExamSets || []).find((s) => s.id === tgt.id);
      if (!stdSet) return;
      const done = stdSet.questions.filter((q) => store.progress[q.id]).length;
      const mins = getExamMinutesForCount(stdSet.count);
      const hasPreAll = Boolean(DATA.preStudy && DATA.preStudy.byChapter);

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

      const startLabel = isExamMode
        ? `⏱️ Vào Thi thử (${stdSet.count} câu • ${mins} phút)`
        : `▶ Vào Luyện tập (${stdSet.count} câu)`;

      if (els.deckActionList) {
        els.deckActionList.innerHTML = `
          <button type="button" class="deck-sub-item is-primary-launch" data-sub-idx="std">
            <div class="deck-sub-info">
              <strong>${startLabel}</strong>
              <span>Mỗi lần bấm tự động đảo thứ tự câu hỏi và 4 đáp án A/B/C/D</span>
            </div>
            <span class="deck-sub-go">Bắt đầu ›</span>
          </button>
        `;
      }
    }
  }

  function startFromDeckAction(subKey) {
    const tgt = state.deckActionTarget;
    if (!tgt) return;
    const isExamMode = state.deckActionMode === 'exam';
    const shouldShuffle = els.chkActionShuffle ? Boolean(els.chkActionShuffle.checked) : true;
    const onlyUnseen = !isExamMode && els.chkActionUnseen ? Boolean(els.chkActionUnseen.checked) : false;

    let pool = [];
    let title = '';

    if (tgt.kind === 'chapter') {
      const ch = state.CHAPTER_MAP[Number(tgt.id)];
      if (!ch) return;
      if (subKey === 'all') {
        pool = ch.questions.slice();
        title = `Ch.${ch.chapter}: ${ch.shortTitle || ch.title}`;
      } else {
        const subDecks = App.getChapterSubDecks(ch, 20);
        const pickedSub = subDecks.find((sd) => String(sd.index) === String(subKey));
        if (!pickedSub) return;
        pool = pickedSub.questions.slice();
        title = `Ch.${ch.chapter} • ${pickedSub.title} (${pickedSub.count} câu)`;
      }
    } else if (tgt.kind === 'standard') {
      const stdSet = (state.standardExamSets || []).find((s) => s.id === tgt.id);
      if (!stdSet) return;
      pool = stdSet.questions.slice();
      title = `${stdSet.title} (${stdSet.count} câu)`;
    }

    if (onlyUnseen) {
      const filtered = pool.filter((q) => !(state.store.progress[q.id] && state.store.progress[q.id].last === 'correct'));
      if (!filtered.length) {
        utils.showToast('🎉 Bạn đã trả lời đúng hết các câu trong đề này!');
        return;
      }
      pool = filtered;
    }

    if (!pool.length) {
      utils.showToast('Chưa có câu hỏi trong đề này!');
      return;
    }

    if (shouldShuffle) {
      pool = utils.shuffleArray(pool);
    } else if (App.subjectHasLevels()) {
      pool = sortQuestionsByDifficulty(pool);
    }

    closeAllSheets();
    App.fn.startSession({
      mode: isExamMode ? 'exam' : 'practice',
      title,
      questions: pool,
      durationSec: isExamMode ? getExamMinutesForCount(pool.length) * 60 : 0,
      shuffleOptions: shouldShuffle,
    });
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
      let pool = ch.questions.slice();
      if (state.store.settings.practiceUnseen) {
        const unseen = pool.filter((q) => !(state.store.progress[q.id] && state.store.progress[q.id].last === 'correct'));
        if (unseen.length) pool = unseen;
      }
      if (shouldShuffle) {
        pool = utils.shuffleArray(pool);
      } else if (App.subjectHasLevels()) {
        pool = sortQuestionsByDifficulty(pool);
      }
      App.fn.startSession({
        mode: 'practice',
        title: `Chương ${ch.chapter}: ${ch.shortTitle}`,
        questions: pool,
        shuffleOptions: shouldShuffle,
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

  function renderBankFilters() {
    const { ALL_QUESTIONS, DATA, currentSubject } = state;
    const total = ALL_QUESTIONS.length;
    const hasLaw = (DATA.meta.lawUpdatedCount || 0) > 0;
    const pills = [
      { key: 'all', label: `Tất cả (${total})` },
      ...(hasLaw ? [{ key: 'law', label: `⚡ Luật mới (${DATA.meta.lawUpdatedCount})` }] : []),
      { key: 'wrong', label: 'Hay sai' },
      { key: 'saved', label: 'Đánh dấu' },
      ...DATA.chapters.map((ch) => ({
        key: `ch${ch.chapter}`,
        label: currentSubject.id === 'cnxhkh' ? ch.shortTitle : `Chương ${ch.chapter}`,
      })),
    ];

    if (!pills.some((p) => p.key === state.bankFilter)) {
      state.bankFilter = 'all';
    }

    els.bankFilterBar.innerHTML = pills
      .map(
        (p) =>
          `<button class="filter-pill ${p.key === state.bankFilter ? 'active' : ''}" data-filter="${p.key}">${utils.escapeHtml(p.label)}</button>`
      )
      .join('');
  }

  function getFilteredBankQuestions() {
    const { ALL_QUESTIONS, store, bankFilter, bankQuery } = state;
    const qNorm = utils.removeDiacritics(bankQuery.trim());
    return ALL_QUESTIONS.filter((q) => {
      if (bankFilter === 'law' && !q.lawUpdated) return false;
      if ((bankFilter === 'easy' || bankFilter === 'medium' || bankFilter === 'hard') && q.level !== bankFilter) {
        return false;
      }
      if ((bankFilter === 'core' || bankFilter === 'formula' || bankFilter === 'trap') &&
          !App.filterQuestionsByTag([q], bankFilter).length) {
        return false;
      }
      if (bankFilter === 'wrong' && !store.wrongIds.includes(q.id)) return false;
      if (bankFilter === 'saved' && !store.bookmarks.includes(q.id)) return false;
      if (bankFilter.startsWith('ch')) {
        const chNum = Number(bankFilter.slice(2));
        if (q.chapter !== chNum) return false;
      }
      if (qNorm) {
        const hay = utils.removeDiacritics(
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
    els.btnToggleShowAllAns.textContent = state.bankShowAllAns ? 'Ẩn tất cả đáp án' : 'Hiện tất cả đáp án';

    if (!list.length) {
      els.bankList.innerHTML = '<div class="empty-state">Không tìm thấy câu hỏi phù hợp.</div>';
      return;
    }

    const slice = list.slice(0, state.bankLimit);
    let html = slice
      .map((q) => {
        const ch = state.CHAPTER_MAP[q.chapter];
        const optsHtml = ['A', 'B', 'C', 'D']
          .map((l) => {
            const isCorrect = state.bankShowAllAns && q.answer === l;
            return `<div class="bank-opt-row ${isCorrect ? 'is-correct' : ''}"><strong>${l}.</strong> ${utils.escapeHtml(q.options[l])}</div>`;
          })
          .join('');

        return `
          <article class="bank-card" data-qid="${q.id}">
            <div class="bank-card-head">
              <span>Ch.${q.chapter}: ${utils.escapeHtml(ch.shortTitle)} • Câu ${q.num}</span>
              ${q.level === 'easy' ? '<span class="q-tag q-tag-easy">🟢 Cơ bản</span>' : q.level === 'medium' ? '<span class="q-tag q-tag-med">🟡 Trung bình</span>' : q.level === 'hard' ? '<span class="q-tag q-tag-hard">🔴 Nâng cao</span>' : ''}
              ${q.isCore ? '<span class="ch-core-pill">🎯 Trọng tâm</span>' : ''}
              ${q.lawUpdated ? '<span class="ch-law-pill">⚡ Luật mới</span>' : ''}
            </div>
            <p class="bank-q-text">${utils.escapeHtml(q.question)}</p>
            <div class="bank-opts">${optsHtml}</div>
            <button class="bank-toggle-btn" data-toggle-qid="${q.id}">
              ${state.bankShowAllAns ? '▲ Ẩn giải thích' : '▼ Xem đáp án & giải thích'}
            </button>
            <div class="bank-exp-wrap ${state.bankShowAllAns ? '' : 'hidden'}" id="bexp_${q.id}">
              <div style="margin-bottom:6px;font-weight:800;color:var(--success)">Đáp án đúng: ${q.answer}</div>
              ${
                q.lawUpdated && q.lawNote
                  ? `<div class="law-update-alert"><div class="law-alert-title">⚡ Cập nhật Luật 2025–2026</div><p>${utils.escapeHtml(q.lawNote)}</p></div>`
                  : ''
              }
              <div>${App.fn.renderOptionReasonsHtml(q, ['A', 'B', 'C', 'D'], null)}</div>
              ${
                q.legalRef
                  ? `<div class="exp-ref"><strong>Dẫn chứng / Căn cứ:</strong> ${utils.escapeHtml(q.legalRef)}</div>`
                  : ''
              }
            </div>
          </article>
        `;
      })
      .join('');

    if (list.length > state.bankLimit) {
      html += `<button class="btn-outline btn-block" id="btnLoadMoreBank">Xem thêm (${list.length - state.bankLimit} câu nữa)</button>`;
    }

    els.bankList.innerHTML = html;
  }

  function renderHandbookView() {
    if (!els.handbookModeSeg) return;
    els.handbookModeSeg.querySelectorAll('button').forEach((b) => {
      b.classList.toggle('active', b.dataset.mode === state.handbookMode);
    });
    els.handbookPane.classList.toggle('hidden', state.handbookMode !== 'handbook');
    els.flashcardPane.classList.toggle('hidden', state.handbookMode !== 'flashcard');

    if (state.handbookMode === 'handbook') {
      renderHandbookSections();
    } else {
      initFlashcardSources();
      loadFlashcardDeck(false);
    }
  }

  function renderHandbookSections() {
    const cs = window.SUBJECT_CHEATSHEETS && window.SUBJECT_CHEATSHEETS[state.currentSubject.id];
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
    if (!filterPills.some((p) => p.key === state.handbookSectionFilter)) {
      state.handbookSectionFilter = 'all';
    }
    els.handbookFilterBar.innerHTML = filterPills
      .map(
        (p) =>
          `<button class="filter-pill ${p.key === state.handbookSectionFilter ? 'active' : ''}" data-hfilter="${p.key}">${utils.escapeHtml(p.label)}</button>`
      )
      .join('');

    const qNorm = utils.removeDiacritics(state.handbookQuery.trim());
    const rendered = cs.sections
      .filter((s) => state.handbookSectionFilter === 'all' || s.id === state.handbookSectionFilter)
      .map((s) => {
        const items = s.items.filter((it) => {
          if (!qNorm) return true;
          return utils.removeDiacritics(`${it.name} ${it.formula} ${it.note}`).includes(qNorm);
        });
        if (!items.length) return '';
        return `
          <div class="hb-section-card">
            <div class="hb-section-head">
              <h3>${utils.escapeHtml(s.title)}</h3>
              <span class="hb-badge">${items.length} mục</span>
            </div>
            <div class="hb-items">
              ${items
                .map(
                  (it) => `
                <div class="hb-item">
                  <div class="hb-item-name">${utils.escapeHtml(it.name)}</div>
                  <div class="hb-item-formula">${utils.escapeHtml(it.formula)}</div>
                  ${it.note ? `<div class="hb-item-note">${utils.escapeHtml(it.note)}</div>` : ''}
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
    const { ALL_QUESTIONS, DATA, store, currentSubject } = state;
    const cs = window.SUBJECT_CHEATSHEETS && window.SUBJECT_CHEATSHEETS[currentSubject.id];
    const opts = [];
    if (cs && cs.sections && cs.sections.length) {
      opts.push({ value: 'cheatsheet', label: '📖 Sổ tay: Công thức, Mốc số & Bẫy' });
    }
    opts.push({ value: 'all', label: `📚 Toàn bộ câu hỏi (${ALL_QUESTIONS.length} thẻ)` });
    if (App.subjectHasCore()) {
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

    if (!opts.some((o) => o.value === state.fcSource)) {
      state.fcSource = opts[0].value;
    }
    els.fcSourceSelect.innerHTML = opts
      .map((o) => `<option value="${o.value}" ${o.value === state.fcSource ? 'selected' : ''}>${utils.escapeHtml(o.label)}</option>`)
      .join('');
  }

  function loadFlashcardDeck(shouldShuffle) {
    const { ALL_QUESTIONS, QUESTION_MAP, CHAPTER_MAP, store, currentSubject, fcSource } = state;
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
      if (fcSource === 'core' || fcSource === 'formula' || fcSource === 'trap') {
        pool = App.filterQuestionsByTag(pool, fcSource);
      } else if (fcSource === 'wrong') {
        pool = store.wrongIds.map((id) => QUESTION_MAP[id]).filter(Boolean);
      } else if (fcSource === 'saved') {
        pool = store.bookmarks.map((id) => QUESTION_MAP[id]).filter(Boolean);
      } else if (fcSource.startsWith('ch_')) {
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

    if (shouldShuffle) cards = utils.shuffleArray(cards);
    state.fcCards = cards;
    state.fcIndex = 0;
    renderFlashcard();
  }

  function renderFlashcard() {
    els.fcCard.classList.remove('flipped');
    const knownSet = new Set(state.store.fcKnown || []);
    const masteredInDeck = state.fcCards.filter((c) => knownSet.has(c.id)).length;
    els.fcMasteredStats.textContent = `Đã thuộc: ${masteredInDeck}/${state.fcCards.length}`;

    if (!state.fcCards.length) {
      els.fcCounter.textContent = '0 / 0';
      els.fcFrontTag.innerHTML = '';
      els.fcFrontText.textContent = 'Chưa có thẻ nào trong bộ lọc này.';
      els.fcBackAnswer.textContent = '';
      els.fcBackNote.textContent = '';
      return;
    }

    if (state.fcIndex >= state.fcCards.length) state.fcIndex = 0;
    if (state.fcIndex < 0) state.fcIndex = state.fcCards.length - 1;

    const card = state.fcCards[state.fcIndex];
    const isKnown = knownSet.has(card.id);
    els.fcCounter.textContent = `Thẻ ${state.fcIndex + 1} / ${state.fcCards.length}`;
    els.fcFrontTag.innerHTML =
      `<span class="q-tag q-tag-mode">${utils.escapeHtml(card.tag)}</span>` +
      (isKnown ? '<span class="q-tag q-tag-formula">✅ Đã thuộc</span>' : '');
    els.fcFrontText.textContent = card.front;
    els.fcBackAnswer.textContent = card.answer;
    els.fcBackNote.textContent = card.note;
  }

  Object.assign(App.fn, {
    applySettings,
    setHeaderTitle,
    switchView,
    renderSubjects,
    renderHome,
    renderWeaknessCard,
    sortQuestionsByDifficulty,
    preparePracticeQuestions,
    startDeckSession,
    openDeckActionPopup,
    setDeckActionMode,
    startFromDeckAction,
    startRandomStandardExam,
    openPreStudy,
    startFromPreStudy,
    renderExamSetup,
    openSheet,
    closeAllSheets,
    renderBankFilters,
    renderBank,
    renderHandbookView,
    renderHandbookSections,
    initFlashcardSources,
    loadFlashcardDeck,
    renderFlashcard,
  });
})(window.QuizApp);

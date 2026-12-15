/* ==========================================================================
   App Bootstrap, Calculator, Event Bindings & PWA Update Manager
   ========================================================================== */
(function (App) {
  'use strict';

  const { SUBJECTS, els, state, utils, fn } = App;

  function updateCalcDisplay(evalFinal = false) {
    if (!els.calcExpr || !els.calcRes) return;
    const pretty = state.calcInput.replace(/\*/g, '×').replace(/\//g, '÷') || '0';
    els.calcExpr.textContent = pretty;
    if (!state.calcInput) {
      els.calcRes.textContent = '= 0';
      return;
    }
    const val = utils.evalMathExpr(state.calcInput);
    if (val === null) {
      els.calcRes.textContent = evalFinal ? 'Lỗi cú pháp' : '...';
    } else {
      const formatted = Number.isInteger(val)
        ? val.toLocaleString('vi-VN')
        : Number(val.toFixed(6)).toLocaleString('vi-VN', { maximumFractionDigits: 6 });
      els.calcRes.textContent = `= ${formatted}`;
      if (evalFinal) state.calcInput = String(Number(val.toFixed(8)));
    }
  }

  function handleTabNavClick(tab) {
    const viewByTab = {
      subjects: 'subjects',
      home: 'home',
      exam: 'examSetup',
      handbook: 'handbook',
      bank: 'bank',
    };
    if (viewByTab[tab]) fn.switchView(viewByTab[tab]);
  }

  function bindEvents() {
    if (els.bottomNav) {
      els.bottomNav.addEventListener('click', (e) => {
        const btn = e.target.closest('.nav-item');
        if (btn) handleTabNavClick(btn.dataset.tab);
      });
    }

    els.btnBack.addEventListener('click', () => {
      if (state.currentView === 'home') {
        fn.switchView('subjects');
        return;
      }
      if (state.currentView === 'quiz' && state.session && !state.session.submitted && state.session.mode !== 'review') {
        if (state.session.mode === 'exam') {
          if (!confirm('Thoát khỏi bài thi thử? Tiến độ hiện tại sẽ được lưu để tiếp tục sau.')) return;
        }
        fn.persistActiveSession(state.session);
      }
      fn.stopExamTimer();
      fn.switchView('home');
    });

    els.btnTheme.addEventListener('click', () => {
      state.store.settings.theme = state.store.settings.theme === 'dark' ? 'light' : 'dark';
      App.saveStore();
      fn.applySettings();
      utils.haptic(10);
    });

    els.btnSettings.addEventListener('click', () => {
      if (els.pwaStatusLine && App.storage && typeof App.storage.getStatusText === 'function') {
        const storageTxt = App.storage.getStatusText();
        const baseTxt = els.pwaStatusLine.dataset.pwaMsg || '⚡ Hỗ trợ lưu đệm Offline PWA';
        els.pwaStatusLine.textContent = `${baseTxt} • ${storageTxt}`;
      }
      fn.openSheet(els.sheetSettings);
    });
    els.btnCloseSettings.addEventListener('click', fn.closeAllSheets);
    els.sheetBackdrop.addEventListener('click', fn.closeAllSheets);

    els.fontSizeSeg.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-font]');
      if (!btn) return;
      state.store.settings.font = btn.dataset.font;
      App.saveStore();
      fn.applySettings();
    });

    els.setInstantFeedback.addEventListener('change', (e) => {
      state.store.settings.instantFeedback = e.target.checked;
      App.saveStore();
      if (state.currentView === 'quiz') fn.renderCurrentQuestion();
    });
    els.setAutoScrollExp.addEventListener('change', (e) => {
      state.store.settings.autoScrollExp = e.target.checked;
      App.saveStore();
    });
    if (els.setAutoAdvance) {
      els.setAutoAdvance.addEventListener('change', (e) => {
        state.store.settings.autoAdvance = e.target.checked;
        App.saveStore();
      });
    }
    els.setHaptic.addEventListener('change', (e) => {
      state.store.settings.haptic = e.target.checked;
      App.saveStore();
    });

    if (els.btnExportBackup) {
      els.btnExportBackup.addEventListener('click', () => {
        const payload = {
          app: 'on-thi-trac-nghiem',
          exportedAt: new Date().toISOString(),
          activeSubject: state.currentSubject.id,
          stores: {},
        };
        SUBJECTS.forEach((s) => {
          payload.stores[s.storageKey] = s.id === state.currentSubject.id ? state.store : App.loadStore(s.storageKey);
        });
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `backup-on-thi-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        utils.showToast('📤 Đã tải xuống file sao lưu tiến độ!');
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
                App.storage.set(k, JSON.stringify(App.normalizeStore(val)));
              }
            });
            fn.stopExamTimer();
            clearTimeout(state.autoAdvanceTimer);
            state.session = null;
            state.lastResultData = null;
            if (parsed.activeSubject && SUBJECTS.some((s) => s.id === parsed.activeSubject)) {
              state.currentSubject = SUBJECTS.find((s) => s.id === parsed.activeSubject);
              App.storage.set(App.ACTIVE_SUBJECT_KEY, state.currentSubject.id);
              if (typeof App.touchRecentSubject === 'function') {
                App.touchRecentSubject(state.currentSubject.id);
              }
              App.indexSubjectData();
            }
            state.store = App.loadStore();
            fn.applySettings();
            fn.closeAllSheets();
            utils.showToast('📥 Đã khôi phục tiến độ thành công!');
            fn.switchView(state.currentView === 'subjects' ? 'subjects' : 'home');
          } catch (err) {
            utils.showToast('❌ File sao lưu không hợp lệ!');
          }
          els.importFileInput.value = '';
        };
        reader.readAsText(file);
      });
    }

    if (els.btnQuizCalc) {
      els.btnQuizCalc.addEventListener('click', () => {
        updateCalcDisplay(false);
        fn.openSheet(els.sheetCalc);
      });
    }
    if (els.btnCloseCalc) els.btnCloseCalc.addEventListener('click', fn.closeAllSheets);
    if (els.calcGrid) {
      els.calcGrid.addEventListener('click', (e) => {
        const btn = e.target.closest('.calc-btn');
        if (!btn) return;
        const val = btn.dataset.val;
        utils.haptic(8);
        if (val === 'C') {
          state.calcInput = '';
          updateCalcDisplay(false);
        } else if (val === 'DEL') {
          state.calcInput = state.calcInput.slice(0, -1);
          updateCalcDisplay(false);
        } else if (val === '=') {
          updateCalcDisplay(true);
        } else {
          state.calcInput += val;
          updateCalcDisplay(false);
        }
      });
    }

    els.btnResetProgress.addEventListener('click', () => {
      if (!confirm(`Xóa toàn bộ tiến độ, lịch sử thi và câu đã đánh dấu của ${state.currentSubject.label}?`)) return;
      fn.stopExamTimer();
      clearTimeout(state.autoAdvanceTimer);
      state.session = null;
      state.lastResultData = null;
      const keepSettings = { ...state.store.settings };
      state.store = App.structuredCloneSafe(App.defaultStore);
      state.store.settings = keepSettings;
      App.saveStore();
      fn.closeAllSheets();
      utils.showToast(`Đã xóa tiến độ môn ${state.currentSubject.label}.`);
      fn.switchView(state.currentView === 'subjects' ? 'subjects' : 'home');
    });

    if (els.subjectList) {
      els.subjectList.addEventListener('click', (e) => {
        const card = e.target.closest('.subject-card');
        if (card) App.selectSubject(card.dataset.subject);
      });
    }

    if (els.btnResumeSession) els.btnResumeSession.addEventListener('click', fn.resumeSavedSession);
    if (els.btnSmartPractice && fn.startSmartPractice) {
      els.btnSmartPractice.addEventListener('click', fn.startSmartPractice);
    }
    if (els.qaWrong) {
      els.qaWrong.addEventListener('click', () => {
        const qs = state.store.wrongIds.map((id) => state.QUESTION_MAP[id]).filter(Boolean);
        if (!qs.length) {
          utils.showToast('Tuyệt vời! Bạn chưa có câu làm sai nào.');
          return;
        }
        const ordered = fn.orderQuestionsByAi ? fn.orderQuestionsByAi(qs, []) : { questions: qs, tagsById: null };
        fn.startSession({
          mode: 'practice',
          title: `Ôn câu sai đến khi đúng 100% (${ordered.questions.length} câu)`,
          questions: ordered.questions,
          shuffleOptions: true,
          loopUntilMastered: true,
          smartTagsMap: ordered.tagsById,
        });
      });
    }
    if (els.qaBookmark) {
      els.qaBookmark.addEventListener('click', () => {
        const qs = state.store.bookmarks.map((id) => state.QUESTION_MAP[id]).filter(Boolean);
        if (!qs.length) {
          utils.showToast('Bạn chưa đánh dấu câu hỏi nào. Nhấn nút ⭐ khi làm bài nhé!');
          return;
        }
        const ordered = fn.orderQuestionsByAi ? fn.orderQuestionsByAi(qs, []) : { questions: utils.shuffleArray(qs), tagsById: null };
        fn.startSession({
          mode: 'practice',
          title: `Ôn Đã lưu đến khi đúng 100% (${ordered.questions.length} câu)`,
          questions: ordered.questions,
          shuffleOptions: true,
          loopUntilMastered: true,
          smartTagsMap: ordered.tagsById,
        });
      });
    }

    if (els.togglePracticeShuffle) {
      els.togglePracticeShuffle.addEventListener('click', () => {
        state.store.settings.practiceShuffle = !state.store.settings.practiceShuffle;
        App.saveStore();
        fn.applySettings();
        utils.showToast(
          state.store.settings.practiceShuffle ? '🔀 Đã bật trộn câu & đáp án khi ôn' : 'Đã tắt trộn khi ôn chương',
          1500
        );
      });
    }
    if (els.togglePracticeUnseen) {
      els.togglePracticeUnseen.addEventListener('click', () => {
        state.store.settings.practiceUnseen = !state.store.settings.practiceUnseen;
        App.saveStore();
        fn.applySettings();
        utils.showToast(
          state.store.settings.practiceUnseen ? '🆕 Chỉ hiện câu chưa làm hoặc làm sai' : 'Hiện toàn bộ câu trong chương',
          1500
        );
      });
    }
    if (els.toggleRecall15s) {
      els.toggleRecall15s.addEventListener('click', () => {
        state.store.settings.recall15s = !state.store.settings.recall15s;
        App.saveStore();
        fn.applySettings();
        utils.showToast(
          state.store.settings.recall15s
            ? '⚡ Đã bật quy tắc 15 giây phản xạ khi luyện tập'
            : 'Đã tắt bộ đếm 15 giây',
          1600
        );
      });
    }
    if (els.toggleKeywordHighlight) {
      els.toggleKeywordHighlight.addEventListener('click', () => {
        state.store.settings.keywordHighlight = !state.store.settings.keywordHighlight;
        App.saveStore();
        fn.applySettings();
        utils.showToast(
          state.store.settings.keywordHighlight
            ? '🔍 Đã bật đánh dấu từ khóa tuyệt đối, chủ thể & mốc số'
            : 'Đã tắt đánh dấu từ khóa',
          1600
        );
      });
    }

    els.btnPracticeAll.addEventListener('click', () => {
      if (fn.getSavedDeckSession && fn.getSavedDeckSession('all:practice')) {
        fn.openDeckActionPopup('all', 'all');
        return;
      }
      const prep = fn.preparePracticeQuestions(state.ALL_QUESTIONS);
      if (prep) {
        fn.startSession({
          mode: 'practice',
          title: `Ôn tập toàn bộ (${prep.questions.length} câu)`,
          deckKey: 'all:practice',
          questions: prep.questions,
          shuffleOptions: prep.shuffleOptions,
          smartTagsMap: prep.smartTagsMap,
        });
      }
    });

    els.chapterList.addEventListener('click', (e) => {
      const card = e.target.closest('.chapter-card');
      if (!card) return;
      fn.openDeckActionPopup('chapter', Number(card.dataset.chapter));
    });

    if (els.standardExamList) {
      els.standardExamList.addEventListener('click', (e) => {
        const card = e.target.closest('.std-exam-card');
        if (!card) return;
        fn.openDeckActionPopup('standard', card.dataset.stdExam);
      });
    }

    if (els.btnRandomStandardExam) {
      els.btnRandomStandardExam.addEventListener('click', () => {
        fn.startRandomStandardExam();
      });
    }

    if (els.btnCloseDeckAction) {
      els.btnCloseDeckAction.addEventListener('click', fn.closeAllSheets);
    }
    if (els.btnActionStudy) {
      els.btnActionStudy.addEventListener('click', () => {
        const tgt = state.deckActionTarget;
        if (!tgt) return;
        fn.closeAllSheets();
        if (tgt.kind === 'chapter') {
          fn.openPreStudy('chapter', Number(tgt.id));
        } else {
          fn.openPreStudy('all', 'all');
        }
      });
    }
    if (els.deckActionList) {
      els.deckActionList.addEventListener('click', (e) => {
        const resumeBtn = e.target.closest('[data-resume-deck-key]');
        if (resumeBtn) {
          fn.resumeFromDeckAction(resumeBtn.dataset.resumeDeckKey);
          return;
        }
        const restartBtn = e.target.closest('[data-restart-deck-key]');
        if (restartBtn) {
          fn.restartFromDeckAction(restartBtn.dataset.restartDeckKey, restartBtn.dataset.restartMode);
          return;
        }
        const btn = e.target.closest('[data-direct-mode]');
        if (btn) fn.startFromDeckAction(btn.dataset.directMode);
      });
    }

    if (els.btnClosePreStudy) els.btnClosePreStudy.addEventListener('click', fn.closeAllSheets);
    if (els.btnStartFromPreStudy) {
      els.btnStartFromPreStudy.addEventListener('click', () => fn.startFromPreStudy(false));
    }
    if (els.btnStartShuffledFromPreStudy) {
      els.btnStartShuffledFromPreStudy.addEventListener('click', () => fn.startFromPreStudy(true));
    }

    // Exam setup controls
    const bindChipGroup = (groupEl, onPick) => {
      if (!groupEl) return;
      groupEl.addEventListener('click', (e) => {
        const chip = e.target.closest('.chip');
        if (!chip) return;
        onPick(chip.dataset.value);
        groupEl.querySelectorAll('.chip').forEach((c) => c.classList.toggle('active', c === chip));
      });
    };
    bindChipGroup(els.examCountGroup, (v) => (state.examConfig.count = Number(v)));
    bindChipGroup(els.examTimeGroup, (v) => (state.examConfig.minutes = Number(v)));
    bindChipGroup(els.examModeGroup, (v) => (state.examConfig.mode = v));
    bindChipGroup(els.examTagGroup, (v) => (state.examConfig.tag = v));
    bindChipGroup(els.examLevelGroup, (v) => (state.examConfig.level = v));

    els.examChapterChecks.addEventListener('change', () => {
      state.examConfig.chapters = Array.from(
        els.examChapterChecks.querySelectorAll('input:checked')
      ).map((inp) => Number(inp.value));
    });
    els.chkShuffleOptions.addEventListener('change', (e) => {
      state.examConfig.shuffleOptions = e.target.checked;
    });

    els.btnStartExam.addEventListener('click', () => {
      const cfg = state.examConfig;
      if (!cfg.chapters.length) {
        utils.showToast('Vui lòng chọn ít nhất 1 chương!');
        return;
      }
      let pool = state.ALL_QUESTIONS.filter((q) => cfg.chapters.includes(q.chapter));
      pool = App.filterQuestionsByTag(pool, cfg.tag);
      pool = App.filterQuestionsByLevel(pool, cfg.level);
      if (!pool.length) {
        utils.showToast('Không có câu hỏi nào phù hợp với bộ lọc đã chọn!');
        return;
      }

      let picked;
      if (cfg.mode === 'smart') {
        const ordered = fn.orderQuestionsByAi ? fn.orderQuestionsByAi(pool, []) : { questions: utils.shuffleArray(pool) };
        picked = ordered.questions.slice(0, Math.min(cfg.count, ordered.questions.length));
      } else {
        picked = utils.shuffleArray(pool).slice(0, Math.min(cfg.count, pool.length));
      }

      fn.startSession({
        mode: 'exam',
        title: `Thi thử ${picked.length} câu`,
        questions: picked,
        durationSec: cfg.minutes * 60,
        shuffleOptions: cfg.shuffleOptions,
      });
    });

    els.optionsList.addEventListener('click', (e) => {
      const elimBtn = e.target.closest('.opt-elim-btn');
      if (elimBtn) {
        fn.toggleOptionElimination(elimBtn.dataset.orig);
        return;
      }
      const btn = e.target.closest('.option-btn');
      if (btn && !btn.disabled) fn.selectOption(btn.dataset.orig);
    });
    els.optionsList.addEventListener('contextmenu', (e) => {
      const btn = e.target.closest('.option-btn');
      if (btn && !btn.disabled) {
        e.preventDefault();
        fn.toggleOptionElimination(btn.dataset.orig);
      }
    });
    if (els.examA4Sheet) {
      els.examA4Sheet.addEventListener('click', (e) => {
        const bmBtn = e.target.closest('.a4-q-bm');
        if (bmBtn) {
          const qid = bmBtn.dataset.qid;
          if (!qid) return;
          const idx = state.store.bookmarks.indexOf(qid);
          if (idx >= 0) {
            state.store.bookmarks.splice(idx, 1);
            bmBtn.classList.remove('active');
            bmBtn.textContent = '☆';
          } else {
            state.store.bookmarks.push(qid);
            bmBtn.classList.add('active');
            bmBtn.textContent = '★';
          }
          App.saveStore();
          utils.haptic(10);
          fn.renderPcLiveMap();
          return;
        }
        const elimBtn = e.target.closest('.opt-elim-btn');
        if (elimBtn) {
          fn.toggleOptionElimination(elimBtn.dataset.orig, Number(elimBtn.dataset.qidx));
          return;
        }
        const optBtn = e.target.closest('.a4-opt-btn');
        if (optBtn && !optBtn.disabled) {
          fn.selectOption(optBtn.dataset.orig, Number(optBtn.dataset.qidx));
        }
      });
      els.examA4Sheet.addEventListener('contextmenu', (e) => {
        const optBtn = e.target.closest('.a4-opt-btn');
        if (optBtn && !optBtn.disabled) {
          e.preventDefault();
          fn.toggleOptionElimination(optBtn.dataset.orig, Number(optBtn.dataset.qidx));
        }
      });
    }
    if (els.btnToggleRecallQuiz) {
      els.btnToggleRecallQuiz.addEventListener('click', () => {
        state.store.settings.recall15s = !state.store.settings.recall15s;
        App.saveStore();
        fn.applySettings();
        fn.renderCurrentQuestion();
        utils.showToast(state.store.settings.recall15s ? '⚡ Bật phản xạ 15s' : 'Tắt đếm 15s', 1300);
      });
    }
    if (els.btnToggleKwQuiz) {
      els.btnToggleKwQuiz.addEventListener('click', () => {
        state.store.settings.keywordHighlight = !state.store.settings.keywordHighlight;
        App.saveStore();
        fn.applySettings();
        fn.renderCurrentQuestion();
        utils.showToast(state.store.settings.keywordHighlight ? '🖍️ Đã soi từ khóa bẫy & chủ thể' : 'Đã tắt soi từ khóa', 1300);
      });
    }
    if (els.btnGuessSave) {
      els.btnGuessSave.addEventListener('click', () => {
        if (!state.session) return;
        const item = state.session.items[state.session.index];
        const qid = item && item.id;
        if (!qid) return;
        const idx = state.store.bookmarks.indexOf(qid);
        if (idx >= 0) {
          state.store.bookmarks.splice(idx, 1);
          utils.showToast('Đã bỏ khỏi danh sách Đã lưu', 1300);
        } else {
          state.store.bookmarks.push(qid);
          utils.showToast('🎲 Đã lưu câu đoán trúng vào mục Ôn đã lưu!', 1600);
        }
        App.saveStore();
        utils.haptic(12);
        fn.renderCurrentQuestion();
      });
    }
    const saveQuickNoteHandler = () => {
      if (!state.session || !els.quickNoteInput) return;
      const item = state.session.items[state.session.index];
      const qid = item && item.id;
      if (!qid) return;
      const clean = els.quickNoteInput.value.trim().slice(0, 140);
      if (!state.store.notes || typeof state.store.notes !== 'object') state.store.notes = {};
      if (clean) {
        state.store.notes[qid] = clean;
        if (!state.store.bookmarks.includes(qid)) {
          state.store.bookmarks.push(qid);
        }
        utils.showToast('💾 Đã lưu câu hỏi + ghi chú 1 dòng!', 1500);
      } else {
        delete state.store.notes[qid];
        utils.showToast('Đã xóa ghi chú câu này', 1300);
      }
      App.saveStore();
      utils.haptic(10);
      fn.renderCurrentQuestion();
    };
    if (els.btnSaveQuickNote) {
      els.btnSaveQuickNote.addEventListener('click', saveQuickNoteHandler);
    }
    if (els.quickNoteInput) {
      els.quickNoteInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          saveQuickNoteHandler();
        }
      });
    }
    const toggleExpDetail = (forceVal) => {
      state.showExpDetail = typeof forceVal === 'boolean' ? forceVal : !state.showExpDetail;
      fn.renderCurrentQuestion();
      if (
        state.showExpDetail &&
        window.innerWidth < 960 &&
        state.store.settings.autoScrollExp &&
        els.explanationBox
      ) {
        els.explanationBox.scrollIntoView({ behavior: 'instant', block: 'nearest' });
      }
    };
    if (els.btnToggleExpBox) {
      els.btnToggleExpBox.addEventListener('click', () => toggleExpDetail());
    }
    if (els.btnPcShowExp) {
      els.btnPcShowExp.addEventListener('click', () => toggleExpDetail(true));
    }
    if (els.btnCloseExpBox) {
      els.btnCloseExpBox.addEventListener('click', () => toggleExpDetail(false));
    }
    if (els.btnToggleExpMore) {
      els.btnToggleExpMore.addEventListener('click', () => {
        state.expExpanded = !state.expExpanded;
        fn.renderCurrentQuestion();
      });
    }

    els.btnPrevQ.addEventListener('click', () => fn.goQuestion(state.session.index - 1));
    els.btnNextQ.addEventListener('click', fn.handleNextClick);
    els.btnOpenMap.addEventListener('click', fn.openQuestionMap);

    els.btnBookmarkQ.addEventListener('click', () => {
      if (!state.session) return;
      const qid = state.session.items[state.session.index].id;
      const idx = state.store.bookmarks.indexOf(qid);
      if (idx >= 0) {
        state.store.bookmarks.splice(idx, 1);
        utils.showToast('Đã bỏ đánh dấu câu hỏi', 1400);
      } else {
        state.store.bookmarks.push(qid);
        utils.showToast('⭐ Đã lưu câu hỏi vào danh sách đánh dấu', 1500);
      }
      App.saveStore();
      utils.haptic(12);
      fn.renderCurrentQuestion();
    });

    const handleMapFilterClick = (e, closeMobileSheet = false) => {
      const fBtn = e.target.closest('.map-f-pill');
      if (fBtn) {
        state.mapFilter = fBtn.dataset.mfilter || 'all';
        fn.renderPcLiveMap();
        if (closeMobileSheet && !els.sheetMap.classList.contains('hidden')) {
          fn.openQuestionMap();
        }
        return;
      }
      const jBtn = e.target.closest('[data-maction="next-empty"]');
      if (jBtn) {
        if (closeMobileSheet) fn.closeAllSheets();
        if (!fn.jumpToNextUnansweredExam()) {
          utils.showToast('Tuyệt vời! Không còn câu trống nào.', 1400);
        }
      }
    };
    if (els.pcMapFilterBar) {
      els.pcMapFilterBar.addEventListener('click', (e) => handleMapFilterClick(e, false));
    }
    if (els.mobileMapFilterBar) {
      els.mobileMapFilterBar.addEventListener('click', (e) => handleMapFilterClick(e, true));
    }

    els.mapGrid.addEventListener('click', (e) => {
      const cell = e.target.closest('.map-cell');
      if (!cell) return;
      fn.closeAllSheets();
      fn.goQuestion(Number(cell.dataset.idx));
    });

    els.btnSubmitExamMap.addEventListener('click', () => {
      fn.closeAllSheets();
      if (fn.confirmSubmitIfNeeded()) fn.submitSession();
    });

    els.btnReviewAll.addEventListener('click', () => {
      if (!state.lastResultData) return;
      const snap = state.lastResultData.sessionSnapshot;
      state.session = {
        ...snap,
        mode: snap.mode === 'exam' ? 'exam' : 'review',
        submitted: true,
        index: 0,
      };
      fn.enterQuizView();
    });

    els.btnReviewWrong.addEventListener('click', () => {
      if (!state.lastResultData) return;
      const snap = state.lastResultData.sessionSnapshot;
      const wrongItems = snap.items.filter((it) => {
        const q = it && state.QUESTION_MAP[it.id];
        return q && snap.answers[q.id] !== q.answer;
      });
      if (!wrongItems.length) return;
      state.session = {
        ...snap,
        title: 'Xem lại câu sai / bỏ trống',
        items: wrongItems,
        mode: 'review',
        submitted: true,
        index: 0,
      };
      fn.enterQuizView();
    });

    els.btnBackHomeResult.addEventListener('click', () => fn.switchView('home'));

    let searchDebounce = null;
    els.bankSearchInput.addEventListener('input', (e) => {
      state.bankQuery = e.target.value;
      els.btnClearSearch.classList.toggle('hidden', !state.bankQuery);
      state.bankLimit = 40;
      clearTimeout(searchDebounce);
      searchDebounce = setTimeout(fn.renderBank, 140);
    });

    els.btnClearSearch.addEventListener('click', () => {
      state.bankQuery = '';
      els.bankSearchInput.value = '';
      els.btnClearSearch.classList.add('hidden');
      state.bankLimit = 40;
      fn.renderBank();
    });

    els.bankFilterBar.addEventListener('click', (e) => {
      const pill = e.target.closest('.filter-pill');
      if (!pill) return;
      state.bankFilter = pill.dataset.filter;
      state.bankLimit = 40;
      els.bankFilterBar.querySelectorAll('.filter-pill').forEach((p) => p.classList.toggle('active', p === pill));
      fn.renderBank();
    });

    els.btnToggleShowAllAns.addEventListener('click', () => {
      state.bankShowAllAns = !state.bankShowAllAns;
      fn.renderBank();
    });

    els.bankList.addEventListener('click', (e) => {
      if (e.target.closest('#btnLoadMoreBank')) {
        state.bankLimit += 50;
        fn.renderBank();
        return;
      }
      const toggleBtn = e.target.closest('.bank-toggle-btn');
      if (toggleBtn) {
        const box = document.getElementById(`bexp_${toggleBtn.dataset.toggleQid}`);
        if (!box) return;
        const hidden = box.classList.toggle('hidden');
        toggleBtn.textContent = hidden ? '▼ Xem đáp án & giải thích' : '▲ Ẩn giải thích';
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;

      if (e.key.toLowerCase() === 'm' && App.musicState.loaded) {
        fn.toggleMusicMute();
        return;
      }

      if (state.currentView === 'handbook' && state.handbookMode === 'flashcard' && state.fcCards.length) {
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

      if (state.currentView !== 'quiz' || !state.session) return;

      if (e.key === 'ArrowRight') {
        if (state.session.mode === 'exam') fn.goQuestion(state.session.index + 1);
        else fn.handleNextClick();
      } else if (e.key === 'ArrowLeft') {
        fn.goQuestion(state.session.index - 1);
      } else if (['1', '2', '3', '4', 'a', 'b', 'c', 'd', 'A', 'B', 'C', 'D'].includes(e.key)) {
        const mapIdx = { '1': 0, '2': 1, '3': 2, '4': 3, a: 0, b: 1, c: 2, d: 3 };
        const idx = mapIdx[e.key.toLowerCase()];
        const origLetter = state.session.items[state.session.index].optOrder[idx];
        if (origLetter) fn.selectOption(origLetter);
      } else if (e.key.toLowerCase() === 's') {
        els.btnBookmarkQ.click();
      } else if (e.key.toLowerCase() === 'c') {
        if (!els.sheetCalc.classList.contains('hidden')) {
          fn.closeAllSheets();
        } else {
          updateCalcDisplay(false);
          fn.openSheet(els.sheetCalc);
        }
      } else if (e.key === 'Escape') {
        fn.closeAllSheets();
        if (App.musicState.open) fn.setMusicPanelOpen(false);
      }
    });

    if (els.pcNav) {
      els.pcNav.addEventListener('click', (e) => {
        const btn = e.target.closest('.pc-nav-item');
        if (btn) handleTabNavClick(btn.dataset.tab);
      });
    }
    if (els.btnPcAllSubjects) {
      els.btnPcAllSubjects.addEventListener('click', () => fn.switchView('subjects'));
    }
    if (els.pcQuickSubjects) {
      els.pcQuickSubjects.addEventListener('click', (e) => {
        const btn = e.target.closest('.pc-qsub-btn');
        if (btn) App.selectSubject(btn.dataset.sub);
      });
    }
    if (els.pcMapGrid) {
      els.pcMapGrid.addEventListener('click', (e) => {
        const cell = e.target.closest('.map-cell');
        if (cell) fn.goQuestion(Number(cell.dataset.idx));
      });
    }
    if (els.btnPcSubmitExam) {
      els.btnPcSubmitExam.addEventListener('click', () => {
        if (fn.confirmSubmitIfNeeded()) fn.submitSession();
      });
    }
    if (els.btnPcOpenCalc) {
      els.btnPcOpenCalc.addEventListener('click', () => {
        updateCalcDisplay(false);
        fn.openSheet(els.sheetCalc);
      });
    }

    if (els.handbookModeSeg) {
      els.handbookModeSeg.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-mode]');
        if (!btn) return;
        state.handbookMode = btn.dataset.mode;
        fn.renderHandbookView();
      });
    }
    if (els.handbookSearchInput) {
      let hbDebounce = null;
      els.handbookSearchInput.addEventListener('input', (e) => {
        state.handbookQuery = e.target.value;
        els.btnClearHandbookSearch.classList.toggle('hidden', !state.handbookQuery);
        clearTimeout(hbDebounce);
        hbDebounce = setTimeout(fn.renderHandbookSections, 120);
      });
      els.btnClearHandbookSearch.addEventListener('click', () => {
        state.handbookQuery = '';
        els.handbookSearchInput.value = '';
        els.btnClearHandbookSearch.classList.add('hidden');
        fn.renderHandbookSections();
      });
    }
    if (els.handbookFilterBar) {
      els.handbookFilterBar.addEventListener('click', (e) => {
        const pill = e.target.closest('.filter-pill');
        if (!pill) return;
        state.handbookSectionFilter = pill.dataset.hfilter;
        fn.renderHandbookSections();
      });
    }
    if (els.fcSourceSelect) {
      els.fcSourceSelect.addEventListener('change', (e) => {
        state.fcSource = e.target.value;
        fn.loadFlashcardDeck(false);
      });
      els.btnFcShuffle.addEventListener('click', () => {
        fn.loadFlashcardDeck(true);
        utils.showToast('🔀 Đã trộn ngẫu nhiên bộ thẻ!', 1400);
      });
      els.fcCard.addEventListener('click', () => {
        els.fcCard.classList.toggle('flipped');
        utils.haptic(8);
      });
      els.btnFcPrev.addEventListener('click', () => {
        if (!state.fcCards.length) return;
        state.fcIndex = (state.fcIndex - 1 + state.fcCards.length) % state.fcCards.length;
        fn.renderFlashcard();
      });
      els.btnFcNext.addEventListener('click', () => {
        if (!state.fcCards.length) return;
        state.fcIndex = (state.fcIndex + 1) % state.fcCards.length;
        fn.renderFlashcard();
      });
      els.btnFcKnown.addEventListener('click', () => {
        if (!state.fcCards.length) return;
        const id = state.fcCards[state.fcIndex].id;
        if (!state.store.fcKnown) state.store.fcKnown = [];
        if (!state.store.fcKnown.includes(id)) state.store.fcKnown.push(id);
        App.saveStore();
        utils.haptic(14);
        state.fcIndex = (state.fcIndex + 1) % state.fcCards.length;
        fn.renderFlashcard();
      });
      els.btnFcUnknown.addEventListener('click', () => {
        if (!state.fcCards.length) return;
        const card = state.fcCards[state.fcIndex];
        state.store.fcKnown = (state.store.fcKnown || []).filter((x) => x !== card.id);
        if (card.qid && state.QUESTION_MAP[card.qid] && fn.updateSmartMemoryStats) {
          fn.updateSmartMemoryStats(state.QUESTION_MAP[card.qid], false, 0);
        }
        App.saveStore();
        utils.haptic(10);
        state.fcIndex = (state.fcIndex + 1) % state.fcCards.length;
        fn.renderFlashcard();
      });
    }

    fn.bindMusicPlayer();
    fn.bindSwipeGestures();
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator) || !/^https?:$/i.test(location.protocol)) {
      if (els.pwaStatusLine) {
        els.pwaStatusLine.dataset.pwaMsg = 'ℹ️ Offline PWA khả dụng qua HTTP/HTTPS';
        els.pwaStatusLine.textContent = els.pwaStatusLine.dataset.pwaMsg;
      }
      return;
    }
    navigator.serviceWorker
      .register('./sw.js')
      .then((reg) => {
        if (els.pwaStatusLine) {
          els.pwaStatusLine.dataset.pwaMsg = '✅ Sẵn sàng dùng Offline (PWA)';
          els.pwaStatusLine.textContent = els.pwaStatusLine.dataset.pwaMsg;
        }
        reg.update().catch(() => {});
      })
      .catch(() => {});
  }

  async function checkLatestVersion() {
    if (!/^https?:$/i.test(location.protocol) || navigator.onLine === false) return;
    if (state.currentView === 'quiz' && state.session && !state.session.submitted) return;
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
    } catch (e) {}
  }

  function flushQuizProgress() {
    if (state.session && !state.session.submitted && state.session.mode !== 'review') {
      fn.persistActiveSession(state.session);
    }
  }

  async function hydrateStorageOnBoot() {
    if (!App.storage || typeof App.storage.hydrateFromIDB !== 'function') return;
    try {
      const res = await App.storage.hydrateFromIDB();
      if (!res || !res.restoredCount) return;
      if (state.currentView === 'quiz') return;

      const activeId = App.storage.get(App.ACTIVE_SUBJECT_KEY);
      if (activeId) {
        const matched = SUBJECTS.find((s) => s.id === activeId);
        if (matched && matched.id !== state.currentSubject.id) {
          state.currentSubject = matched;
          App.indexSubjectData();
          state.examConfig.chapters = state.DATA.chapters.map((c) => c.chapter);
          state.examConfig.count = Math.min(
            state.currentSubject.defaultExamCount || (state.currentSubject.id === 'ttqt' ? 50 : 40),
            state.ALL_QUESTIONS.length
          );
          state.examConfig.minutes =
            state.currentSubject.defaultExamMinutes || (state.currentSubject.id === 'ttqt' ? 75 : 30);
        }
      }
      state.store = App.loadStore();
      fn.applySettings();
      if (state.currentView === 'subjects') fn.renderSubjects();
      else if (state.currentView === 'home') fn.renderHome();
      else if (state.currentView === 'examSetup') fn.renderExamSetup();
      else if (state.currentView === 'bank') fn.renderBank();
      else if (state.currentView === 'handbook') fn.renderHandbookView();
    } catch (e) {}
  }

  fn.applySettings();
  bindEvents();
  fn.switchView('subjects');
  hydrateStorageOnBoot();
  registerServiceWorker();
  checkLatestVersion();
  window.addEventListener('pagehide', flushQuizProgress);
  window.addEventListener('beforeunload', flushQuizProgress);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      flushQuizProgress();
    } else if (document.visibilityState === 'visible') {
      checkLatestVersion();
    }
  });
})(window.QuizApp);

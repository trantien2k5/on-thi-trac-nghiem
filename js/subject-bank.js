/* ==========================================================================
   Subject Indexing, Filtering, Standard Exam Sets & Random Exam Cycle
   ========================================================================== */
(function (App) {
  'use strict';

  const { SUBJECTS, ACTIVE_SUBJECT_KEY, RECENT_SUBJECTS_KEY, els, state, storage, loadStore, saveStore } = App;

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

  function orderQuestionsByThreeTiers(questions, shuffleWithinTiers = false) {
    const list = Array.isArray(questions) ? questions.slice() : [];
    if (!list.length) return [];
    const shuffleFn = App.utils && App.utils.shuffleArray ? App.utils.shuffleArray : (a) => a.slice();

    const tiers = { easy: [], medium: [], hard: [] };
    list.forEach((q) => {
      if (q && q.level === 'easy') tiers.easy.push(q);
      else if (q && q.level === 'hard') tiers.hard.push(q);
      else if (q) tiers.medium.push(q);
    });

    if (shuffleWithinTiers) {
      return [...shuffleFn(tiers.easy), ...shuffleFn(tiers.medium), ...shuffleFn(tiers.hard)];
    }
    const sortStable = (arr, longestLast = true) =>
      arr.slice().sort((a, b) => {
        const lenDiff = ((a.question || '').length - (b.question || '').length) * (longestLast ? 1 : -1);
        if (Math.abs(lenDiff) >= 12) return lenDiff;
        return (a.chapter - b.chapter) || ((a.num || 0) - (b.num || 0));
      });
    return [...sortStable(tiers.easy, true), ...sortStable(tiers.medium, true), ...sortStable(tiers.hard, true)];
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

  function recomputeBreakdown(questions, chList) {
    const map = new Map();
    questions.forEach((q) => map.set(q.chapter, (map.get(q.chapter) || 0) + 1));
    return chList
      .filter((ch) => map.has(ch.chapter))
      .map((ch) => ({
        chapter: ch.chapter,
        shortTitle: ch.shortTitle || ch.title || `Ch.${ch.chapter}`,
        count: map.get(ch.chapter),
      }));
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

  function buildStandardExamSets(questions = state.ALL_QUESTIONS, chapters = state.DATA.chapters, examSize = 50, targetSetCount = 0) {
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
      queues.forEach((qObj, idx) => {
        const take = quotas[idx];
        if (take > 0) picked.push(...qObj.items.splice(0, take));
      });
      const ordered = orderQuestionsByThreeTiers(picked, false);
      sets.push({
        id: `std_exam_${e + 1}`,
        index: e + 1,
        title: `Đề chuẩn ${String(e + 1).padStart(2, '0')}`,
        count: ordered.length,
        isPartial: false,
        isSynthesis: false,
        breakdown: recomputeBreakdown(ordered, chList),
        questions: ordered,
        questionIds: ordered.map((x) => x.id),
      });
    }

    const leftover = [];
    queues.forEach((qObj) => {
      if (qObj.items.length) leftover.push(...qObj.items);
    });

    if (leftover.length) {
      const idx = sets.length + 1;
      const shouldTopUpToFull = targetSetCount >= idx && list.length >= examSize && leftover.length < examSize;
      if (shouldTopUpToFull) {
        const usedInLeft = new Set(leftover.map((q) => q.id));
        const fillQueues = chList.map((ch) => ({
          chapter: ch.chapter,
          shortTitle: ch.shortTitle || ch.title || `Ch.${ch.chapter}`,
          items: orderChapterPoolBalanced((ch.questions || []).filter((q) => !usedInLeft.has(q.id))),
        }));
        const need = examSize - leftover.length;
        const topQuotas = allocateProportionalQuotas(fillQueues, need);
        const combined = leftover.slice();
        fillQueues.forEach((fq, qIdx) => {
          const take = topQuotas[qIdx];
          if (take > 0) combined.push(...fq.items.splice(0, take));
        });
        const ordered = orderQuestionsByThreeTiers(combined, false);
        sets.push({
          id: `std_exam_${idx}`,
          index: idx,
          title: `Đề chuẩn ${String(idx).padStart(2, '0')}`,
          count: ordered.length,
          isPartial: false,
          isSynthesis: true,
          breakdown: recomputeBreakdown(ordered, chList),
          questions: ordered,
          questionIds: ordered.map((x) => x.id),
        });
      } else {
        const ordered = orderQuestionsByThreeTiers(leftover, false);
        sets.push({
          id: `std_exam_${idx}`,
          index: idx,
          title: fullCount === 0 ? 'Đề chuẩn 01' : `Đề tổng hợp ${String(idx).padStart(2, '0')}`,
          count: ordered.length,
          isPartial: fullCount > 0 && ordered.length < examSize,
          isSynthesis: true,
          breakdown: recomputeBreakdown(ordered, chList),
          questions: ordered,
          questionIds: ordered.map((x) => x.id),
        });
      }
    }

    // Build extra mutually-disjoint synthesis exams (e.g., Đề 07-09 matching VHU 9-exam pack)
    if (targetSetCount > sets.length && list.length >= examSize) {
      const synthQueues = chList.map((ch) => {
        const coreFirst = (ch.questions || []).slice().sort((a, b) => {
          if (Boolean(b.isCore) !== Boolean(a.isCore)) return (b.isCore ? 1 : 0) - (a.isCore ? 1 : 0);
          return (a.num || 0) - (b.num || 0);
        });
        // Rotate by an offset so Đ7-Đ9 draw fresh combinations vs Đ1-Đ3
        const shift = Math.floor(coreFirst.length / 3);
        const rotated = coreFirst.slice(shift).concat(coreFirst.slice(0, shift));
        return {
          chapter: ch.chapter,
          shortTitle: ch.shortTitle || ch.title || `Ch.${ch.chapter}`,
          items: orderChapterPoolBalanced(rotated),
        };
      });

      while (sets.length < targetSetCount) {
        const totalLeft = synthQueues.reduce((n, q) => n + q.items.length, 0);
        if (totalLeft < examSize) break;
        const idx = sets.length + 1;
        const quotas = allocateProportionalQuotas(synthQueues, examSize);
        const picked = [];
        synthQueues.forEach((qObj, qIdx) => {
          const take = quotas[qIdx];
          if (take > 0) picked.push(...qObj.items.splice(0, take));
        });
        const ordered = orderQuestionsByThreeTiers(picked, false);
        sets.push({
          id: `std_exam_${idx}`,
          index: idx,
          title: `Đề chuẩn ${String(idx).padStart(2, '0')}`,
          count: ordered.length,
          isPartial: false,
          isSynthesis: true,
          breakdown: recomputeBreakdown(ordered, chList),
          questions: ordered,
          questionIds: ordered.map((x) => x.id),
        });
      }
    }
    return sets;
  }

  function drawRandomStandardExam(size = 50) {
    const total = state.ALL_QUESTIONS.length;
    if (!total) return null;
    const shuffleFn = App.utils && App.utils.shuffleArray ? App.utils.shuffleArray : (a) => a.slice();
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
        items: shuffleFn(pool.filter((q) => q.chapter === ch.chapter)),
      }));
      const quotas = allocateProportionalQuotas(chQueues, countNeeded);
      const res = [];
      chQueues.forEach((qObj, idx) => {
        res.push(...qObj.items.slice(0, quotas[idx]));
      });
      return res;
    };

    if (unseen.length >= target) {
      drawProportionalFromPool(unseen, target).forEach((q) => {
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
        drawProportionalFromPool(refillPool, needMore).forEach((q) => {
          picked.push(q);
          pickedIds.add(q.id);
        });
      }
    }

    picked.forEach((q) => usedSet.add(q.id));
    state.store.examCycleUsedIds = Array.from(usedSet);
    saveStore();

    return {
      questions: orderQuestionsByThreeTiers(picked, true),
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
      state.examConfig.count = Math.min(
        state.currentSubject.defaultExamCount || (state.currentSubject.id === 'ttqt' ? 50 : 40),
        state.ALL_QUESTIONS.length
      );
      state.examConfig.minutes =
        state.currentSubject.defaultExamMinutes || (state.currentSubject.id === 'ttqt' ? 75 : 30);
      state.examConfig.level = 'all';
      App.fn.applySettings();
    }

    App.fn.switchView('home');
  }

  indexSubjectData();
  state.store = loadStore();

  Object.assign(App, {
    indexSubjectData,
    subjectHasCore,
    subjectHasLevels,
    subjectHasDecks,
    getDeckQuestions,
    filterQuestionsByLevel,
    getQuestionCategory,
    filterQuestionsByTag,
    getRecentSubjectOrder,
    touchRecentSubject,
    getOrderedSubjects,
    orderQuestionsByThreeTiers,
    buildStandardExamSets,
    drawRandomStandardExam,
    selectSubject,
  });
})(window.QuizApp);

/* ==========================================================================
   AI Adaptive Spaced-Repetition Engine (Ebbinghaus + Response Confidence)
   ========================================================================== */
(function (App) {
  'use strict';

  const { state, utils } = App;
  let smartUidSeq = 0;

  function makeQuizItem(q, shouldShuffleOpts, smartTag = '', forceUid = false) {
    let optOrder = ['A', 'B', 'C', 'D'];
    if (shouldShuffleOpts && utils.canShuffleOptions(q)) {
      optOrder = utils.shuffleArray(optOrder);
    }
    const item = { id: q.id, optOrder };
    if (forceUid) {
      smartUidSeq += 1;
      item.uid = `${q.id}#${Date.now().toString(36)}_${smartUidSeq}`;
    }
    if (smartTag) item.smartTag = smartTag;
    return item;
  }

  function computeChapterMetrics(DATA, progress) {
    const chMetrics = {};
    (DATA && DATA.chapters ? DATA.chapters : []).forEach((ch) => {
      const qs = ch.questions || [];
      let done = 0;
      let attempts = 0;
      let wrongs = 0;
      let coreCount = 0;
      qs.forEach((cq) => {
        if (cq.isCore) coreCount += 1;
        const p = progress[cq.id];
        if (p) {
          done += 1;
          attempts += (p.correct || 0) + (p.wrong || 0);
          wrongs += p.wrong || 0;
        }
      });
      const wrongRate = (wrongs + 0.5) / (attempts + 2);
      const unvisitedRate = qs.length ? (qs.length - done) / qs.length : 0;
      const coreDensity = qs.length ? coreCount / qs.length : 0;
      const urgency = Math.round(wrongRate * 110 + unvisitedRate * 65 + coreDensity * 25);
      chMetrics[ch.chapter] = {
        chapter: ch.chapter,
        total: qs.length,
        done,
        wrongRate,
        unvisitedRate,
        urgency,
      };
    });
    return chMetrics;
  }

  function computeRetentionRisk(st, isSaved, hasNote, now) {
    if (!st || !st.streak || !st.lastAt) {
      return { retention: 0, risk: st && st.streak ? 0.4 : 1 };
    }
    const ease = Math.min(3.2, Math.max(1.3, Number(st.ease) || 2.1));
    const lapses = Number(st.lapses) || 0;
    const lastMs = Number(st.lastMs || st.avgMs) || 0;
    const wasSlow = lastMs > 15000;
    const lapsePenalty = lapses > 0 ? Math.max(0.45, 1 - lapses * 0.14) : 1;
    const confidencePenalty = wasSlow ? 0.65 : isSaved || hasNote ? 0.72 : 1;
    const halfLifeHours = 6 * Math.pow(ease, Math.max(0, st.streak - 1)) * lapsePenalty * confidencePenalty;
    const elapsedHours = Math.max(0, (now - st.lastAt) / 3600000);
    const retention = Math.exp(-elapsedHours / Math.max(1, halfLifeHours));
    return { retention, risk: Math.max(0, Math.min(1, 1 - retention)) };
  }

  function buildSmartCtx(excludeRecentIds = []) {
    const { store, DATA } = state;
    const progress = (store && store.progress) || {};
    return {
      progress,
      smartStats: (store && store.smartStats) || {},
      smartStep: Number(store && store.smartStep) || 0,
      wrongSet: new Set((store && store.wrongIds) || []),
      savedSet: new Set((store && store.bookmarks) || []),
      notesMap: (store && store.notes) || {},
      excludeSet: new Set(excludeRecentIds || []),
      chMetrics: computeChapterMetrics(DATA, progress),
      now: Date.now(),
    };
  }

  function scoreSmartCandidate(q, ctx) {
    const {
      progress,
      smartStats,
      smartStep,
      wrongSet,
      savedSet,
      notesMap,
      excludeSet,
      chMetrics,
      now,
    } = ctx;
    const p = progress[q.id];
    const st = smartStats[q.id];
    const isWrong = wrongSet.has(q.id) || (p && p.last === 'wrong');
    const isSaved = savedSet.has(q.id);
    const hasNote = Boolean(notesMap && notesMap[q.id]);
    const lapses = (st && Number(st.lapses)) || (p && Number(p.wrong)) || 0;
    const streak = st ? Number(st.streak) || 0 : p && p.last === 'correct' ? 1 : 0;
    const nextDue = st ? Number(st.nextDueStep) || 0 : 0;
    const lastMs = st ? Number(st.lastMs || st.avgMs) || 0 : 0;
    const wasSlow = lastMs > 15000;
    const wasFast = lastMs > 0 && lastMs <= 12000;
    const chMeta = chMetrics[q.chapter] || { urgency: 45, wrongRate: 0.25 };
    const chBonus = chMeta.urgency;
    const coreBonus = q.isCore ? 160 : 0;
    const lawBonus = q.lawUpdated ? 50 : 0;
    const levelBias = q.level === 'easy' ? 45 : q.level === 'medium' ? 25 : 8;
    const { retention, risk } = computeRetentionRisk(st, isSaved, hasNote, now);

    let score = 0;
    let tag = '';

    if (isWrong) {
      score = 2200 + lapses * 180 + (isSaved ? 120 : 0) + (q.isCore ? 90 : 0) + chBonus;
      tag = lapses >= 2 ? `↻ Vá lỗ hổng (sai ${lapses} lần)` : '↻ Vá câu sai';
    } else if (streak === 1 && (isSaved || hasNote || wasSlow) && (smartStep >= nextDue || risk >= 0.2)) {
      score = 1650 + (isSaved ? 110 : 0) + (wasSlow ? 80 : 0) + (q.isCore ? 70 : 0) + chBonus;
      tag = isSaved ? '🎲 Ôn câu đoán trúng' : '⏱️ Ôn câu còn chậm';
    } else if (!p) {
      score = 1150 + coreBonus + lawBonus + chBonus + levelBias;
      tag = q.isCore ? '🆕 Câu mới · Trọng tâm' : chBonus >= 75 ? '🆕 Câu mới · Chương yếu' : '🆕 Kiến thức mới';
    } else if (streak >= 1 && (risk >= 0.35 || smartStep >= nextDue)) {
      score = 650 + Math.round(risk * 420) + Math.min(180, lapses * 60) + (isSaved ? 90 : 0) + (q.isCore ? 55 : 0);
      tag = risk >= 0.4 ? `🧠 Sắp quên (R=${Math.round(retention * 100)}%)` : '🔁 Đến hạn ôn';
    } else {
      score = Math.max(5, 220 - streak * 40 - (wasFast ? 50 : 0) + lapses * 35 + Math.round(risk * 180));
      tag = '✅ Củng cố định kỳ';
    }

    if (excludeSet.has(q.id)) score -= 4000;
    return { q, score, tag, tie: Math.random() * 6 };
  }

  function scoreQuestionForAi(q) {
    if (!q || !state.store) return { q, score: 0, tag: '', tie: 0 };
    return scoreSmartCandidate(q, buildSmartCtx([]));
  }

  function orderQuestionsByAi(questionsPool, excludeRecentIds = []) {
    const pool = Array.isArray(questionsPool) && questionsPool.length ? questionsPool : state.ALL_QUESTIONS;
    if (!pool.length) return { questions: [], tagsById: {}, scored: [] };
    const ctx = buildSmartCtx(excludeRecentIds);

    const scored = pool.map((q) => scoreSmartCandidate(q, ctx));
    scored.sort((a, b) => (b.score - a.score) || (b.tie - a.tie));

    // Lightly interleave adjacent chapters within top candidates without breaking Priority Tiers
    const picked = [];
    const remaining = scored.slice();
    while (remaining.length) {
      const lastCh = picked.length ? picked[picked.length - 1].q.chapter : null;
      let pickIdx = 0;
      if (lastCh !== null && remaining.length > 1 && remaining[0].q.chapter === lastCh) {
        const alt = remaining.findIndex(
          (cand, idx) => idx > 0 && idx <= 4 && cand.q.chapter !== lastCh && remaining[0].score - cand.score <= 150
        );
        if (alt !== -1) pickIdx = alt;
      }
      picked.push(remaining.splice(pickIdx, 1)[0]);
    }

    const tagsById = {};
    picked.forEach(({ q, tag }) => {
      if (tag) tagsById[q.id] = tag;
    });
    return {
      questions: picked.map((x) => x.q),
      tagsById,
      scored: picked,
    };
  }

  function buildSmartBatch(questionsPool, count = 15, excludeRecentIds = []) {
    const ordered = orderQuestionsByAi(questionsPool, excludeRecentIds);
    return ordered.scored.slice(0, Math.min(count, ordered.scored.length)).map(({ q, tag }) => makeQuizItem(q, true, tag, true));
  }

  function getSmartStudyOverview() {
    const pool = state.ALL_QUESTIONS || [];
    const { store, DATA } = state;
    if (!pool.length || !store) {
      return { wrongCount: 0, unseenCount: 0, dueCount: 0, guessCount: 0, weakestChapter: null };
    }
    const progress = store.progress || {};
    const smartStats = store.smartStats || {};
    const smartStep = Number(store.smartStep) || 0;
    const wrongSet = new Set(store.wrongIds || []);
    const savedSet = new Set(store.bookmarks || []);
    const notesMap = store.notes || {};
    const chMetrics = computeChapterMetrics(DATA, progress);
    const now = Date.now();

    let wrongCount = 0;
    let unseenCount = 0;
    let dueCount = 0;
    let guessCount = 0;

    pool.forEach((q) => {
      const p = progress[q.id];
      const st = smartStats[q.id];
      const isWrong = wrongSet.has(q.id) || (p && p.last === 'wrong');
      if (isWrong) {
        wrongCount += 1;
        return;
      }
      if (!p) {
        unseenCount += 1;
        return;
      }
      const isSaved = savedSet.has(q.id);
      const hasNote = Boolean(notesMap[q.id]);
      const lastMs = st ? Number(st.lastMs || st.avgMs) || 0 : 0;
      const streak = st ? Number(st.streak) || 0 : 1;
      const { risk } = computeRetentionRisk(st, isSaved, hasNote, now);
      if (streak === 1 && (isSaved || hasNote || lastMs > 15000)) {
        guessCount += 1;
      } else if (risk >= 0.35 || (st && smartStep >= Number(st.nextDueStep || 0))) {
        dueCount += 1;
      }
    });

    const weakestChapter =
      Object.values(chMetrics)
        .filter((m) => m.done > 0 || m.unvisitedRate > 0)
        .sort((a, b) => b.urgency - a.urgency)[0] || null;

    return { wrongCount, unseenCount, dueCount, guessCount, weakestChapter };
  }

  function updateSmartMemoryStats(q, isRight, elapsedMs = 0) {
    const { store } = state;
    if (!q || !store) return null;
    if (!store.smartStats || typeof store.smartStats !== 'object') store.smartStats = {};
    store.smartStep = (Number(store.smartStep) || 0) + 1;

    const prev = store.smartStats[q.id] || { streak: 0, lapses: 0, ease: 2.1, lastAt: 0, nextDueStep: 0, avgMs: 0, lastMs: 0 };
    const cleanMs = elapsedMs >= 400 && elapsedMs <= 120000 ? Math.round(elapsedMs) : 0;
    const nextAvgMs = cleanMs ? (prev.avgMs ? Math.round(prev.avgMs * 0.65 + cleanMs * 0.35) : cleanMs) : prev.avgMs || 0;
    const isSaved = (store.bookmarks || []).includes(q.id);
    const isFast = cleanMs > 0 && cleanMs <= 12000 && !isSaved;
    const isSlow = cleanMs > 15000;

    if (isRight) {
      const nextStreak = prev.streak + 1;
      const easeDelta = isFast ? 0.22 : isSlow ? 0.02 : 0.14;
      const nextEase = Math.min(3.2, Math.max(1.3, (prev.ease || 2.1) + easeDelta));
      const gap =
        nextStreak === 1
          ? isFast
            ? 24
            : isSlow || isSaved
              ? 7
              : 16
          : nextStreak === 2
            ? isFast
              ? 52
              : isSlow || isSaved
                ? 16
                : 36
            : Math.round((isFast ? 48 : 34) * Math.pow(nextEase, nextStreak - 2));

      store.smartStats[q.id] = {
        streak: nextStreak,
        lapses: Number(prev.lapses) || 0,
        ease: Number(nextEase.toFixed(2)),
        lastAt: Date.now(),
        nextDueStep: store.smartStep + gap,
        avgMs: nextAvgMs,
        lastMs: cleanMs || prev.lastMs || 0,
      };
    } else {
      const nextLapses = (Number(prev.lapses) || 0) + 1;
      const nextEase = Math.max(1.3, (prev.ease || 2.1) - 0.35);
      store.smartStats[q.id] = {
        streak: 0,
        lapses: nextLapses,
        ease: Number(nextEase.toFixed(2)),
        lastAt: Date.now(),
        nextDueStep: store.smartStep + 4,
        avgMs: nextAvgMs,
        lastMs: cleanMs || prev.lastMs || 0,
      };
    }
    return store.smartStats[q.id];
  }

  function updateSmartAfterAnswer(s, q, isRight, elapsedMs = 0) {
    const { store, DATA } = state;
    const updatedStat = updateSmartMemoryStats(q, isRight, elapsedMs);
    if (!isRight) {
      const nextLapses = updatedStat ? updatedStat.lapses : 1;
      const upcoming5 = s.items.slice(s.index + 1, s.index + 6);
      if (!upcoming5.some((it) => it && it.id === q.id)) {
        const insertAt = Math.min(s.items.length, s.index + 4);
        s.items.splice(insertAt, 0, makeQuizItem(q, true, '↻ Lặp lại câu vừa sai', true));
      }

      const chMetrics = computeChapterMetrics(DATA, store.progress || {});
      const chWrongRate = chMetrics[q.chapter] ? chMetrics[q.chapter].wrongRate : 0;
      const nextItem = s.items[s.index + 1];
      if (
        (chWrongRate >= 0.25 || nextLapses >= 2) &&
        nextItem &&
        state.QUESTION_MAP[nextItem.id] &&
        state.QUESTION_MAP[nextItem.id].chapter !== q.chapter
      ) {
        const chObj = state.CHAPTER_MAP[q.chapter];
        const upcomingIds = new Set(s.items.slice(s.index, s.index + 7).map((it) => it.id));
        const chCandidates = (chObj && chObj.questions ? chObj.questions : []).filter((cq) => !upcomingIds.has(cq.id));
        if (chCandidates.length) {
          const picked = buildSmartBatch(chCandidates, 1, [])[0];
          if (picked) {
            picked.smartTag = '🎯 Củng cố cùng chương';
            s.items.splice(Math.min(s.items.length, s.index + 2), 0, picked);
          }
        }
      }
    }

    if (s.index >= s.items.length - 3) {
      const recentIds = s.items.slice(Math.max(0, s.index - 4)).map((it) => it.id);
      const nextBatch = buildSmartBatch(state.ALL_QUESTIONS, 10, recentIds);
      if (nextBatch.length) {
        s.items.push(...nextBatch);
      }
    }

    if (s.items.length > 90 && s.index > 40) {
      const dropCount = 35;
      const dropped = s.items.splice(0, dropCount);
      s.index -= dropCount;
      dropped.forEach((d) => {
        const dk = d && d.uid ? d.uid : d && d.id;
        if (dk && dk !== d.id) {
          delete s.answers[dk];
          delete s.recorded[dk];
        }
      });
    }
  }

  App.ai = {
    makeQuizItem,
    computeChapterMetrics,
    scoreSmartCandidate,
    scoreQuestionForAi,
    orderQuestionsByAi,
    buildSmartBatch,
    getSmartStudyOverview,
    updateSmartMemoryStats,
    updateSmartAfterAnswer,
  };

  Object.assign(App.fn, {
    buildSmartBatch,
    orderQuestionsByAi,
    scoreQuestionForAi,
    updateSmartMemoryStats,
    getSmartStudyOverview,
  });
})(window.QuizApp);

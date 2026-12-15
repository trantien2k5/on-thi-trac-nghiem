/* ==========================================================================
   Study Tools: Bank Search, Handbook & AI-Ordered Flashcards
   ========================================================================== */
(function (App) {
  'use strict';

  const { els, state, utils } = App;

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
        label:
          currentSubject.id === 'cnxhkh'
            ? ch.shortTitle
            : `${currentSubject.unitLabel || 'Chương'} ${ch.chapter}`,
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
                state.store && state.store.notes && state.store.notes[q.id]
                  ? `<div class="bank-user-note">📝 <strong>Ghi chú của bạn:</strong> ${utils.escapeHtml(state.store.notes[q.id])}</div>`
                  : ''
              }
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
      const unitLbl = (state.currentSubject && state.currentSubject.unitLabel) || 'Chương';
      cards = pool.map((q) => ({
        id: `fc_q_${q.id}`,
        qid: q.id,
        tag: `${unitLbl} ${q.chapter} • Câu ${q.num}`,
        front: q.question,
        answer: `${q.answer}. ${q.options[q.answer]}`,
        note: q.explanation,
      }));
    }

    if (shouldShuffle) {
      cards = utils.shuffleArray(cards);
    } else {
      const knownSet = new Set(store.fcKnown || []);
      const scoreFn = App.fn && typeof App.fn.scoreQuestionForAi === 'function' ? App.fn.scoreQuestionForAi : null;
      cards.sort((a, b) => {
        const ka = knownSet.has(a.id) ? 1 : 0;
        const kb = knownSet.has(b.id) ? 1 : 0;
        if (ka !== kb) return ka - kb;
        if (scoreFn && a.qid && b.qid && QUESTION_MAP[a.qid] && QUESTION_MAP[b.qid]) {
          return scoreFn(QUESTION_MAP[b.qid]).score - scoreFn(QUESTION_MAP[a.qid]).score;
        }
        return 0;
      });
    }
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
    renderBankFilters,
    getFilteredBankQuestions,
    renderBank,
    renderHandbookView,
    renderHandbookSections,
    initFlashcardSources,
    loadFlashcardDeck,
    renderFlashcard,
  });
})(window.QuizApp);

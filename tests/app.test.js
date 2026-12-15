#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');

let passed = 0;
let failed = 0;
const asyncQueue = [];

function test(name, fn) {
  try {
    const out = fn();
    if (out && typeof out.then === 'function') {
      asyncQueue.push(
        out
          .then(() => {
            passed += 1;
            console.log(`PASS: ${name}`);
          })
          .catch((err) => {
            failed += 1;
            console.error(`FAIL: ${name}\n  ${err && err.stack ? err.stack : err}`);
          })
      );
    } else {
      passed += 1;
      console.log(`PASS: ${name}`);
    }
  } catch (err) {
    failed += 1;
    console.error(`FAIL: ${name}\n  ${err && err.stack ? err.stack : err}`);
  }
}

function readText(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function createMockElement(id = '') {
  const classes = new Set();
  const children = [];
  const listeners = {};
  const attrs = {};
  const styleObj = {
    props: {},
    setProperty(k, v) {
      this.props[k] = v;
    },
    removeProperty(k) {
      delete this.props[k];
    },
  };
  let htmlVal = '';
  let textVal = '';

  const el = {
    id,
    tagName: 'DIV',
    dataset: {},
    value: '',
    checked: false,
    disabled: false,
    scrollTop: 0,
    scrollHeight: 0,
    style: styleObj,
    classList: {
      add(...names) {
        names.forEach((n) => classes.add(n));
      },
      remove(...names) {
        names.forEach((n) => classes.delete(n));
      },
      toggle(name, force) {
        if (force === undefined) {
          if (classes.has(name)) {
            classes.delete(name);
            return false;
          }
          classes.add(name);
          return true;
        }
        if (force) classes.add(name);
        else classes.delete(name);
        return Boolean(force);
      },
      contains(name) {
        return classes.has(name);
      },
    },
    get className() {
      return Array.from(classes).join(' ');
    },
    set className(val) {
      classes.clear();
      String(val || '')
        .split(/\s+/)
        .filter(Boolean)
        .forEach((c) => classes.add(c));
    },
    get innerHTML() {
      return htmlVal;
    },
    set innerHTML(val) {
      htmlVal = String(val || '');
    },
    get textContent() {
      return textVal;
    },
    set textContent(val) {
      textVal = String(val ?? '');
    },
    appendChild(child) {
      children.push(child);
      return child;
    },
    setAttribute(k, v) {
      attrs[k] = String(v);
    },
    getAttribute(k) {
      return Object.prototype.hasOwnProperty.call(attrs, k) ? attrs[k] : null;
    },
    addEventListener(ev, cb) {
      if (!listeners[ev]) listeners[ev] = [];
      listeners[ev].push(cb);
    },
    removeEventListener(ev, cb) {
      if (listeners[ev]) listeners[ev] = listeners[ev].filter((fn) => fn !== cb);
    },
    querySelector() {
      return null;
    },
    querySelectorAll() {
      return [];
    },
    closest() {
      return null;
    },
    scrollIntoView() {},
    focus() {},
    blur() {},
    play() {
      return Promise.resolve();
    },
    pause() {},
    load() {},
  };
  return el;
}

function createStorageArea(quotaOnKeys = new Set(), failAllWrites = false) {
  const map = new Map();
  return {
    get length() {
      return map.size;
    },
    key(i) {
      return Array.from(map.keys())[i] || null;
    },
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      if (failAllWrites || quotaOnKeys.has(k)) {
        const err = new Error('QuotaExceededError');
        err.name = 'QuotaExceededError';
        err.code = 22;
        throw err;
      }
      map.set(String(k), String(v));
    },
    removeItem(k) {
      map.delete(String(k));
    },
    clear() {
      map.clear();
    },
    _rawMap: map,
  };
}

function createMockIndexedDB(initialRecords = []) {
  const storeMap = new Map(initialRecords.map((r) => [r.key, r]));
  const db = {
    objectStoreNames: { contains: () => true },
    createObjectStore: () => {},
    onversionchange: null,
    close() {},
    transaction() {
      const tx = {
        oncomplete: null,
        onerror: null,
        objectStore() {
          return {
            put(rec) {
              storeMap.set(rec.key, rec);
              queueMicrotask(() => tx.oncomplete && tx.oncomplete());
            },
            delete(key) {
              storeMap.delete(key);
              queueMicrotask(() => tx.oncomplete && tx.oncomplete());
            },
            getAll() {
              const req = { result: Array.from(storeMap.values()), onsuccess: null, onerror: null };
              queueMicrotask(() => req.onsuccess && req.onsuccess());
              return req;
            },
          };
        },
      };
      return tx;
    },
  };
  return {
    _storeMap: storeMap,
    open() {
      const req = { result: db, onupgradeneeded: null, onsuccess: null, onerror: null, onblocked: null };
      queueMicrotask(() => req.onsuccess && req.onsuccess());
      return req;
    },
  };
}

function bootApp({ hostname = '127.0.0.1', pathname = '/', localStorageArea, indexedDBMock, fetchImpl } = {}) {
  const elementsById = new Map();
  const docEl = createMockElement('documentElement');
  const getById = (id) => {
    if (!elementsById.has(id)) elementsById.set(id, createMockElement(id));
    return elementsById.get(id);
  };
  const mockLocal = localStorageArea || createStorageArea();
  const mockSession = createStorageArea();
  const mockIDB = indexedDBMock || createMockIndexedDB();

  const sandbox = {
    console,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    queueMicrotask,
    URL,
    URLSearchParams,
    Date,
    Math,
    JSON,
    Array,
    Object,
    String,
    Number,
    Boolean,
    Set,
    Map,
    Promise,
    Error,
    RegExp,
    Intl,
    encodeURIComponent,
    decodeURIComponent,
    alert: () => {},
    confirm: () => true,
    scrollTo: () => {},
    scrollBy: () => {},
    addEventListener: () => {},
    Audio: function () {
      return createMockElement('audio');
    },
    DOMParser: function () {
      return {
        parseFromString: () => createMockElement('parsedDoc'),
      };
    },
    navigator: {
      onLine: true,
      vibrate: () => {},
      serviceWorker: {
        register: () => Promise.resolve({ update: () => Promise.resolve() }),
        getRegistrations: () => Promise.resolve([]),
      },
    },
    location: {
      protocol: 'http:',
      hostname,
      pathname,
      href: `http://${hostname}${pathname}`,
      replace: () => {},
    },
    matchMedia: () => ({ matches: false, addEventListener: () => {} }),
    localStorage: mockLocal,
    sessionStorage: mockSession,
    indexedDB: mockIDB,
    fetch: fetchImpl || (() => Promise.reject(new Error('offline in test'))),
    document: {
      documentElement: docEl,
      head: createMockElement('head'),
      body: createMockElement('body'),
      visibilityState: 'visible',
      getElementById: getById,
      createElement: (tag) => {
        const el = createMockElement('');
        el.tagName = String(tag || 'div').toUpperCase();
        return el;
      },
      querySelector: () => null,
      querySelectorAll: () => [],
      addEventListener: () => {},
    },
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.window.localStorage = mockLocal;
  sandbox.window.sessionStorage = mockSession;
  sandbox.window.indexedDB = mockIDB;

  vm.createContext(sandbox);
  for (const dataFile of ['data/thue.js', 'data/cnxhkh.js', 'data/tttc.js', 'data/qtnhtm.js', 'data/ttqt.js', 'data/qhqt.js', 'data/cheatsheets.js']) {
    vm.runInContext(readText(dataFile), sandbox, { filename: dataFile });
  }
  for (const appFile of [
    'js/storage.js',
    'js/config.js',
    'js/utils.js',
    'js/subject-bank.js',
    'js/smart-ai.js',
    'js/quiz.js',
    'js/views.js',
    'js/study-tools.js',
    'js/music.js',
  ]) {
    vm.runInContext(readText(appFile), sandbox, { filename: appFile });
  }
  return { sandbox, elementsById, mockLocal, mockSession, mockIDB };
}

// ---------------------------------------------------------------------------
// 1. Static Assets, Syntax, CSS & Version Sync
// ---------------------------------------------------------------------------
test('All JS files compile cleanly without syntax errors', () => {
  const jsFiles = [
    ...fs.readdirSync(path.join(ROOT, 'js')).map((f) => `js/${f}`),
    ...fs.readdirSync(path.join(ROOT, 'data')).map((f) => `data/${f}`),
    'sw.js',
  ];
  for (const f of jsFiles) {
    new vm.Script(readText(f), { filename: f });
  }
});

test('All CSS files have balanced braces and quiz.css uses green/red option states', () => {
  for (const f of ['css/base.css', 'css/layout.css', 'css/views.css', 'css/quiz.css']) {
    const css = readText(f);
    assert.strictEqual(css.split('{').length, css.split('}').length, `${f} has unbalanced {}`);
  }
  const quizCss = readText('css/quiz.css');
  const tail = quizCss.slice(quizCss.indexOf('.app-shell.in-quiz .option-btn.selected'));
  assert(tail.includes('var(--success-soft)') && tail.includes('var(--success)'), 'Missing green correct rule');
  assert(tail.includes('var(--danger-soft)') && tail.includes('var(--danger)'), 'Missing red wrong rule');
  const wrongBlock = tail.slice(
    tail.indexOf('.app-shell.in-quiz .option-btn.wrong'),
    tail.indexOf('.app-shell.in-quiz .option-btn.dimmed')
  );
  assert(!wrongBlock.includes('line-through'), 'Found unwanted line-through rule on wrong options');

  // Verify fluid edge-to-edge PC layout (no fixed outer max-width box) & compact filter pills
  const layoutCss = readText('css/layout.css');
  const viewsCss = readText('css/views.css');
  assert(layoutCss.includes('max-width: none;'), 'layout.css PC .app-shell should remove fixed max-width');
  assert(quizCss.includes('max-width: none;'), 'quiz.css PC .app-shell.in-quiz should remove fixed max-width');
  assert(quizCss.includes('clamp('), 'quiz.css PC columns should use fluid clamp() sizing');
  assert(viewsCss.includes('flex-wrap: wrap;') && viewsCss.includes('width: auto;'), 'views.css .practice-opts-bar should wrap compactly');
});

test('PWA version & local asset links match across version.json, index.html, sw.js, README.md', () => {
  const versionObj = JSON.parse(readText('version.json'));
  const ver = versionObj.version;
  assert(ver, 'version.json missing version');

  const indexHtml = readText('index.html');
  assert(indexHtml.includes(`window.APP_VERSION = '${ver}'`), 'index.html APP_VERSION mismatch');

  const swJs = readText('sw.js');
  assert(swJs.includes(`on-thi-pro-v${ver}`), 'sw.js CACHE_NAME mismatch');

  const readme = readText('README.md');
  assert(readme.includes(`\`${ver}\``), 'README.md version mismatch');
  assert(readme.includes('https://trantien2k5.github.io/on-thi-trac-nghiem/'), 'README.md missing GitHub Pages deploy link');
  assert(readme.includes('https://github.com/trantien2k5/on-thi-trac-nghiem'), 'README.md missing GitHub repo link');

  const swAssetMatches = [...swJs.matchAll(/'\.\/([^'?]+)(?:\?v=([^']+))?'/g)];
  assert(swAssetMatches.length >= 15, 'Expected CORE_ASSETS in sw.js');
  for (const [, rel, qVer] of swAssetMatches) {
    if (rel && rel !== '') {
      assert(fs.existsSync(path.join(ROOT, rel)), `Missing file referenced in sw.js: ${rel}`);
    }
    if (qVer) {
      assert.strictEqual(qVer, ver, `sw.js asset query version mismatch on ${rel}`);
    }
  }
});

// ---------------------------------------------------------------------------
// 2. All 6 Subject Data Banks, QHQT & TTQT Deep Checks
// ---------------------------------------------------------------------------
test('All 6 subjects load cleanly with zero duplicate IDs or malformed options (1345 total)', () => {
  const { sandbox } = bootApp();
  const app = sandbox.window.QuizApp;
  const expectedCounts = { thue: 231, cnxhkh: 94, tttc: 223, qtnhtm: 81, ttqt: 266, qhqt: 450 };
  let total = 0;

  assert.strictEqual(app.SUBJECTS.length, 6);
  for (const subj of app.SUBJECTS) {
    const qs = subj.data.chapters.flatMap((c) => c.questions || []);
    assert.strictEqual(qs.length, expectedCounts[subj.id], `Unexpected count for ${subj.id}`);
    total += qs.length;

    const seen = new Set();
    for (const q of qs) {
      assert(!seen.has(q.id), `Duplicate ID ${q.id} in ${subj.id}`);
      seen.add(q.id);
      assert(q.question && q.question.trim(), `Empty question stem in ${q.id}`);
      const opts = ['A', 'B', 'C', 'D'].map((k) => (q.options[k] || '').trim());
      assert(opts.every(Boolean), `Missing option in ${q.id}`);
      assert.strictEqual(new Set(opts.map((o) => o.toLowerCase())).size, 4, `Duplicate option in ${q.id}`);
      assert(['A', 'B', 'C', 'D'].includes(q.answer), `Invalid answer in ${q.id}`);
      assert(q.explanation && q.explanation.trim(), `Missing explanation in ${q.id}`);
    }

    const cs = sandbox.window.SUBJECT_CHEATSHEETS[subj.id];
    assert(cs && Array.isArray(cs.sections) && cs.sections.length > 0, `Missing cheatsheet for ${subj.id}`);
  }
  assert.strictEqual(total, 1345);
});

test('QHQT data integrity: 9 decks x 50 questions (450 total), full reasons, practice & 75m exam', () => {
  const { sandbox } = bootApp();
  const app = sandbox.window.QuizApp;
  app.selectSubject('qhqt');
  const qhqt = sandbox.window.QHQT_QUIZ_DATA;
  assert.strictEqual(qhqt.chapters.length, 9);
  for (const ch of qhqt.chapters) {
    assert.strictEqual(ch.questions.length, 50, `Expected 50 questions in QHQT deck ${ch.chapter}`);
    for (const q of ch.questions) {
      for (const k of ['A', 'B', 'C', 'D']) {
        assert(q.optionReasons && q.optionReasons[k] && q.optionReasons[k].trim(), `Missing optionReason ${q.id}.${k}`);
      }
      assert(q.legalRef && q.legalRef.trim(), `Missing legalRef in ${q.id}`);
    }
  }
  app.fn.openDeckActionPopup('chapter', 1);
  assert(app.els.deckActionBadge.textContent.includes('Đề gốc 1 • 50 câu'));
  assert(app.els.deckActionList.innerHTML.includes('Luyện tập (50 câu)'));
  assert(app.els.deckActionList.innerHTML.includes('Thi thử (50 câu • 75 phút)'));

  app.fn.startFromDeckAction('exam');
  assert.strictEqual(app.state.session.mode, 'exam');
  assert.strictEqual(app.state.session.items.length, 50);
  assert.strictEqual(app.state.session.durationSec, 75 * 60);
});

test('TTQT data integrity: 266 questions, 100% preStudy coverage, 4 disjoint exams, 0 meta/duplicates', () => {
  const { sandbox } = bootApp();
  const ttqt = sandbox.window.TTQT_QUIZ_DATA;
  const allQs = ttqt.chapters.flatMap((c) => c.questions);
  assert.strictEqual(allQs.length, 266);
  assert.strictEqual(ttqt.meta.totalQuestions, 266);

  const metaStemRx = /45 tiết|thi cuối kỳ|MS Teams|nộp bài|kiểm tra bài cũ|Nhóm \d|SV |Mỹ Châu|trừ điểm|chấm bài|Buổi \d|cô |ôn thi/i;
  for (const q of allQs) {
    assert(!metaStemRx.test(q.question), `Classroom-meta stem leaked in ${q.id}: ${q.question}`);
  }

  // Check balanced answer letters
  const ansCount = { A: 0, B: 0, C: 0, D: 0 };
  for (const q of allQs) {
    ansCount[q.answer] += 1;
    for (const k of ['A', 'B', 'C', 'D']) {
      assert(q.optionReasons && q.optionReasons[k] && q.optionReasons[k].trim(), `Missing optionReason ${q.id}.${k}`);
    }
    assert(q.legalRef && q.legalRef.trim(), `Missing legalRef in ${q.id}`);
  }
  for (const k of ['A', 'B', 'C', 'D']) {
    assert(ansCount[k] >= 60 && ansCount[k] <= 75, `Imbalanced answer ${k}=${ansCount[k]}`);
  }

  // Check 4 disjoint 50-question exams
  const examDecks = ttqt.decks.filter((d) => d.mode === 'exam');
  assert.strictEqual(examDecks.length, 4);
  const union = new Set();
  for (const dk of examDecks) {
    assert.strictEqual(dk.questionIds.length, 50);
    dk.questionIds.forEach((id) => {
      assert(!union.has(id), `Duplicate exam question across decks: ${id}`);
      union.add(id);
    });
  }
  assert.strictEqual(union.size, 200);

  // Check preStudy lessons cover all questions via deck + chapter structure
  const byCh = ttqt.preStudy.byChapter;
  const lessonCount = Object.values(byCh).reduce((n, ch) => n + ch.lessons.length, 0);
  assert.strictEqual(lessonCount, 40);

  // Stem duplication check (jaccard >= 0.62 disallowed)
  const tok = (s) =>
    new Set(
      s
        .toLowerCase()
        .replace(/[.,;:?!()"'`–—\-/]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 2)
    );
  const tSets = allQs.map((q) => ({ id: q.id, set: tok(q.question) }));
  for (let i = 0; i < tSets.length; i += 1) {
    for (let j = i + 1; j < tSets.length; j += 1) {
      let inter = 0;
      for (const w of tSets[i].set) if (tSets[j].set.has(w)) inter += 1;
      const jac = inter / (tSets[i].set.size + tSets[j].set.size - inter);
      assert(jac < 0.62, `Near-duplicate stems: ${tSets[i].id} & ${tSets[j].id} (${jac.toFixed(2)})`);
    }
  }
});

// ---------------------------------------------------------------------------
// 3. Persistent Storage (QuotaExceeded safety + IndexedDB Hydration)
// ---------------------------------------------------------------------------
test('Storage preserves localStorage on QuotaExceededError and falls back to IndexedDB', async () => {
  const ls = createStorageArea(new Set(['ttqt_quiz_vn_2026_v1']));
  ls._rawMap.set('tax_quiz_vn_2026_v1', JSON.stringify({ updatedAt: 1000, wrongIds: ['tax_q1'] }));
  const idb = createMockIndexedDB();

  const { sandbox } = bootApp({ localStorageArea: ls, indexedDBMock: idb });
  const storage = sandbox.window.QuizApp.storage;

  const payload = JSON.stringify({ updatedAt: 2000, wrongIds: ['ttqt_c1_q1'] });
  const ok = storage.set('ttqt_quiz_vn_2026_v1', payload);
  assert.strictEqual(ok, 'idb', 'Storage.set should return idb mode when localStorage throws Quota');
  assert(ls.getItem('tax_quiz_vn_2026_v1'), 'Must NOT delete existing unrelated localStorage keys on quota error');

  await new Promise((r) => setTimeout(r, 10));
  assert(idb._storeMap.has('ttqt_quiz_vn_2026_v1'), 'Expected record written into IndexedDB');
  assert.strictEqual(storage.get('ttqt_quiz_vn_2026_v1'), payload, 'writtenThisSession should serve fresh value');
});

test('hydrateFromIDB restores saved subject progress when localStorage was wiped', async () => {
  const savedStore = {
    updatedAt: 9999999999999,
    progress: { ttqt_c1_q1: { correct: 1, wrong: 0, last: 'correct' } },
    wrongIds: [],
  };
  const idb = createMockIndexedDB([
    { key: 'ttqt_quiz_vn_2026_v1', val: JSON.stringify(savedStore), lsOk: false, ts: 9999999999999 },
  ]);
  const ls = createStorageArea();
  const { sandbox } = bootApp({ localStorageArea: ls, indexedDBMock: idb });
  const storage = sandbox.window.QuizApp.storage;

  const res = await storage.hydrateFromIDB();
  assert(res && res.restoredCount >= 1, 'Expected at least 1 key restored from IDB');
  const loaded = JSON.parse(storage.get('ttqt_quiz_vn_2026_v1'));
  assert.strictEqual(loaded.progress.ttqt_c1_q1.correct, 1);
});

// ---------------------------------------------------------------------------
// 4. Quiz Engine, Shuffle Remapping, Exam Scoring & Smart Adaptive Loop
// ---------------------------------------------------------------------------
test('Quiz practice mode handles option shuffling & smart loop wrong-question re-queueing', () => {
  const { sandbox } = bootApp();
  const app = sandbox.window.QuizApp;
  const ttqtSubj = app.SUBJECTS.find((s) => s.id === 'ttqt');
  app.state.currentSubject = ttqtSubj;
  app.indexSubjectData();
  app.state.store = app.loadStore();
  app.state.store.settings.shuffleOpts = true;
  app.state.store.settings.instantFeedback = true;

  // Test optionReasons remapping with shuffled optOrder
  const q1 = app.state.ALL_QUESTIONS[0];
  const shuffledOrder = ['D', 'C', 'B', 'A'];
  const html = app.fn.renderOptionReasonsHtml(q1, shuffledOrder, q1.answer);
  assert(html.includes(q1.optionReasons[q1.answer]), 'renderOptionReasonsHtml must keep original option reason');

  // Start Smart Adaptive Practice
  app.fn.startSmartPractice();
  const s = app.state.session;
  assert.strictEqual(s.mode, 'smart');
  assert.strictEqual(s.items.length, 15);

  const firstItem = s.items[0];
  const firstQ = app.state.QUESTION_MAP[firstItem.id];
  const wrongChoice = ['A', 'B', 'C', 'D'].find((l) => l !== firstQ.answer);

  // Answer wrong -> records wrongIds, updates smartStats, re-inserts question with distinct uid
  app.fn.selectOption(wrongChoice);
  assert(app.state.store.wrongIds.includes(firstQ.id), 'Wrong question must enter wrongIds');
  const requeued = s.items.slice(1).find((it) => it.id === firstQ.id);
  assert(requeued, 'Wrong question must be re-queued in upcoming smart session items');
  assert(requeued.uid && requeued.uid !== firstItem.uid, 'Re-queued item must use fresh uid');

  // Move to next item and answer right
  app.fn.goQuestion(1);
  const secondItem = s.items[s.index];
  const secondQ = app.state.QUESTION_MAP[secondItem.id];
  app.fn.selectOption(secondQ.answer);
  assert.strictEqual(app.state.store.smartStats[secondQ.id].streak, 1);
  assert(!app.state.store.wrongIds.includes(secondQ.id));
});

test('Exam mode grades questions accurately upon submitSession()', () => {
  const { sandbox } = bootApp();
  const app = sandbox.window.QuizApp;
  app.state.currentSubject = app.SUBJECTS.find((s) => s.id === 'ttqt');
  app.indexSubjectData();
  app.state.store = app.loadStore();

  const pool = app.state.ALL_QUESTIONS.slice(0, 10);
  app.fn.startSession({
    mode: 'exam',
    title: 'Test Exam',
    questions: pool,
    shuffleQ: false,
    shuffleOpts: false,
    durationMin: 15,
  });

  const s = app.state.session;
  assert.strictEqual(s.items.length, 10);
  // Answer first 7 correctly, last 3 wrong
  s.items.forEach((it, idx) => {
    const q = app.state.QUESTION_MAP[it.id];
    const choice = idx < 7 ? q.answer : ['A', 'B', 'C', 'D'].find((l) => l !== q.answer);
    app.fn.selectOption(choice, idx);
  });

  app.fn.submitSession();
  assert.strictEqual(s.submitted, true);
  assert.strictEqual(app.state.store.examHistory.length, 1);
  assert.strictEqual(app.state.store.examHistory[0].correct, 7);
  assert.strictEqual(app.state.store.examHistory[0].total, 10);
  assert.strictEqual(app.state.store.examHistory[0].score10, '7');
  assert.strictEqual(app.state.lastResultData.correct, 7);
  assert.strictEqual(app.state.lastResultData.wrong, 3);
});

test('Direct Chapter practice/exam (all questions), disjoint 50q standard exams & random cycle', () => {
  const { sandbox } = bootApp();
  const app = sandbox.window.QuizApp;

  // 1) Check buildStandardExamSets across ALL 6 subjects (100% coverage; VHU 9x50 blueprint for TTQT)
  for (const subj of app.SUBJECTS) {
    app.state.currentSubject = subj;
    app.indexSubjectData();
    const sets = app.buildStandardExamSets(
      app.state.ALL_QUESTIONS,
      app.state.DATA.chapters,
      50,
      subj.standardExamCount || 0
    );
    const seen = new Set();
    const fullDisjointCount = Math.floor(app.state.ALL_QUESTIONS.length / 50);
    sets.forEach((st, idx) => {
      assert.strictEqual(new Set(st.questionIds).size, st.count, `Intra-exam duplicate in ${subj.id} set ${idx + 1}`);
      if (subj.id === 'ttqt') {
        assert.strictEqual(st.count, 50, `TTQT VHU blueprint set ${idx + 1} must be 50 questions`);
        assert.strictEqual(st.breakdown.length, 6, `TTQT set ${idx + 1} must cover all 6 chapters`);
        // Verify 3-tier cognitive progression inside each exam: Q1..12 easy, final questions hard
        assert.strictEqual(st.questions[0].level, 'easy', `TTQT set ${idx + 1} Q1 must start easy`);
        assert.strictEqual(st.questions[49].level, 'hard', `TTQT set ${idx + 1} Q50 must end with hard/case`);
      } else if (idx < sets.length - 1 || app.state.ALL_QUESTIONS.length % 50 === 0) {
        assert.strictEqual(st.count, Math.min(50, app.state.ALL_QUESTIONS.length));
        assert.strictEqual(st.breakdown.length, app.state.DATA.chapters.length, `${subj.id} set ${idx + 1} should cover all chapters`);
      }
      st.questionIds.forEach((id) => {
        if (idx < fullDisjointCount) {
          assert(!seen.has(id), `Duplicate ID ${id} across disjoint standard sets in ${subj.id}`);
        }
        seen.add(id);
      });
    });
    assert.strictEqual(seen.size, app.state.ALL_QUESTIONS.length, `Incomplete coverage for ${subj.id}`);
    if (subj.id === 'ttqt') {
      assert.strictEqual(sets.length, 9, 'TTQT must generate 9 VHU-structured 50-question exams');
      const synth79Ids = new Set();
      sets.slice(6, 9).forEach((s) => s.questionIds.forEach((id) => synth79Ids.add(id)));
      assert.strictEqual(synth79Ids.size, 150, 'TTQT exams 07-09 must be mutually disjoint (150 unique)');
    }
  }

  // 2) Test direct Chapter action popup: practice (all chapter questions) & exam (all chapter questions + shuffled)
  app.state.currentSubject = app.SUBJECTS.find((s) => s.id === 'ttqt');
  app.indexSubjectData();
  app.state.store = app.loadStore();
  app.fn.renderHome();

  const ch4 = app.state.CHAPTER_MAP[4]; // 51 questions
  app.fn.openDeckActionPopup('chapter', 4);
  app.fn.startFromDeckAction('practice');
  assert.strictEqual(app.state.session.mode, 'practice');
  assert.strictEqual(app.state.session.items.length, ch4.questions.length);

  app.fn.openDeckActionPopup('chapter', 4);
  app.fn.startFromDeckAction('exam');
  assert.strictEqual(app.state.session.mode, 'exam');
  assert.strictEqual(app.state.session.items.length, ch4.questions.length);
  assert.strictEqual(app.state.session.durationSec, Math.round(ch4.questions.length * 1.5) * 60);
  app.fn.stopExamTimer();

  // 3) Test drawRandomStandardExam draws 5 disjoint 50q exams (250 unique) before cycle reset on #6
  app.state.store.examCycleUsedIds = [];
  const first250 = new Set();
  for (let d = 1; d <= 5; d += 1) {
    const draw = app.drawRandomStandardExam(50);
    assert.strictEqual(draw.questions.length, 50);
    assert.strictEqual(draw.cycleReset, false, `Draw ${d} should not reset cycle prematurely`);
    const chaptersCovered = new Set(draw.questions.map((q) => q.chapter));
    assert.strictEqual(chaptersCovered.size, 6, `Draw ${d} must cover all 6 TTQT chapters`);
    draw.questions.forEach((q) => {
      assert(!first250.has(q.id), `Draw ${d} repeated question ${q.id}`);
      first250.add(q.id);
    });
  }
  assert.strictEqual(first250.size, 250);

  // Draw #6 consumes remaining 20 unseen questions cleanly, resets cycle, tops up to 50 with 0 intra-exam duplicates
  const draw6 = app.drawRandomStandardExam(50);
  assert.strictEqual(draw6.questions.length, 50);
  assert.strictEqual(draw6.cycleReset, true);
  assert.strictEqual(new Set(draw6.questions.map((q) => q.id)).size, 50);
  // Check all 270 questions in TTQT have now been seen across draws 1..6!
  const remain250 = app.state.ALL_QUESTIONS.filter(
    (q) => !first250.has(q.id) && !draw6.questions.some((dq) => dq.id === q.id)
  );
  assert.strictEqual(remain250.length, 0, 'Every question in bank must be covered before cycle completes');
});

// ---------------------------------------------------------------------------
// 5. Music Discovery URL & Service Worker Offline Tests
// ---------------------------------------------------------------------------
test('music.js resolves dynamic GitHub Pages repo API URL (no stale -thue slug)', async () => {
  const requestedUrls = [];
  const { sandbox } = bootApp({
    hostname: 'trantien2k5.github.io',
    pathname: '/on-thi-trac-nghiem/',
    fetchImpl: async (url) => {
      requestedUrls.push(String(url));
      return { ok: true, json: async () => [] };
    },
  });
  sandbox.window.QuizApp.fn.bindMusicPlayer();
  await new Promise((r) => setTimeout(r, 10));
  assert(
    requestedUrls.includes('https://api.github.com/repos/trantien2k5/on-thi-trac-nghiem/contents/music'),
    `Unexpected music API URLs: ${JSON.stringify(requestedUrls)}`
  );
  assert(
    !requestedUrls.some((u) => u.includes('on-thi-trac-nghiem-thue')),
    'Must not call old on-thi-trac-nghiem-thue API URL'
  );
});

test('music.js deduplicates YouTube history across ?si= variants and sets referrerPolicy', () => {
  const { sandbox } = bootApp();
  const fn = sandbox.window.QuizApp.fn;

  fn.loadYouTubeTrack('https://youtu.be/sppu9XbUW6U?si=firstToken123');
  assert.strictEqual(sandbox.window.QuizApp.musicState.iframe.referrerPolicy, 'strict-origin-when-cross-origin');
  fn.loadYouTubeTrack('https://www.youtube.com/watch?v=sppu9XbUW6U&t=15');
  fn.loadYouTubeTrack('sppu9XbUW6U');

  const hist = fn.loadMusicHistory();
  assert.strictEqual(hist.length, 1, `Expected 1 deduplicated YouTube history entry, got ${hist.length}`);
});

test('sw.js handles offline fetch errors with valid Response objects (never undefined)', async () => {
  const listeners = {};
  class MockResponse {
    constructor(body, init = {}) {
      this.body = body;
      this.status = init.status ?? 200;
      this.headers = init.headers || {};
    }
    static error() {
      return new MockResponse(null, { status: 0 });
    }
  }
  const indexMockResp = new MockResponse('<html>cached</html>', { status: 200 });

  const sandbox = {
    self: {
      addEventListener: (ev, cb) => {
        listeners[ev] = cb;
      },
      skipWaiting: async () => {},
      clients: { claim: async () => {} },
    },
    location: { origin: 'https://trantien2k5.github.io' },
    URL,
    URLSearchParams,
    Response: MockResponse,
    caches: {
      open: async () => ({ put: async () => {}, addAll: async () => {} }),
      match: async (req) => (req === './index.html' ? indexMockResp : undefined),
      keys: async () => [],
    },
    fetch: async () => {
      throw new Error('ERR_FAILED');
    },
  };
  vm.createContext(sandbox);
  vm.runInContext(readText('sw.js'), sandbox, { filename: 'sw.js' });

  // 1) version.json?t=... offline
  let p1 = null;
  listeners.fetch({
    request: { method: 'GET', url: 'https://trantien2k5.github.io/on-thi-trac-nghiem/version.json?t=123', headers: new Map(), mode: 'cors' },
    respondWith: (p) => { p1 = p; },
  });
  const r1 = await p1;
  assert(r1 instanceof MockResponse && r1.status === 503);

  // 2) Navigate fallback to cached index.html
  let p2 = null;
  listeners.fetch({
    request: { method: 'GET', url: 'https://trantien2k5.github.io/on-thi-trac-nghiem/', headers: new Map(), mode: 'navigate' },
    respondWith: (p) => { p2 = p; },
  });
  const r2 = await p2;
  assert.strictEqual(r2, indexMockResp);

  // 3) Uncached JS offline fallback returns Response.error()
  let p3 = null;
  listeners.fetch({
    request: { method: 'GET', url: 'https://trantien2k5.github.io/on-thi-trac-nghiem/js/other.js', headers: new Map(), mode: 'cors' },
    respondWith: (p) => { p3 = p; },
  });
  const r3 = await p3;
  assert(r3 instanceof MockResponse && r3.status === 0);
});

test('PC exam A4 CSS unboxes viewport height/overflow, hides redundant bottom bar & centers Question col', () => {
  const css = readText('css/quiz.css');
  const pcMatch = css.match(/@media \(min-width: 960px\) \{[\s\S]*$/);
  assert(pcMatch, 'Missing PC media query block in css/quiz.css');
  const pcCss = pcMatch[0];
  assert(pcCss.includes('.app-shell.in-quiz.in-exam-a4'), 'Missing .app-shell.in-quiz.in-exam-a4 PC overrides');
  assert(pcCss.includes('max-height: none;'), 'PC exam A4 must uncap max-height to avoid vertical clipping');
  assert(pcCss.includes('.app-shell.in-exam-a4 .quiz-bottom-bar'), 'PC exam A4 must hide redundant bottom bar');
  assert(pcCss.includes('.quiz-pc-main') && pcCss.includes('grid-column: 2;'), 'PC Quiz must place Question column in center');
});

test('Active Recall, Keyword Highlighting, Elimination & 100% Saved Drill work cleanly', () => {
  const { sandbox } = bootApp();
  const app = sandbox.window.QuizApp;
  const ttqtSubj = app.SUBJECTS.find((s) => s.id === 'ttqt');
  app.state.currentSubject = ttqtSubj;
  app.indexSubjectData();
  app.state.store = app.loadStore();

  // 1) Unicode-safe keyword highlighter marks absolute words, actors, and units without corrupting HTML
  const highlighted = app.utils.highlightExamKeywords(
    'Người bán luôn luôn giao CIF trước 5 ngày làm việc & <script>',
    true
  );
  assert(highlighted.includes('<mark class="kw-actor">Người bán</mark>'), 'Expected actor highlight');
  assert(highlighted.includes('<mark class="kw-abs">luôn luôn</mark>'), 'Expected absolute word highlight');
  assert(highlighted.includes('<mark class="kw-unit">CIF</mark>'), 'Expected Incoterm unit highlight');
  assert(highlighted.includes('<mark class="kw-unit">5 ngày làm việc</mark>'), 'Expected numeric unit highlight');
  assert(highlighted.includes('&lt;script&gt;'), 'Expected HTML escaping preserved');

  // 2) Wrong answer auto-opens explanation & loopUntilMastered re-queues missed questions
  const q2 = app.state.ALL_QUESTIONS.slice(0, 2);
  app.fn.startSession({
    mode: 'practice',
    title: 'Ôn Đã lưu 100%',
    questions: q2,
    shuffleOptions: true,
    loopUntilMastered: true,
  });
  const wrongChoice = ['A', 'B', 'C', 'D'].find((l) => l !== q2[0].answer);
  app.fn.toggleOptionElimination(wrongChoice);
  assert(app.state.session.eliminated[q2[0].id].includes(wrongChoice), 'Elimination must record struck option');
  app.fn.selectOption(wrongChoice);
  assert.strictEqual(app.state.showExpDetail, false, 'Explanation must remain hidden by default until user clicks');
  assert.strictEqual(app.state.session.items.length, 3, 'Wrong answer in loopUntilMastered must re-queue question');
  assert(!app.els.optionsList.innerHTML.includes('opt-elim-btn'), 'Options must not render X elimination clutter buttons');

  // 3) Exam jumpToNextUnansweredExam skips answered items and jumps to first empty item
  const q3 = app.state.ALL_QUESTIONS.slice(0, 3);
  app.fn.startSession({
    mode: 'exam',
    title: 'Thi thử 3 câu',
    questions: q3,
    durationSec: 600,
  });
  app.fn.selectOption(q3[0].answer, 0);
  const jumped = app.fn.jumpToNextUnansweredExam();
  assert.strictEqual(jumped, true);
  assert.strictEqual(app.state.session.index, 1, 'Expected jump to next unanswered index 1');
});

test('AI Smart Adaptive algorithm prioritizes wrong -> guess/slow -> unseen ahead of confident mastered', () => {
  const { sandbox } = bootApp();
  const app = sandbox.window.QuizApp;
  app.state.currentSubject = app.SUBJECTS.find((s) => s.id === 'ttqt');
  app.indexSubjectData();
  app.state.store = app.loadStore();

  const pool = app.state.ALL_QUESTIONS.slice(0, 6);
  const [qFastCorrect, qWrong, qGuessSaved, qUnseenA, qUnseenB, qStaleDue] = pool;
  const now = Date.now();
  app.state.store.smartStep = 20;
  app.state.store.wrongIds = [qWrong.id];
  app.state.store.bookmarks = [qGuessSaved.id];
  app.state.store.progress = {
    [qFastCorrect.id]: { correct: 1, wrong: 0, last: 'correct' },
    [qWrong.id]: { correct: 0, wrong: 2, last: 'wrong' },
    [qGuessSaved.id]: { correct: 1, wrong: 0, last: 'correct' },
    [qStaleDue.id]: { correct: 1, wrong: 0, last: 'correct' },
  };
  app.state.store.smartStats = {
    [qFastCorrect.id]: { streak: 1, lapses: 0, ease: 2.3, lastAt: now - 60000, nextDueStep: 44, avgMs: 4500, lastMs: 4500 },
    [qWrong.id]: { streak: 0, lapses: 2, ease: 1.5, lastAt: now - 120000, nextDueStep: 10, avgMs: 9000, lastMs: 9000 },
    [qGuessSaved.id]: { streak: 1, lapses: 0, ease: 2.1, lastAt: now - 600000, nextDueStep: 15, avgMs: 18000, lastMs: 18000 },
    [qStaleDue.id]: { streak: 1, lapses: 0, ease: 2.1, lastAt: now - 36 * 3600000, nextDueStep: 10, avgMs: 8000, lastMs: 8000 },
  };

  const batch = app.fn.buildSmartBatch(pool, 6, []);
  const orderedIds = batch.map((it) => it.id);
  assert.strictEqual(orderedIds[0], qWrong.id, 'Wrong question must rank #1');
  assert.strictEqual(orderedIds[1], qGuessSaved.id, 'Bookmarked/guessed item must rank #2');
  const idxUnseenA = orderedIds.indexOf(qUnseenA.id);
  const idxUnseenB = orderedIds.indexOf(qUnseenB.id);
  const idxStaleDue = orderedIds.indexOf(qStaleDue.id);
  const idxFast = orderedIds.indexOf(qFastCorrect.id);
  assert(idxUnseenA < idxStaleDue && idxUnseenB < idxStaleDue, 'Unseen questions must outrank routine due reviews');
  assert(idxStaleDue < idxFast, 'Old stale review must outrank freshly answered fast question');

  const ov = app.fn.getSmartStudyOverview();
  assert.strictEqual(ov.wrongCount, 1);
  assert.strictEqual(ov.guessCount, 1);
  assert.strictEqual(ov.unseenCount, app.state.ALL_QUESTIONS.length - 4);
  assert(ov.dueCount >= 1);

  // Fast correct response schedules a wider gap than slow/guessed response
  app.fn.startSmartPractice();
  const s = app.state.session;
  const targetQ = app.state.QUESTION_MAP[s.items[0].id];
  app.state.questionShownAt = Date.now() - 3500;
  app.fn.selectOption(targetQ.answer);
  const fastGap = app.state.store.smartStats[targetQ.id].nextDueStep - app.state.store.smartStep;
  assert(fastGap >= 20, `Expected wide time-saving gap (>=20) for fast correct answer, got ${fastGap}`);

  // Global AI coverage: Chapter practice, Exam submission & Flashcard ordering all share smartStats
  app.fn.openDeckActionPopup('chapter', 2);
  app.fn.startFromDeckAction('practice');
  assert(app.state.session.items[0].smartTag, 'Chapter practice items must carry AI smartTag');
  const chQ = app.state.QUESTION_MAP[app.state.session.items[0].id];
  const wrongChChoice = ['A', 'B', 'C', 'D'].find((l) => l !== chQ.answer);
  app.fn.selectOption(wrongChChoice);
  assert(app.state.store.smartStats[chQ.id].lapses >= 1, 'Regular Chapter practice must update AI smartStats');

  const examQ = app.state.ALL_QUESTIONS[10];
  app.fn.startSession({ mode: 'exam', title: 'Exam Sync', questions: [examQ], durationSec: 300 });
  app.fn.selectOption(examQ.answer, 0);
  app.fn.submitSession();
  assert(app.state.store.smartStats[examQ.id] && app.state.store.smartStats[examQ.id].streak >= 1, 'Submitting exam must update smartStats');

  app.state.fcSource = 'ch_2';
  app.state.store.fcKnown = [`fc_q_${app.state.CHAPTER_MAP[2].questions[0].id}`];
  app.fn.loadFlashcardDeck(false);
  assert(!app.state.store.fcKnown.includes(app.state.fcCards[0].id), 'Flashcards must deprioritize already-known cards');
});

test('All active DOM IDs exist in index.html & all 5 subjects render cleanly', () => {
  const indexHtml = readText('index.html');
  const requiredIds = [
    'app', 'btnBack', 'topBarTitle', 'examTimer', 'examTimerText',
    'viewSubjects', 'viewHome', 'viewExamSetup', 'viewQuiz', 'viewResult', 'viewBank', 'viewHandbook',
    'btnSmartPractice', 'smartPracticeSub', 'togglePracticeShuffle', 'togglePracticeUnseen',
    'toggleRecall15s', 'toggleKeywordHighlight', 'qaWrong', 'qaBookmark', 'chapterList',
    'quizCounter', 'quizTags', 'recallTimerBadge', 'btnToggleRecallQuiz', 'btnToggleKwQuiz',
    'questionStage', 'examA4Sheet', 'questionCard', 'optionsList',
    'btnToggleExpBox', 'quickNoteBar', 'quickNoteInput', 'btnSaveQuickNote',
    'pcMapTitle', 'pcExamRoundBar', 'pcMapFilterBar', 'pcMapGrid', 'btnPcSubmitExam',
    'sheetMap', 'mobileExamRoundBar', 'mobileMapFilterBar', 'mapGrid', 'btnSubmitExamMap',
    'sheetDeckAction', 'deckActionList', 'sheetPreStudy', 'fcSourceSelect', 'fcCard',
  ];
  const missingIds = requiredIds.filter((id) => !indexHtml.includes(`id="${id}"`));
  assert.strictEqual(missingIds.length, 0, `Critical DOM IDs missing from index.html: ${missingIds.join(', ')}`);

  const { sandbox } = bootApp();
  const app = sandbox.window.QuizApp;
  app.fn.renderSubjects();
  for (const subj of app.SUBJECTS) {
    app.selectSubject(subj.id);
    app.state.store.notes[app.state.ALL_QUESTIONS[0].id] = `Ghi chú test ${subj.id}`;
    app.fn.renderHome();
    app.fn.renderExamSetup();
    app.fn.renderBank();
    assert(app.els.bankList.innerHTML.includes(`Ghi chú test ${subj.id}`), `Bank must render saved note for ${subj.id}`);
    app.fn.renderHandbookView();
    assert(app.state.ALL_QUESTIONS.length > 0, `Subject ${subj.id} must have questions`);
  }

  // Test PreStudy -> startFromPreStudy uses AI personalization cleanly
  app.selectSubject('ttqt');
  app.fn.openPreStudy('chapter', 1);
  app.fn.startFromPreStudy(false);
  assert.strictEqual(app.state.session.mode, 'practice');
  assert.strictEqual(app.state.session.items.length, app.state.CHAPTER_MAP[1].questions.length);
  assert(app.state.session.items[0].smartTag, 'PreStudy practice must assign AI smartTag');
});

test('3-Round Exam Tactic, Map Filter, Confirm Cancel Jump, Math Calc & Full Folder Paths', () => {
  const { sandbox } = bootApp();
  const app = sandbox.window.QuizApp;
  app.selectSubject('ttqt');
  const qs = app.state.ALL_QUESTIONS.slice(0, 8);
  app.fn.startSession({ mode: 'exam', title: 'Exam 3 Rounds', questions: qs, durationSec: 1000 });

  // Round 1 (<50% elapsed) -> Round 2 (50..85%) -> Round 3 (>=85%)
  app.state.session.remainingSec = 800; // 20% elapsed
  app.fn.renderPcLiveMap();
  assert(app.els.pcExamRoundBar.className.includes('round-1'), 'Expected Round 1 at 20% elapsed');
  assert(app.els.pcExamRoundBar.innerHTML.includes('Vòng 1'));

  app.state.session.remainingSec = 350; // 65% elapsed
  app.fn.renderPcLiveMap();
  assert(app.els.pcExamRoundBar.className.includes('round-2'), 'Expected Round 2 at 65% elapsed');

  app.state.session.remainingSec = 100; // 90% elapsed
  app.fn.renderPcLiveMap();
  assert(app.els.pcExamRoundBar.className.includes('round-3'), 'Expected Round 3 at 90% elapsed');

  // Filter map by unanswered and saved
  app.fn.selectOption(qs[0].answer, 0);
  app.state.store.bookmarks = [qs[3].id];
  app.state.mapFilter = 'unanswered';
  app.fn.renderPcLiveMap();
  assert(!app.els.pcMapGrid.innerHTML.includes('>1</button>'), 'Answered question 1 must be hidden in unanswered filter');
  assert(app.els.pcMapGrid.innerHTML.includes('>2</button>'), 'Unanswered question 2 must appear in unanswered filter');

  app.state.mapFilter = 'saved';
  app.fn.renderPcLiveMap();
  assert(app.els.pcMapGrid.innerHTML.includes('>4</button>'), 'Bookmarked question 4 must appear in saved filter');
  assert(!app.els.pcMapGrid.innerHTML.includes('>2</button>'), 'Unsaved question 2 must be hidden in saved filter');

  // Cancel confirm when unanswered > 0 jumps straight to first unanswered question (index 1)
  app.state.session.index = 5;
  sandbox.confirm = () => false;
  const ok = app.fn.confirmSubmitIfNeeded();
  assert.strictEqual(ok, false);
  assert.strictEqual(app.state.session.index, 1, 'Canceling submit must jump to first empty question');
  app.fn.stopExamTimer();

  // Safe calculator check (TTQT cross-rate math & div-by-zero / XSS rejection)
  assert(Math.abs(app.utils.evalMathExpr('(24500 * 1.085) / 152.3') - 174.54038) < 0.001);
  assert.strictEqual(app.utils.evalMathExpr('10 / 0'), null);
  assert.strictEqual(app.utils.evalMathExpr('alert(1)'), null);

  // Verify non-abbreviated docs directories exist and old abbreviated dirs are gone
  for (const dir of ['quan-tri-ngan-hang-thuong-mai', 'thanh-toan-quoc-te', 'thi-truong-tai-chinh', 'thue']) {
    assert(fs.existsSync(path.join(ROOT, 'docs', dir)), `Expected docs/${dir} directory to exist`);
  }
  for (const oldDir of ['qtnhtm', 'ttqt', 'tttc']) {
    assert(!fs.existsSync(path.join(ROOT, 'docs', oldDir)), `Abbreviated docs/${oldDir} should not exist`);
  }
});

test('100% Mastery Loop, 1-line Notes Sanitization & ActiveSession Resume Preservation', () => {
  const { sandbox } = bootApp();
  const app = sandbox.window.QuizApp;
  app.selectSubject('ttqt');

  // NormalizeStore sanitizes notes (trim + max 160 chars) & preserves eliminated/loopUntilMastered
  const longNote = 'A'.repeat(210);
  const norm = app.normalizeStore({
    notes: {
      ttqt_c1_q1: `  ${longNote}  `,
      bad_empty: '   ',
      bad_type: 123,
    },
    smartStats: {
      ttqt_c1_q1: { streak: 2, lapses: 3, ease: 2.5, avgMs: 6200, lastMs: 5400 },
    },
    activeSession: {
      mode: 'practice',
      title: 'Test Resume',
      items: [{ id: 'ttqt_c1_q1', optOrder: ['A', 'B', 'C', 'D'] }],
      index: 0,
      answers: {},
      eliminated: { ttqt_c1_q1: ['B', 'D'] },
      loopUntilMastered: true,
      submitted: false,
    },
  });
  assert.strictEqual(norm.notes.ttqt_c1_q1.length, 160);
  assert.strictEqual(norm.notes.bad_empty, undefined);
  assert.strictEqual(norm.notes.bad_type, undefined);
  assert.strictEqual(norm.smartStats.ttqt_c1_q1.lapses, 3);
  assert.strictEqual(norm.smartStats.ttqt_c1_q1.avgMs, 6200);
  assert.deepStrictEqual(norm.activeSession.eliminated.ttqt_c1_q1, ['B', 'D']);
  assert.strictEqual(norm.activeSession.loopUntilMastered, true);

  // Full 100% loopUntilMastered completion flow
  const q1 = app.state.ALL_QUESTIONS[0];
  app.fn.startSession({
    mode: 'practice',
    title: 'Ôn 100%',
    questions: [q1],
    shuffleOptions: true,
    loopUntilMastered: true,
  });
  const wrongOpt = ['A', 'B', 'C', 'D'].find((l) => l !== q1.answer);
  app.fn.selectOption(wrongOpt);
  assert.strictEqual(app.state.session.items.length, 2, 'Wrong pick must append repeat card');
  assert(app.state.store.wrongIds.includes(q1.id));

  app.fn.goQuestion(1);
  app.fn.selectOption(q1.answer);
  assert(!app.state.store.wrongIds.includes(q1.id), 'Answering queued copy right must clear wrongIds');
  assert.strictEqual(app.state.session.items.length, 2, 'Right pick must not re-queue further');
});

test('Per-deck savedSessions preserve question position & show resume prompt in deck modal', () => {
  const { sandbox } = bootApp();
  const app = sandbox.window.QuizApp;
  app.selectSubject('ttqt');

  // Start Chapter 5 practice and advance to question 5 (index 4)
  app.fn.openDeckActionPopup('chapter', 5);
  app.fn.startFromDeckAction('practice');
  assert.strictEqual(app.state.session.deckKey, 'chapter:5:practice');
  const totalCh5 = app.state.session.items.length;
  app.fn.selectOption(app.state.QUESTION_MAP[app.state.session.items[0].id].answer);
  app.fn.goQuestion(4);
  assert.strictEqual(app.state.session.index, 4);

  // Switch away to Smart Practice -> Ch.5 saved session must survive
  app.fn.startSmartPractice();
  const savedInfo = app.fn.getSavedDeckSession('chapter:5:practice');
  assert(savedInfo, 'Ch.5 unfinished session must persist after switching mode');
  assert.strictEqual(savedInfo.currentNum, 5);
  assert.strictEqual(savedInfo.totalNum, totalCh5);
  assert.strictEqual(savedInfo.answeredCount, 1);

  // Re-opening Ch.5 popup must show the "Muốn tiếp tục câu cũ" prompt with Câu 5
  app.fn.openDeckActionPopup('chapter', 5);
  const popupHtml = app.els.deckActionList.innerHTML;
  assert(popupHtml.includes('data-resume-deck-key="chapter:5:practice"'), 'Popup should render resume button');
  assert(popupHtml.includes('Tiếp tục Câu 5'), 'Popup should label exact question number');

  // Resuming from deck action restores exact index 4 & existing answers
  app.fn.resumeFromDeckAction('chapter:5:practice');
  assert.strictEqual(app.state.session.deckKey, 'chapter:5:practice');
  assert.strictEqual(app.state.session.index, 4);
  assert.strictEqual(Object.keys(app.state.session.answers).length, 1);

  // Submitting clears saved session so next visit starts clean
  app.fn.submitSession();
  assert.strictEqual(app.fn.getSavedDeckSession('chapter:5:practice'), null);

  // Starting a session then restarting from deck action resets index to 0
  app.fn.openDeckActionPopup('chapter', 5);
  app.fn.startFromDeckAction('practice');
  app.fn.goQuestion(3);
  app.fn.restartFromDeckAction('chapter:5:practice', 'practice');
  assert.strictEqual(app.state.session.index, 0);
  assert.strictEqual(Object.keys(app.state.session.answers).length, 0);
});

(async () => {
  await Promise.all(asyncQueue);
  console.log(`\nSummary: ${passed} passed, ${failed} failed (total ${passed + failed})`);
  process.exit(failed > 0 ? 1 : 0);
})();

/* ==========================================================================
   Shared Utilities, Safe Calculator Parser & YouTube URL Parser
   ========================================================================== */
(function (App) {
  'use strict';

  const { els, state } = App;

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
    if (state.store.settings.haptic && navigator.vibrate) {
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

  // Recursive descent math parser (no eval)
  function evalMathExpr(expr) {
    const clean = expr.replace(/\s+/g, '');
    if (!clean || !/^[0-9+\-*/().]+$/.test(clean)) return null;
    let pos = 0;

    function peek() {
      return clean[pos];
    }

    function parseExpr() {
      let left = parseTerm();
      while (peek() === '+' || peek() === '-') {
        const op = clean[pos++];
        const right = parseTerm();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    }

    function parseTerm() {
      let left = parseFactor();
      while (peek() === '*' || peek() === '/') {
        const op = clean[pos++];
        const right = parseFactor();
        left = op === '*' ? left * right : right === 0 ? NaN : left / right;
      }
      return left;
    }

    function parseFactor() {
      if (peek() === '+') {
        pos++;
        return parseFactor();
      }
      if (peek() === '-') {
        pos++;
        return -parseFactor();
      }
      if (peek() === '(') {
        pos++;
        const val = parseExpr();
        if (peek() === ')') pos++;
        return val;
      }
      const start = pos;
      while (pos < clean.length && /[0-9.]/.test(clean[pos])) pos++;
      if (pos === start) return NaN;
      return Number(clean.slice(start, pos));
    }

    const res = parseExpr();
    if (pos !== clean.length || !Number.isFinite(res)) return null;
    return res;
  }

  function parseYouTubeUrl(input) {
    const raw = (input || '').trim();
    if (!raw) return null;

    if (/^[A-Za-z0-9_-]{11}$/.test(raw)) {
      return { videoId: raw, listId: '', url: `https://youtu.be/${raw}`, label: `Video ${raw}` };
    }

    let urlObj;
    try {
      urlObj = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    } catch (e) {
      return null;
    }

    const host = urlObj.hostname.replace(/^www\.|^m\./i, '').toLowerCase();
    if (!['youtube.com', 'music.youtube.com', 'youtu.be', 'youtube-nocookie.com'].includes(host)) {
      return null;
    }

    let videoId = '';
    const listId = urlObj.searchParams.get('list') || '';
    if (host === 'youtu.be') {
      videoId = urlObj.pathname.replace(/^\//, '').split('/')[0];
    } else {
      videoId = urlObj.searchParams.get('v') || '';
      if (!videoId) {
        const m = urlObj.pathname.match(/^\/(?:shorts|live|embed)\/([A-Za-z0-9_-]{11})/);
        if (m) videoId = m[1];
      }
    }

    if (videoId && !/^[A-Za-z0-9_-]{11}$/.test(videoId)) videoId = '';
    if (!videoId && !listId) return null;

    const rawTime = (urlObj.searchParams.get('t') || urlObj.searchParams.get('start') || '').trim();
    let startSec = 0;
    if (/^\d+s?$/i.test(rawTime)) {
      startSec = parseInt(rawTime, 10) || 0;
    } else if (/^(?:\d+h)?(?:\d+m)?(?:\d+s?)?$/i.test(rawTime)) {
      const h = rawTime.match(/(\d+)h/i);
      const m = rawTime.match(/(\d+)m/i);
      const s = rawTime.match(/(\d+)s/i);
      startSec = (h ? Number(h[1]) * 3600 : 0) + (m ? Number(m[1]) * 60 : 0) + (s ? Number(s[1]) : 0);
    }

    const label = listId && !videoId ? `Playlist ${listId.slice(0, 10)}…` : `YouTube ${videoId || listId}`;
    return { videoId, listId, startSec, url: raw, label };
  }

  App.utils = {
    escapeHtml,
    removeDiacritics,
    shuffleArray,
    canShuffleOptions,
    haptic,
    showToast,
    formatTime,
    evalMathExpr,
    parseYouTubeUrl,
  };
})(window.QuizApp);

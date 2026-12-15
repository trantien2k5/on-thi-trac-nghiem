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

  const KW_NEG_WORDS = new Set([
    'KHÔNG ĐÚNG',
    'KHÔNG ĐƯỢC',
    'KHÔNG',
    'SAI',
    'ĐÚNG NHẤT',
    'ĐÚNG',
    'NGOẠI TRỪ',
    'DUY NHẤT',
    'BẮT BUỘC',
    'CHỈ',
    'TRỪ',
  ]);
  const KW_TOKEN_RE =
    /(KHÔNG ĐÚNG|KHÔNG ĐƯỢC|KHÔNG|SAI|ĐÚNG NHẤT|ĐÚNG|NGOẠI TRỪ|DUY NHẤT|BẮT BUỘC|CHỈ|TRỪ)(?=$|[\s.,:;?!"')/])|(luôn luôn|tất cả|mọi trường hợp|không bao giờ|hoàn toàn miễn trách|mọi rủi ro|bất kỳ lúc nào|trong mọi|tuyệt đối|tự động)(?=$|[\s.,:;?!"')/])|(người bán|người mua|nhà xuất khẩu|nhà nhập khẩu|ngân hàng phát hành|ngân hàng thông báo|ngân hàng xác nhận|ngân hàng chuyển chứng từ|ngân hàng thu hộ|người ký phát|người bị ký phát|người hưởng lợi|Issuing Bank|Advising Bank|Confirming Bank|Beneficiary|Applicant|Drawee|Drawer)(?=$|[\s.,:;?!"')/])|(\d+(?:[.,]\d+)?\s*(?:ngày làm việc|ngày lịch|ngày|tháng|năm|%|USD|EUR|GBP|JPY|VND|banking days?|calendar days?)|\b(?:CIF|CIP|FOB|FCA|DAP|DDP|EXW|CFR|DPU|D\/P|D\/A|T\/T|M\/T|CAD|L\/C|UCP\s*600|ISBP\s*821|eUCP(?:\s*2\.1)?|URR\s*725|URC\s*522|ISP\s*98|ULB\s*1930|BEA\s*1882|CCCN\s*2005|Geneva\s*1931)\b)/gi;

  function highlightExamKeywords(str, highlightTraps = false) {
    const raw = String(str || '');
    if (!raw) return '';
    KW_TOKEN_RE.lastIndex = 0;
    let out = '';
    let lastIdx = 0;
    let match;
    while ((match = KW_TOKEN_RE.exec(raw)) !== null) {
      if (match.index > lastIdx) {
        out += escapeHtml(raw.slice(lastIdx, match.index));
      }
      const token = match[0];
      const safeTok = escapeHtml(token);
      if (match[1] && KW_NEG_WORDS.has(token)) {
        out += `<strong>${safeTok}</strong>`;
      } else if (highlightTraps && match[2]) {
        out += `<mark class="kw-abs">${safeTok}</mark>`;
      } else if (highlightTraps && match[3]) {
        out += `<mark class="kw-actor">${safeTok}</mark>`;
      } else if (highlightTraps && match[4]) {
        out += `<mark class="kw-unit">${safeTok}</mark>`;
      } else {
        out += safeTok;
      }
      lastIdx = KW_TOKEN_RE.lastIndex;
    }
    if (lastIdx < raw.length) {
      out += escapeHtml(raw.slice(lastIdx));
    }
    return out;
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
    highlightExamKeywords,
  };
})(window.QuizApp);

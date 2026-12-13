/* ==========================================================================
   Media Dock Controller (Local MP3 Auto-Discovery + YouTube Video/Music)
   ========================================================================== */
(function (App) {
  'use strict';

  const { els, utils } = App;
  const MUSIC_HIST_KEY = 'quiz_yt_music_history_v1';
  const AUDIO_EXT_RE = /\.(mp3|m4a|ogg|wav|flac|aac)$/i;

  const DEFAULT_LOCAL_TRACKS = [
    {
      id: 'study-1h',
      icon: '🎧',
      tone: 'study',
      title: 'Nhạc Tập Trung 1H (Học Bài)',
      sub: 'Lo-fi tập trung • Không quảng cáo',
      file: 'HỌC BÀI TRONG 1H VỚI NHẠC TẬP TRUNG -- MÌNH HỌC, BẠN CÙNG HỌC.mp3',
    },
    {
      id: 'drill-2026',
      icon: '🔥',
      tone: 'energy',
      title: 'Tổng Hợp Nhạc Drill TikTok 2026',
      sub: 'Thành Đô, Như Một Người Dưng, Anh Vội Quên',
      file: 'TỔNG HỢP NHẠC DRILL TIKTOK TRIỆU VIEW 2026- Thành Đô, Như Một Người Dưng, Anh Vội Quên.mp3',
    },
  ];

  let localTracks = DEFAULT_LOCAL_TRACKS.slice();

  const musicState = {
    open: false,
    loaded: false,
    source: null, // 'local' | 'youtube'
    setupTab: 'local', // 'local' | 'youtube'
    activeLocalId: '',
    playing: false,
    muted: false,
    audioOnly: false,
    formOpen: true,
    activeTitle: '',
    iframe: null,
  };

  function isPlaceholderLabel(label) {
    return /^(YouTube|Video|Playlist)\s+/i.test(String(label || '').trim());
  }

  function getYouTubeKey(urlOrParsed) {
    const parsed =
      urlOrParsed && typeof urlOrParsed === 'object'
        ? urlOrParsed
        : utils.parseYouTubeUrl(String(urlOrParsed || ''));
    if (!parsed) return String(urlOrParsed || '').trim();
    return `${parsed.videoId || ''}|${parsed.listId || ''}`;
  }

  function formatTrackTitleFromFile(filename) {
    return filename
      .replace(AUDIO_EXT_RE, '')
      .replace(/\s*--\s*/g, ' — ')
      .replace(/[_]+/g, ' ')
      .trim();
  }

  function mergeDiscoveredFiles(fileNames) {
    const knownFiles = new Set(localTracks.map((t) => t.file));
    let added = false;
    fileNames.forEach((file) => {
      if (!AUDIO_EXT_RE.test(file) || knownFiles.has(file)) return;
      knownFiles.add(file);
      localTracks.push({
        id: 'auto-' + file,
        icon: '🎵',
        tone: 'extra',
        title: formatTrackTitleFromFile(file),
        sub: 'Nhạc trong thư mục music • Không quảng cáo',
        file,
      });
      added = true;
    });
    if (added) renderLocalTracks();
  }

  async function discoverLocalTracks() {
    try {
      const host = location.hostname;
      if (host.endsWith('github.io')) {
        const owner = host.split('.')[0] || 'trantien2k5';
        const repo = location.pathname.split('/').filter(Boolean)[0] || 'on-thi-trac-nghiem';
        const res = await fetch(
          `https://api.github.com/repos/${owner}/${repo}/contents/music`
        );
        if (!res.ok) return;
        const items = await res.json();
        if (Array.isArray(items)) {
          mergeDiscoveredFiles(
            items.filter((i) => i && i.type === 'file' && i.name).map((i) => i.name)
          );
        }
        return;
      }

      const res = await fetch('./music/');
      if (!res.ok) return;
      const ctype = res.headers.get('content-type') || '';
      if (!ctype.includes('html')) return;
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const found = [];
      doc.querySelectorAll('a[href]').forEach((a) => {
        const rawHref = a.getAttribute('href') || '';
        const clean = decodeURIComponent(rawHref.split('?')[0].split('#')[0]);
        const base = clean.replace(/\/+$/, '').split('/').pop();
        if (base && AUDIO_EXT_RE.test(base)) found.push(base);
      });
      mergeDiscoveredFiles(found);
    } catch (e) {}
  }

  async function fetchYouTubeTitle(parsed) {
    const canonicalUrl = parsed.videoId
      ? `https://www.youtube.com/watch?v=${parsed.videoId}`
      : `https://www.youtube.com/playlist?list=${parsed.listId}`;
    const endpoints = [
      `https://www.youtube.com/oembed?url=${encodeURIComponent(canonicalUrl)}&format=json`,
      `https://noembed.com/embed?url=${encodeURIComponent(canonicalUrl)}`,
    ];
    for (const ep of endpoints) {
      try {
        const res = await fetch(ep);
        if (!res.ok) continue;
        const data = await res.json();
        const title = data && typeof data.title === 'string' ? data.title.trim() : '';
        if (title) return title;
      } catch (e) {}
    }
    return '';
  }

  function updateHistoryLabel(url, title) {
    if (!title) return;
    const targetKey = getYouTubeKey(url);
    const hist = loadMusicHistory();
    let changed = false;
    hist.forEach((item) => {
      if ((item.url === url || (targetKey && getYouTubeKey(item.url) === targetKey)) && item.label !== title) {
        item.label = title;
        changed = true;
      }
    });
    if (changed) {
      saveMusicHistory(hist);
      renderMusicHistory();
    }
  }

  function backfillHistoryTitles() {
    const hist = loadMusicHistory();
    hist.forEach((item) => {
      if (!isPlaceholderLabel(item.label)) return;
      const parsed = utils.parseYouTubeUrl(item.url);
      if (!parsed) return;
      fetchYouTubeTitle(parsed).then((title) => {
        if (title) updateHistoryLabel(item.url, title);
      });
    });
  }

  function loadMusicHistory() {
    try {
      const raw = App.storage.get(MUSIC_HIST_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(arr)) return [];
      const seen = new Set();
      const deduped = [];
      arr.forEach((it) => {
        if (!it || typeof it.url !== 'string' || typeof it.label !== 'string') return;
        const key = getYouTubeKey(it.url);
        if (seen.has(key)) return;
        seen.add(key);
        deduped.push(it);
      });
      return deduped.slice(0, 4);
    } catch (e) {
      return [];
    }
  }

  function saveMusicHistory(list) {
    App.storage.set(MUSIC_HIST_KEY, JSON.stringify(list.slice(0, 4)));
  }

  function sendYouTubeCmd(func) {
    if (!musicState.iframe || !musicState.iframe.contentWindow) return;
    try {
      musicState.iframe.contentWindow.postMessage(
        JSON.stringify({ event: 'command', func, args: [] }),
        '*'
      );
    } catch (e) {}
  }

  function clearYouTubeIframe() {
    if (els.musicIframeWrap) els.musicIframeWrap.innerHTML = '';
    musicState.iframe = null;
  }

  function clearLocalAudio() {
    if (els.localAudioPlayer) {
      try {
        els.localAudioPlayer.pause();
        els.localAudioPlayer.removeAttribute('src');
        els.localAudioPlayer.load();
      } catch (e) {}
    }
    musicState.activeLocalId = '';
  }

  function renderLocalTracks() {
    if (!els.localTrackList) return;
    els.localTrackList.innerHTML = localTracks
      .map((t) => {
        const active = musicState.source === 'local' && musicState.activeLocalId === t.id;
        return `
          <button type="button" class="local-track-btn ${active ? 'active' : ''}" data-local-track="${utils.escapeHtml(t.id)}">
            <span class="local-track-icon tone-${utils.escapeHtml(t.tone || 'extra')}">${t.icon}</span>
            <span class="local-track-info">
              <strong>${utils.escapeHtml(t.title)}</strong>
              <span>${utils.escapeHtml(t.sub)}</span>
            </span>
            <span class="local-track-play">${active ? (musicState.playing ? '🔊 Đang phát' : '⏸ Tạm dừng') : '▶ Phát'}</span>
          </button>
        `;
      })
      .join('');
  }

  function setSetupTab(tab) {
    musicState.setupTab = tab === 'youtube' ? 'youtube' : 'local';
    syncMusicUi();
    if (musicState.setupTab === 'youtube' && musicState.open && els.musicUrlInput) {
      setTimeout(() => els.musicUrlInput.focus(), 40);
    }
  }

  function syncMusicUi() {
    if (!els.musicPanel) return;
    const isUnloaded = !musicState.open && !musicState.loaded;
    const isMinimized = !musicState.open && musicState.loaded;
    const isLocal = musicState.loaded && musicState.source === 'local';
    const isYouTube = musicState.loaded && musicState.source === 'youtube';
    const showSetup = !musicState.loaded || musicState.formOpen;
    const isYtTab = musicState.setupTab === 'youtube';

    els.musicPanel.classList.toggle('is-unloaded', isUnloaded);
    els.musicPanel.classList.toggle('is-open', musicState.open);
    els.musicPanel.classList.toggle('is-minimized', isMinimized);
    els.musicPanel.classList.toggle('has-video', isYouTube && !musicState.audioOnly);
    els.musicPanel.classList.toggle('is-local', isLocal);

    if (els.appShell) {
      els.appShell.classList.toggle('has-media-dock', musicState.open);
    }

    if (els.btnMusic) els.btnMusic.classList.toggle('music-on', musicState.loaded || musicState.open);
    if (els.btnMusicMute) {
      els.btnMusicMute.classList.toggle('hidden', !musicState.loaded || musicState.open);
      els.btnMusicMute.classList.toggle('is-muted', musicState.muted);
      const volOn = els.btnMusicMute.querySelector('.icon-vol-on');
      const volOff = els.btnMusicMute.querySelector('.icon-vol-off');
      if (volOn) volOn.classList.toggle('hidden', musicState.muted);
      if (volOff) volOff.classList.toggle('hidden', !musicState.muted);
    }

    if (els.musicHeadTitle) {
      if (isLocal) {
        els.musicHeadTitle.textContent = '🎧 Nhạc nền có sẵn';
      } else if (isYouTube) {
        els.musicHeadTitle.textContent = musicState.activeTitle
          ? `🎬 ${musicState.activeTitle}`
          : '🎬 Đang phát YouTube';
      } else {
        els.musicHeadTitle.textContent = '🎵 Nhạc & Phim thư giãn';
      }
    }

    if (els.btnMusicToggleForm) {
      els.btnMusicToggleForm.classList.toggle('hidden', !musicState.loaded);
      els.btnMusicToggleForm.textContent = musicState.formOpen ? '▲ Thu gọn' : '🔄 Đổi bài';
    }
    if (els.btnMusicMinimize) els.btnMusicMinimize.classList.toggle('hidden', !musicState.loaded);
    if (els.btnMusicStop) els.btnMusicStop.classList.toggle('hidden', !musicState.loaded);
    if (els.btnMusicCloseEmpty) els.btnMusicCloseEmpty.classList.toggle('hidden', musicState.loaded);

    if (els.musicTabLocal) {
      els.musicTabLocal.classList.toggle('active', !isYtTab);
      els.musicTabLocal.setAttribute('aria-selected', String(!isYtTab));
    }
    if (els.musicTabYoutube) {
      els.musicTabYoutube.classList.toggle('active', isYtTab);
      els.musicTabYoutube.setAttribute('aria-selected', String(isYtTab));
    }
    if (els.musicPaneLocal) els.musicPaneLocal.classList.toggle('hidden', isYtTab);
    if (els.musicPaneYoutube) els.musicPaneYoutube.classList.toggle('hidden', !isYtTab);

    if (els.localAudioWrap) els.localAudioWrap.classList.toggle('hidden', !isLocal);
    if (els.musicSetup) els.musicSetup.classList.toggle('hidden', !showSetup);
    if (els.musicControls) {
      els.musicControls.classList.toggle('hidden', !musicState.loaded);
      els.musicControls.classList.toggle('is-local', isLocal);
    }
    if (els.musicIframeWrap) {
      els.musicIframeWrap.classList.toggle('hidden', !isYouTube);
      els.musicIframeWrap.classList.toggle('is-audio-only', musicState.audioOnly);
    }
    if (els.btnMusicTogglePlay) {
      els.btnMusicTogglePlay.textContent = musicState.playing ? '⏸ Tạm dừng' : '▶ Phát tiếp';
      els.btnMusicTogglePlay.classList.toggle('is-paused', !musicState.playing);
    }
    if (els.btnMusicPanelMute) {
      els.btnMusicPanelMute.textContent = musicState.muted ? '🔊 Bật tiếng' : '🔇 Tắt tiếng';
      els.btnMusicPanelMute.classList.toggle('is-muted', musicState.muted);
    }
    if (els.btnMusicToggleVideo) {
      els.btnMusicToggleVideo.classList.toggle('hidden', !isYouTube);
      els.btnMusicToggleVideo.classList.toggle('is-active', musicState.audioOnly);
      els.btnMusicToggleVideo.textContent = musicState.audioOnly ? '🎬 Hiện hình' : '👁️ Ẩn hình';
    }

    renderLocalTracks();
  }

  function setMusicPanelOpen(open) {
    musicState.open = open;
    if (open && !musicState.loaded) {
      musicState.formOpen = true;
    }
    syncMusicUi();
  }

  function toggleMusicMute() {
    if (!musicState.loaded) return;
    musicState.muted = !musicState.muted;
    if (musicState.source === 'local' && els.localAudioPlayer) {
      els.localAudioPlayer.muted = musicState.muted;
    } else if (musicState.source === 'youtube') {
      sendYouTubeCmd(musicState.muted ? 'mute' : 'unMute');
    }
    syncMusicUi();
    utils.showToast(musicState.muted ? '🔇 Đã tắt tiếng nhạc' : '🔊 Đã bật lại tiếng', 1300);
  }

  function renderMusicHistory() {
    if (!els.musicHistory) return;
    const hist = loadMusicHistory();
    if (!hist.length) {
      els.musicHistory.classList.add('hidden');
      els.musicHistory.innerHTML = '';
      return;
    }
    els.musicHistory.classList.remove('hidden');
    els.musicHistory.innerHTML = hist
      .map(
        (item, idx) => `
          <span class="music-hist-chip">
            <button type="button" data-play-hist="${idx}" title="${utils.escapeHtml(item.label + ' — ' + item.url)}">
              <span class="hist-play-dot">▶</span>
              <span class="hist-label-txt">${utils.escapeHtml(item.label)}</span>
            </button>
            <button type="button" class="music-hist-del" data-del-hist="${idx}" aria-label="Xóa">✕</button>
          </span>
        `
      )
      .join('');
  }

  function loadLocalTrack(trackId) {
    const track = localTracks.find((t) => t.id === trackId);
    if (!track || !els.localAudioPlayer) return;

    clearYouTubeIframe();

    const encodedSrc = `./music/${encodeURIComponent(track.file)}`;
    if (els.localAudioPlayer.getAttribute('src') !== encodedSrc) {
      els.localAudioPlayer.src = encodedSrc;
    }
    els.localAudioPlayer.muted = false;
    els.localAudioPlayer.loop = true;

    musicState.open = true;
    musicState.loaded = true;
    musicState.source = 'local';
    musicState.setupTab = 'local';
    musicState.activeLocalId = track.id;
    musicState.muted = false;
    musicState.audioOnly = false;
    musicState.formOpen = false;
    musicState.playing = true;
    musicState.activeTitle = '';

    if (els.localAudioTitle) {
      els.localAudioTitle.textContent = `${track.icon} ${track.title}`;
    }

    const playPromise = els.localAudioPlayer.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        musicState.playing = false;
        syncMusicUi();
        utils.showToast('Bấm nút ▶ trên thanh nhạc để bắt đầu phát nhé!', 2000);
      });
    }

    syncMusicUi();
  }

  function loadYouTubeTrack(rawUrl) {
    const parsed = utils.parseYouTubeUrl(rawUrl);
    if (!parsed) {
      utils.showToast('Link YouTube chưa hợp lệ! Hãy dán link youtube.com hoặc youtu.be.');
      return;
    }

    clearLocalAudio();

    const params = new URLSearchParams({
      autoplay: '1',
      controls: '1',
      fs: '1',
      rel: '0',
      enablejsapi: '1',
      playsinline: '1',
    });
    if (parsed.startSec > 0) {
      params.set('start', String(parsed.startSec));
    }
    if (/^https?:$/i.test(location.protocol)) {
      params.set('origin', location.origin);
    }

    let embedPath = '';
    if (parsed.videoId && parsed.listId) {
      embedPath = parsed.videoId;
      params.set('list', parsed.listId);
    } else if (parsed.listId) {
      embedPath = 'videoseries';
      params.set('list', parsed.listId);
    } else {
      embedPath = parsed.videoId;
      params.set('loop', '1');
      params.set('playlist', parsed.videoId);
    }

    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${embedPath}?${params.toString()}`;
    iframe.title = 'YouTube Player';
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    iframe.allowFullscreen = true;
    iframe.addEventListener('load', () => {
      try {
        iframe.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1 }), '*');
      } catch (e) {}
    });

    els.musicIframeWrap.innerHTML = '';
    els.musicIframeWrap.appendChild(iframe);

    const targetKey = getYouTubeKey(parsed);
    const currentHist = loadMusicHistory();
    const existing = currentHist.find((h) => getYouTubeKey(h.url) === targetKey);
    const initialLabel = existing && !isPlaceholderLabel(existing.label) ? existing.label : parsed.label;

    musicState.iframe = iframe;
    musicState.open = true;
    musicState.loaded = true;
    musicState.source = 'youtube';
    musicState.setupTab = 'youtube';
    musicState.playing = true;
    musicState.muted = false;
    musicState.audioOnly = false;
    musicState.formOpen = false;
    musicState.activeTitle = isPlaceholderLabel(initialLabel) ? '' : initialLabel;
    els.musicUrlInput.value = parsed.url;

    const hist = currentHist.filter((h) => getYouTubeKey(h.url) !== targetKey);
    hist.unshift({ url: parsed.url, label: initialLabel });
    saveMusicHistory(hist);
    renderMusicHistory();
    syncMusicUi();

    if (isPlaceholderLabel(initialLabel)) {
      fetchYouTubeTitle(parsed).then((title) => {
        if (!title) return;
        updateHistoryLabel(parsed.url, title);
        if (musicState.source === 'youtube' && musicState.iframe === iframe) {
          musicState.activeTitle = title;
          syncMusicUi();
        }
      });
    }
  }

  function stopMusicPlayer() {
    clearYouTubeIframe();
    clearLocalAudio();
    musicState.loaded = false;
    musicState.source = null;
    musicState.playing = false;
    musicState.muted = false;
    musicState.audioOnly = false;
    musicState.formOpen = true;
    musicState.activeTitle = '';
    musicState.open = false;
    syncMusicUi();
  }

  let ytListenerBound = false;

  function bindMusicPlayer() {
    if (!els.btnMusic || !els.musicPanel) return;
    if (!ytListenerBound && typeof window.addEventListener === 'function') {
      ytListenerBound = true;
      window.addEventListener('message', (e) => {
        if (!e || !e.origin || !/youtube(-nocookie)?\.com$/i.test(e.origin) || typeof e.data !== 'string') return;
        try {
          const msg = JSON.parse(e.data);
          if (msg && msg.event === 'onError' && [101, 150, 153].includes(Number(msg.info))) {
            musicState.playing = false;
            syncMusicUi();
            utils.showToast('Chủ kênh đã tắt phát nhúng trên web ngoài — hãy bấm "Xem trên YouTube" hoặc đổi bài/Nhạc có sẵn.', 3500);
          }
        } catch (err) {}
      });
    }
    renderLocalTracks();
    renderMusicHistory();
    backfillHistoryTitles();
    discoverLocalTracks();
    syncMusicUi();

    els.btnMusic.addEventListener('click', () => setMusicPanelOpen(!musicState.open));
    if (els.btnMusicMute) els.btnMusicMute.addEventListener('click', toggleMusicMute);
    if (els.btnMusicMinimize) els.btnMusicMinimize.addEventListener('click', () => setMusicPanelOpen(false));
    if (els.btnMusicCloseEmpty) els.btnMusicCloseEmpty.addEventListener('click', () => setMusicPanelOpen(false));
    if (els.btnMusicStop) els.btnMusicStop.addEventListener('click', stopMusicPlayer);

    if (els.musicTabLocal) els.musicTabLocal.addEventListener('click', () => setSetupTab('local'));
    if (els.musicTabYoutube) els.musicTabYoutube.addEventListener('click', () => setSetupTab('youtube'));

    if (els.btnMusicToggleForm) {
      els.btnMusicToggleForm.addEventListener('click', () => {
        musicState.formOpen = !musicState.formOpen;
        if (musicState.formOpen && musicState.source) {
          musicState.setupTab = musicState.source;
        }
        syncMusicUi();
      });
    }

    if (els.localTrackList) {
      els.localTrackList.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-local-track]');
        if (!btn) return;
        const id = btn.dataset.localTrack;
        if (musicState.source === 'local' && musicState.activeLocalId === id && els.localAudioPlayer) {
          if (els.localAudioPlayer.paused) {
            els.localAudioPlayer.play().catch(() => {});
          } else {
            els.localAudioPlayer.pause();
          }
          musicState.formOpen = false;
          syncMusicUi();
          return;
        }
        loadLocalTrack(id);
      });
    }

    if (els.localAudioPlayer) {
      els.localAudioPlayer.addEventListener('play', () => {
        if (musicState.source === 'local') {
          musicState.playing = true;
          syncMusicUi();
        }
      });
      els.localAudioPlayer.addEventListener('pause', () => {
        if (musicState.source === 'local') {
          musicState.playing = false;
          syncMusicUi();
        }
      });
      els.localAudioPlayer.addEventListener('volumechange', () => {
        if (musicState.source === 'local') {
          musicState.muted = els.localAudioPlayer.muted || els.localAudioPlayer.volume === 0;
          syncMusicUi();
        }
      });
      els.localAudioPlayer.addEventListener('error', () => {
        if (musicState.source === 'local') {
          utils.showToast('Không tải được file nhạc trong thư mục music/.', 2500);
        }
      });
    }

    if (els.musicUrlForm) {
      els.musicUrlForm.addEventListener('submit', (e) => {
        e.preventDefault();
        loadYouTubeTrack(els.musicUrlInput.value);
      });
    }

    if (els.musicUrlInput) {
      els.musicUrlInput.addEventListener('paste', () => {
        setTimeout(() => {
          const val = els.musicUrlInput.value.trim();
          if (utils.parseYouTubeUrl(val)) {
            loadYouTubeTrack(val);
          }
        }, 25);
      });
    }

    if (els.btnMusicTogglePlay) {
      els.btnMusicTogglePlay.addEventListener('click', () => {
        if (!musicState.loaded) return;
        if (musicState.source === 'local' && els.localAudioPlayer) {
          if (els.localAudioPlayer.paused) {
            els.localAudioPlayer.play().catch(() => {});
            musicState.playing = true;
          } else {
            els.localAudioPlayer.pause();
            musicState.playing = false;
          }
        } else {
          musicState.playing = !musicState.playing;
          sendYouTubeCmd(musicState.playing ? 'playVideo' : 'pauseVideo');
        }
        syncMusicUi();
      });
    }
    if (els.btnMusicPanelMute) els.btnMusicPanelMute.addEventListener('click', toggleMusicMute);
    if (els.btnMusicToggleVideo) {
      els.btnMusicToggleVideo.addEventListener('click', () => {
        if (musicState.source !== 'youtube') return;
        musicState.audioOnly = !musicState.audioOnly;
        syncMusicUi();
      });
    }
    if (els.musicHistory) {
      els.musicHistory.addEventListener('click', (e) => {
        const playBtn = e.target.closest('[data-play-hist]');
        if (playBtn) {
          const item = loadMusicHistory()[Number(playBtn.dataset.playHist)];
          if (item) loadYouTubeTrack(item.url);
          return;
        }
        const delBtn = e.target.closest('[data-del-hist]');
        if (delBtn) {
          const hist = loadMusicHistory();
          hist.splice(Number(delBtn.dataset.delHist), 1);
          saveMusicHistory(hist);
          renderMusicHistory();
        }
      });
    }
  }

  App.musicState = musicState;
  App.fn.setMusicPanelOpen = setMusicPanelOpen;
  App.fn.toggleMusicMute = toggleMusicMute;
  App.fn.bindMusicPlayer = bindMusicPlayer;
  App.fn.loadYouTubeTrack = loadYouTubeTrack;
  App.fn.loadMusicHistory = loadMusicHistory;
})(window.QuizApp);

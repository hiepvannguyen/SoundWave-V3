/* SoundWave Next - noi nguon nhac ngoai bang trinh phat nhung chinh thuc cua tung ben.
   Spotify (iFrame API), SoundCloud (Widget API), YouTube (trinh phat san co), Zing MP3, Apple Music, Deezer, Audius, link file nhac. */
(() => {
  const { cfg, lim, pages, drag, floaty, place, slot } = NX, KEY = 'sw_links';
  const PV = { spotify: ['Spotify', '#1ed760'], soundcloud: ['SoundCloud', '#ff5500'], youtube: ['YouTube', '#ff3b3b'], zing: ['Zing MP3', '#a55bff'], apple: ['Apple Music', '#fa586a'], deezer: ['Deezer', '#a238ff'], audius: ['Audius', '#cc0fe0'], file: ['Link file nhạc', '#5ac8ff'], nct: ['NhacCuaTui', '#2f9bff'] };
  let list = []; try { list = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, 500))); } catch { } }, uns = s => decodeURIComponent(s || '').replace(/[-_]+/g, ' ').trim();
  ENG.ext = 'Nguồn đã nối'; Object.entries(PV).forEach(([k, v]) => { ENG['ext:' + k] = v[0]; });

  /* ---------- nhan dien link ---------- */
  function parse(raw) {
    let s = String(raw || '').trim(); const sp = s.match(/^spotify:(track|album|playlist|artist|episode|show):(\w+)/); if (sp) return { p: 'spotify', k: sp[1], id: sp[2], url: `https://open.spotify.com/${sp[1]}/${sp[2]}` };
    if (!/^https?:\/\//i.test(s)) { if (/^[\w.-]+\.(com|vn|be|co|gl)\//i.test(s)) s = 'https://' + s; else return null; } let u; try { u = new URL(s); } catch { return null; }
    const h = u.hostname.replace(/^(www|m|music|open|mp3)\./, ''), a = u.pathname.split('/').filter(Boolean); let m;
    if (/spotify\.com$/.test(h) && (m = u.pathname.match(/(track|album|playlist|artist|episode|show)\/(\w+)/))) return { p: 'spotify', k: m[1], id: m[2], url: `https://open.spotify.com/${m[1]}/${m[2]}` };
    if (/soundcloud\.com$/.test(h) && a.length) return { p: 'soundcloud', k: a.includes('sets') ? 'playlist' : a.length > 1 || h.startsWith('on.') ? 'track' : 'artist', url: u.origin.replace('//m.', '//') + u.pathname, id: a.join('/'), hint: uns(a.at(-1)) };
    if (/youtu\.be$/.test(h) || /youtube(-nocookie)?\.com$/.test(h)) { const id = u.searchParams.get('v') || (/youtu\.be/.test(h) ? a[0] : /^(shorts|embed|live)$/.test(a[0]) ? a[1] : ''); return id && /^[\w-]{11}$/.test(id) ? { p: 'youtube', k: 'track', id, url: 'https://www.youtube.com/watch?v=' + id } : { bad: 'Link YouTube này không trỏ tới một video cụ thể' }; }
    if (/zing(mp3)?\.vn$/.test(h) && (m = u.pathname.match(/(bai-hat|album|playlist|video-clip|embed\/song)\/(?:([^/]+)\/)?(\w+)(?:\.html)?$/))) { const k = m[1] === 'album' || m[1] === 'playlist' ? 'playlist' : m[1] === 'video-clip' ? 'video' : 'track'; return { p: 'zing', k, id: m[3], url: u.origin + u.pathname, hint: uns(m[2]) }; }
    if (/apple\.com$/.test(h) && (m = u.pathname.match(/^\/(\w\w)\/(album|song|playlist)\/(?:[^/]+\/)?([\w.-]+)$/))) return { p: 'apple', k: u.searchParams.get('i') || m[2] === 'song' ? 'track' : m[2] === 'album' ? 'album' : 'playlist', id: u.searchParams.get('i') || m[3], cc: m[1], url: 'https://music.apple.com' + u.pathname + (u.searchParams.get('i') ? '?i=' + u.searchParams.get('i') : ''), hint: uns(a.at(-2)) };
    if (/deezer\.com$/.test(h) && (m = u.pathname.match(/(track|album|playlist)\/(\d+)/))) return { p: 'deezer', k: m[1], id: m[2], url: `https://www.deezer.com/${m[1]}/${m[2]}` };
    if (/audius\.co$/.test(h) && a.length > 1) return { p: 'audius', k: 'track', id: a.join('/'), url: 'https://audius.co' + u.pathname };
    if (/nhaccuatui\.com$/.test(h) && a.length > 1) return { p: 'nct', k: 'track', id: a.at(-1), url: u.href, hint: uns(a.at(-1).replace(/\.\w+(\.html)?$/, '')) };
    if (/\.(mp3|m4a|aac|ogg|opus|wav|flac)$/i.test(u.pathname)) return { p: 'file', k: 'track', id: String(NX.hash(u.href)), url: u.href, hint: uns(a.at(-1).replace(/\.\w+$/, '')) };
    return { bad: 'Chưa hỗ trợ nguồn ' + h };
  }
  const grab = async u => { const r = await fetch(u); if (!r.ok) throw new Error('Không đọc được thông tin (lỗi ' + r.status + ')'); return r.json(); };
  const jsonp = u => new Promise((ok, no) => { const n = 'nxcb' + Math.random().toString(36).slice(2), s = document.createElement('script'), end = () => { delete window[n]; s.remove(); }; window[n] = d => { end(); ok(d); }; s.onerror = () => { end(); no(new Error('Không đọc được thông tin')); }; s.src = u + (u.includes('?') ? '&' : '?') + 'output=jsonp&callback=' + n; document.head.append(s); setTimeout(() => window[n] && (end(), no(new Error('Hết giờ chờ'))), 9000); });
  const cleanYT = (t, ch) => { t = t.replace(/\s*[\[(【][^\])】]*(official|m\/?v|video|audio|lyric|visuali[sz]er|remaster|4k|hd)[^\])】]*[\])】]/gi, '').replace(/\s*[|｜].*$/, '').replace(/\s*(official\s*)?(music\s*video|lyrics?\s*video|m\/v)\s*$/i, '').trim(); const m = t.match(/^(.+?)\s+[-–]\s+(.+)$/); return m ? { artist: m[1].trim(), title: m[2].trim() } : { title: t, artist: ch.replace(/\s*-\s*Topic$|VEVO$/i, '').trim() }; };
  const native = d => ({ key: 'dz:' + d.id, id: d.id, src: 'deezer', title: d.title, artist: d.artist?.name || '', artist_id: d.artist?.id, artist_src: 'deezer', album: d.album?.title || '', cover: d.album?.cover_big || '', duration: d.duration, url: d.preview, full: false });
  /* doc ten bai, bia, ca si */
  async function info(x) {
    const t = { key: `ln:${x.p}:${x.k}:${x.id}`, src: 'link', id: x.id, title: x.hint || PV[x.p][0], artist: PV[x.p][0], cover: '', duration: 0, url: x.url, full: true, album: '', ln: { p: x.p, k: x.k, id: x.id, cc: x.cc || '', bare: true } };
    const cap = s => s.replace(/(^|\s)\p{Ll}/gu, c => c.toUpperCase());
    try {
      if (x.p === 'spotify') { const j = await grab('https://open.spotify.com/oembed?url=' + enc(x.url)); t.title = j.title || t.title; t.cover = j.thumbnail_url || ''; }
      else if (x.p === 'soundcloud') { const j = await grab('https://soundcloud.com/oembed?format=json&url=' + enc(x.url)), m = (j.title || '').match(/^(.*) by (.*)$/); t.title = m ? m[1] : j.title; t.artist = m ? m[2] : j.author_name || t.artist; t.cover = j.thumbnail_url || ''; t.ln.bare = false; const w = /on\.soundcloud/.test(x.url) && (j.html || '').match(/[?&;]url=([^&"]+)/); if (w) t.ln.w = decodeURIComponent(w[1]); }
      else if (x.p === 'youtube') { const j = await grab('https://www.youtube.com/oembed?format=json&url=' + enc(x.url)); Object.assign(t, cleanYT(j.title, j.author_name || '')); t.cover = `https://i.ytimg.com/vi/${x.id}/hqdefault.jpg`; t.ln.bare = false; }
      else if (x.p === 'apple') { const j = await grab(`https://itunes.apple.com/lookup?id=${x.id}&country=${x.cc || 'vn'}`), r = j.results[0]; if (r) { t.title = r.trackName || r.collectionName || cap(t.title); t.artist = r.artistName || t.artist; t.album = r.collectionName || ''; t.cover = (r.artworkUrl100 || '').replace('100x100', '600x600'); t.duration = Math.round((r.trackTimeMillis || 0) / 1000); t.ln.bare = false; } }
      else if (x.p === 'deezer') { const j = await jsonp(`https://api.deezer.com/${x.k}/${x.id}`); if (j.error) throw new Error('Không tìm thấy trên Deezer'); if (x.k === 'track') return native(j); const c = j.cover_big || j.picture_big, l = (j.tracks?.data || []).filter(d => d.preview).map(d => { const n = native(d); if (!n.cover) n.cover = c; return n; }); return { set: l, title: j.title, cover: c }; }
      else if (x.p === 'audius') { const d = (await grab('https://api.audius.co/v1/resolve?app_name=SoundWave&url=' + enc(x.url))).data, one = y => ({ key: 'au:' + y.id, id: y.id, src: 'audius', title: y.title, artist: y.user?.name || '', artist_id: y.user?.id, artist_src: 'audius', album: y.genre || '', cover: y.artwork?.['480x480'] || '', duration: y.duration, url: `https://api.audius.co/v1/tracks/${y.id}/stream?app_name=SoundWave`, full: true }); const y = Array.isArray(d) ? d[0] : d; if (!y || !y.title) throw new Error('Audius không trả về bài này'); return one(y); }
      else if (x.p === 'nct') { const r = await api('/api/search?q=' + enc(x.hint)); if (!r.tracks.length) throw new Error('NhacCuaTui không cho nhúng và SoundWave chưa có bài này'); toast('NhacCuaTui không cho nhúng, mình đã tìm bài cùng tên trong SoundWave'); return r.tracks[0]; }
      else t.title = cap(t.title);
    } catch (e) { if (['deezer', 'audius', 'nct'].includes(x.p)) throw e; }
    if (x.p === 'zing') { /* link Zing chi co ten khong dau: doi chieu voi kho nhac de lay dung ten, ca si, bia */
      t.title = cap(x.hint || 'Bài hát Zing MP3'); if (x.k === 'track' && x.hint) { const w = s => plain(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(), h = w(x.hint), r = await api('/api/search?q=' + enc(x.hint)).catch(() => null), y = r && r.tracks.find(q => h.startsWith(w(q.title)) && w(q.artist).split(' ').every(k => h.includes(k))); if (y) { t.title = y.title; t.artist = y.artist; t.cover = y.cover; t.duration = 0; t.ln.bare = false; } } }
    return t;
  }
  const lnOf = t => t.ln || (() => { const m = String(t.key).match(/^ln:(\w+):(\w+):(.+)$/); return m ? { p: m[1], k: m[2], id: m[3], cc: 'vn' } : null; })();

  /* ---------- khung trinh phat nhung ---------- */
  document.body.insertAdjacentHTML('beforeend', '<div id="ext-box" class="hidden"><div class="ext-h"><span></span><button title="Đóng trình phát này" aria-label="Đóng">×</button></div><div class="ext-w"></div></div>');
  const X = { cur: null, t: 0, d: 0, on: false, ctl: null, sc: null, sp: null, iv: 0, raf: 0 }, box = $('#ext-box'), wrap = $('.ext-w', box); floaty(box, $('.ext-h', box), 'ext'); $('.ext-h button', box).onclick = () => { SWX.pause(); stop(); uiPlay(); };
  const once = {}, load = (u, ready) => once[u] || (once[u] = new Promise((ok, no) => { if (ready) window[ready] = a => ok(a); const s = document.createElement('script'); s.src = u; s.onload = () => ready || ok(); s.onerror = () => { delete once[u]; no(new Error('Không tải được trình phát')); }; document.head.append(s); setTimeout(() => no(new Error('Trình phát không phản hồi')), 12000); }));
  function put() { X.raf = 0; if (!X.cur) return; const mini = document.body.classList.contains('mini'), r = !mini && slot(), m = !r && $('#rp-media'), q = m && RP.open && m.offsetParent && innerWidth >= 1100 ? m.getBoundingClientRect() : null, p = q && $('#rp').getBoundingClientRect(), z = r || (q && q.top >= p.top - 1 && q.bottom <= p.bottom + 1 ? q : null); box.classList.toggle('slot', !!z); if (z) Object.assign(box.style, { left: z.left + 'px', top: z.top + 'px', width: z.width + 'px', height: z.height + 'px', right: 'auto', bottom: 'auto', zIndex: r ? 66 : 55 }); else { box.style.cssText = ''; box.style.zIndex = 66; place(box, 'ext'); } X.raf = requestAnimationFrame(put); }
  function stop() { if (!X.cur) return; clearInterval(X.iv); try { X.sc && X.sc.pause(); X.sp && X.sp.pause(); } catch { } if (X.sp) { try { X.sp.destroy(); } catch { } } X.sc = X.sp = null; wrap.innerHTML = ''; X.cur = null; X.on = false; X.t = X.d = 0; box.classList.add('hidden'); document.body.classList.remove('ext-on'); }
  const frame = (src, h = '100%') => { const f = document.createElement('iframe'); f.src = src; f.allow = 'autoplay; encrypted-media; fullscreen; clipboard-write'; f.style.cssText = `width:100%;height:${h};border:0;display:block`; f.title = 'Trình phát nhúng'; wrap.replaceChildren(f); return f; };
  const src = (n, auto) => n.p === 'zing' ? `https://zingmp3.vn/embed/${n.k === 'track' ? 'song' : n.k}/${n.id}?start=${auto}` : n.p === 'apple' ? `https://embed.music.apple.com/${n.cc || 'vn'}/${n.k === 'track' ? 'song' : n.k}/${n.id}?theme=dark` : '';
  async function begin(t, n, seq) {
    P.eng = 'ext'; if (P.sess) P.sess.engine = 'ext:' + n.p; X.cur = n; X.t = 0; X.d = t.duration || 0; X.on = true; X.passive = n.p === 'zing' || n.p === 'apple'; X.vol = n.p === 'soundcloud'; box.classList.remove('hidden'); box.dataset.p = n.p; document.body.classList.add('ext-on'); $('.ext-h span', box).textContent = `${PV[n.p][0]} · kéo để di chuyển`; if (!X.raf) put(); SWX.badge('full'); clearInterval(X.iv); X.iv = setInterval(() => { if (P.eng === 'ext') tick(); }, 300);
    const live = () => seq === P.seq && P.eng === 'ext', end = () => { if (live()) { if (P.sess) P.sess.done = true; next(true); } };
    try {
      if (n.p === 'soundcloud') {
        await load('https://w.soundcloud.com/player/api.js'); if (!live()) return; const f = frame(`https://w.soundcloud.com/player/?url=${enc(n.w || t.url)}&auto_play=true&visual=true&show_comments=false&hide_related=true&show_teaser=false`), w = X.sc = SC.Widget(f), E = SC.Widget.Events;
        w.bind(E.READY, () => { if (!live()) return; w.setVolume(audio.volume * 100); w.getDuration(d => { X.d = d / 1000; }); w.play(); }); w.bind(E.PLAY, () => { if (!live()) return; X.on = true; uiPlay(); w.getDuration(d => { X.d = d / 1000; }); if (n.k !== 'track') w.getCurrentSound(s => { if (s && live()) { const c = { ...t, key: t.key + ':' + s.id, title: s.title, artist: s.user?.username || t.artist, cover: (s.artwork_url || t.cover || '').replace('-large', '-t500x500') }; if (S.cur.key !== c.key) { S.cur = c; T[c.key] = c; uiTrack(); loadLyrics(c); } } }); });
        w.bind(E.PAUSE, () => { if (live()) { X.on = false; uiPlay(); } }); w.bind(E.PLAY_PROGRESS, e => { if (live()) X.t = e.currentPosition / 1000; }); w.bind(E.FINISH, () => { if (n.k === 'track') end(); }); w.bind(E.ERROR, () => { if (live()) { X.on = false; uiPlay(); toast('SoundCloud không cho phát bài này ở trang khác'); } });
      } else if (n.p === 'spotify') {
        const A = await load('https://open.spotify.com/embed/iframe-api/v1', 'onSpotifyIframeApiReady'); if (!live()) return; const el = document.createElement('div'); wrap.replaceChildren(el); let was = 0;
        A.createController(el, { width: '100%', height: '100%', uri: `spotify:${n.k}:${n.id}`, theme: 'dark' }, c => { if (!live()) { try { c.destroy(); } catch { } return; } X.sp = c; c.addListener('ready', () => { if (live()) c.play(); }); c.addListener('playback_update', e => { if (!live()) return; const d = e.data; X.t = d.position / 1000; if (d.duration) X.d = d.duration / 1000; const on = !d.isPaused; if (on !== X.on) { X.on = on; uiPlay(); } if (d.position > was) was = d.position; if (n.k === 'track' && d.isPaused && d.duration && was > d.duration - 1500 && (d.position === 0 || d.position >= d.duration - 400)) { was = 0; end(); } }); });
        if (!X.told) { X.told = 1; toast('Đăng nhập Spotify trong trình duyệt để nghe trọn bài, nếu không Spotify chỉ phát thử 30 giây'); }
      } else { frame(src(n, true)); if (n.p === 'apple') { X.on = false; toast('Bấm nút phát trong khung Apple Music để nghe'); } }
      uiPlay();
    } catch (e) { if (live()) { X.on = false; uiPlay(); toast(e.message); wrap.innerHTML = `<p class="ext-e">Không mở được trình phát ${PV[n.p][0]}. <a href="${esc(t.url)}" target="_blank" rel="noopener">Mở trên ${PV[n.p][0]} ↗</a></p>`; } }
  }
  /* ---------- gan vao trinh phat cua SoundWave ---------- */
  const o = {}; ['cur', 'dur', 'paused', 'play', 'pause', 'seek', 'vol', 'stopYT', 'start'].forEach(k => { o[k] = SWX[k]; }); const ext = () => P.eng === 'ext';
  Object.assign(SWX, {
    cur() { return ext() ? X.t : o.cur.call(SWX); }, dur() { return ext() ? X.d : o.dur.call(SWX); }, paused() { return ext() ? !X.on : o.paused.call(SWX); },
    play() { if (!ext()) return o.play.call(SWX); if (X.sc) X.sc.play(); else if (X.sp) X.sp.resume(); else if (X.passive && X.cur) { frame(src(X.cur, true)); X.on = X.cur.p !== 'apple'; uiPlay(); } },
    pause() { if (!ext()) return o.pause.call(SWX); if (X.sc) X.sc.pause(); else if (X.sp) X.sp.pause(); else if (X.passive && X.cur) { frame(src(X.cur, false)); X.on = false; uiPlay(); toast(`${PV[X.cur.p][0]} không cho điều khiển từ ngoài, lần phát sau sẽ bắt đầu lại từ đầu`); } },
    seek(s) { if (!ext()) return o.seek.call(SWX, s); if (X.sc) X.sc.seekTo(s * 1000); else if (X.sp) X.sp.seek(s); else return toast(`Hãy tua ngay trong khung ${PV[X.cur.p][0]}`); X.t = s; },
    vol(v) { o.vol.call(SWX, v); if (ext()) { if (X.sc) X.sc.setVolume(v * 100); else if (!X.volT) { X.volT = 1; toast('Chỉnh âm lượng ngay trong khung ' + PV[X.cur.p][0]); } } },
    stopYT() { stop(); o.stopYT.call(SWX); },
    async start(t) {
      const n = lnOf(t); if (!n) { stop(); return o.start.call(SWX, t); } const seq = ++P.seq; this.stopYT(); audio.pause(); P.sess = { sid: uid8(), key: t.key, title: t.title, artist: t.artist, src: 'link', engine: 'ext:' + n.p, listened: 0, sent: 0, dur: t.duration || 0, done: false };
      if (n.p === 'file') return this.playAudio(t, t.url, 'ext:file', seq); if (n.p === 'youtube') { if (await ytStart(t, n.id, seq)) return; toast('Không mở được trình phát YouTube'); return; } return begin(t, n, seq);
    },
  });
  const nx = next; next = function (auto) { if (!auto && ext() && X.sc && X.cur.k !== 'track') return X.sc.next(); return nx(auto); }; const pv = prev; prev = function () { if (ext() && X.sc && X.cur.k !== 'track') return X.sc.prev(); return pv(); };
  const ly = loadLyrics; loadLyrics = async function (t, ov) { const n = lnOf(t); if (n && !ov && (n.bare || t.artist === PV[n.p]?.[0])) return ly(t, { title: t.title, artist: '' }); return ly(t, ov); };

  /* ---------- them link / danh sach ---------- */
  async function add(text, play) {
    const parts = String(text).split(/[\n\r]+|\s+(?=https?:\/\/)/).map(s => s.trim()).filter(Boolean), got = [], bad = [];
    for (const s of parts) {
      try {
        const x = parse(s); if (x && x.bad) { bad.push(x.bad); continue; }
        if (x) { const t = await info(x); if (t.set) { got.push(...t.set); toast(`Đã đọc ${t.set.length} bài từ “${t.title}”`); } else got.push(t); }
        else { const r = await api('/api/search?q=' + enc(s.replace(/^\d+[.)]\s*/, ''))); if (r.tracks[0]) got.push(r.tracks[0]); else bad.push(`Không tìm thấy “${s.slice(0, 40)}”`); }
      } catch (e) { bad.push(e.message); }
    }
    reg(got); const k = new Set(got.map(t => t.key)); list = [...got.map(t => { const { _full, ...c } = t; return c; }), ...list.filter(t => !k.has(t.key))]; store(); bad.slice(0, 3).forEach(toast); if (got.length && play) playTrack(got[0], got, 0); if (location.hash === '#/nguon' && !play) pages.nguon(); return got;
  }
  const WHERE = q => [['Spotify', 'https://open.spotify.com/search/' + enc(q)], ['SoundCloud', 'https://soundcloud.com/search?q=' + enc(q)], ['Zing MP3', 'https://zingmp3.vn/tim-kiem/tat-ca?q=' + enc(q)], ['YouTube Music', 'https://music.youtube.com/search?q=' + enc(q)], ['Apple Music', 'https://music.apple.com/vn/search?term=' + enc(q)], ['NhacCuaTui', 'https://www.nhaccuatui.com/tim-kiem?q=' + enc(q)]].map(([n, u]) => `<a class="pill" target="_blank" rel="noopener" href="${esc(u)}">${n} ↗</a>`).join('');
  pages.nguon = () => {
    reg(list); const c = ctx(list);
    view.innerHTML = `<div class="hero nx-hero"><h1>🔗 Nối nguồn nhạc</h1><p>Dán link từ Spotify, SoundCloud, Zing MP3, YouTube, Apple Music, Deezer, Audius hoặc link file nhạc. Mỗi dòng một link. Dán cả danh sách “Tên bài - Ca sĩ” cũng được, SoundWave sẽ tự tìm từng bài.</p>
      <form class="ln-f"><textarea id="ln-i" rows="2" placeholder="https://soundcloud.com/…" aria-label="Dán link nhạc"></textarea><div><button class="btn pri" value="play">▶ Phát ngay</button><button class="btn" value="save">＋ Lưu vào danh sách</button></div></form><div class="ln-p" id="ln-p"></div></div>
      <div class="ln-g">${[['spotify', 'Bài, album, playlist, podcast. Nghe trọn bài khi đã đăng nhập Spotify trên trình duyệt.'], ['soundcloud', 'Phát trọn bài và cả bộ, tua và chỉnh âm lượng ngay trong SoundWave.'], ['youtube', 'Video và YouTube Music, phát trọn bài.'], ['zing', 'Bài, album, video. Bấm và tua trong khung của Zing.'], ['apple', 'Bài, album, playlist. Nghe trọn bài khi đã đăng nhập Apple Music.'], ['deezer', 'Bài, album, playlist chuyển thẳng vào hàng chờ SoundWave.']].map(([k, d]) => `<div style="--c:${PV[k][1]}"><b>${PV[k][0]}</b><span>${d}</span></div>`).join('')}</div>
      <h2 class="sec">Nhạc đã nối <small>${list.length} bài</small>${list.length ? `<button class="btn sm" data-play-all="${c}">▶ Phát tất cả</button><button class="btn sm" id="ln-clr">Xoá hết</button>` : ''}</h2>
      <div id="ln-l">${list.map((t, i) => { const n = lnOf(t), p = n ? n.p : t.src === 'audius' ? 'audius' : 'deezer'; return `<div class="ln-r" data-ln="${i}"><button class="nx-grip" aria-label="Kéo để đổi chỗ">⠿</button><div class="ln-t" data-play="${esc(t.key)}" data-ctx="${c}" data-i="${i}"><img src="${imgOf(t)}" alt="" onerror="this.src=COVER"><span><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></span></div><em style="--c:${PV[p]?.[1] || '#888'}">${PV[p]?.[0] || ''}</em><button data-ed="${i}" title="Sửa tên bài, ca sĩ" aria-label="Sửa">✎</button><button data-rm="${i}" title="Bỏ khỏi danh sách" aria-label="Bỏ">✕</button></div>`; }).join('') || emptyBox('🔗', 'Chưa có link nào', 'Mở ứng dụng nghe nhạc, bấm Chia sẻ, chọn Sao chép liên kết rồi dán vào ô phía trên.')}</div>`;
    const f = $('.ln-f'), i = $('#ln-i'), prev_ = $('#ln-p'); i.oninput = () => { const l = i.value.split(/\s+/).map(parse).filter(Boolean); prev_.innerHTML = l.map(x => x.bad ? `<span class="no">${esc(x.bad)}</span>` : `<span style="--c:${PV[x.p][1]}">${PV[x.p][0]} · ${{ track: 'bài hát', playlist: 'danh sách phát', album: 'album', artist: 'nghệ sĩ', video: 'video', episode: 'tập podcast', show: 'podcast' }[x.k]}</span>`).join(''); };
    f.onsubmit = async e => { e.preventDefault(); const v = i.value.trim(), play = e.submitter && e.submitter.value === 'play'; if (!v) return i.focus(); const bs = $$('button', f); bs.forEach(b => b.disabled = true); const l = await add(v, play); bs.forEach(b => b.disabled = false); if (l.length && $('#ln-i')) { pages.nguon(); toast(`Đã thêm ${l.length} bài`); } };
    const cl = $('#ln-clr'); if (cl) cl.onclick = () => { if (confirm('Xoá toàn bộ danh sách nhạc đã nối?')) { list = []; store(); pages.nguon(); } };
    $('#ln-l').onclick = e => { const r = e.target.closest('[data-rm]'), d = e.target.closest('[data-ed]'); if (r) { list.splice(+r.dataset.rm, 1); store(); pages.nguon(); } else if (d) edit(+d.dataset.ed); };
    $('#ln-l').onpointerdown = e => { if (!e.target.closest('.nx-grip')) return; const r = e.target.closest('.ln-r'), L0 = $('#ln-l'); drag(e, r, { move(ev) { const nxt = $$('.ln-r', L0).filter(q => q !== r).find(q => { const b = q.getBoundingClientRect(); return ev.clientY < b.top + b.height / 2; }); L0.insertBefore(r, nxt || null); }, end() { list = $$('.ln-r', L0).map(q => list[+q.dataset.ln]); store(); pages.nguon(); } }); };
  };
  function edit(i) { const t = list[i], m = $('#modal'); m.classList.remove('hidden'); m.innerHTML = `<div class="mbox"><h2>Sửa thông tin bài</h2><p class="sub">Đặt đúng tên bài và ca sĩ để SoundWave tìm được lời.</p><div class="field"><label>Tên bài</label><input id="ed-t" value="${esc(t.title)}"></div><div class="field"><label>Ca sĩ</label><input id="ed-a" value="${esc(t.artist)}"></div><button class="btn pri" style="width:100%" id="ed-ok">Lưu</button></div>`; m.onclick = e => { if (e.target === m) m.classList.add('hidden'); }; $('#ed-ok').onclick = () => { t.title = $('#ed-t').value.trim() || t.title; t.artist = $('#ed-a').value.trim() || t.artist; if (t.ln) t.ln.bare = false; T[t.key] = t; store(); m.classList.add('hidden'); if (S.cur && S.cur.key === t.key) { Object.assign(S.cur, t); uiTrack(); loadLyrics(S.cur); } pages.nguon(); }; }

  /* dan link vao o tim kiem la phat luon */
  const q = $('#q'), go = async v => { q.value = ''; q.blur(); toast('Đang mở link…'); const l = await add(v, true); if (l.length) toast(`Đang phát “${l[0].title}”`); };
  q.addEventListener('paste', e => { const v = (e.clipboardData || window.clipboardData).getData('text').trim(), x = parse(v); if (x && !x.bad) { e.preventDefault(); go(v); } }); q.addEventListener('keydown', e => { if (e.key !== 'Enter') return; const x = parse(q.value); if (x && !x.bad) { e.preventDefault(); e.stopImmediatePropagation(); go(q.value); } }, true);
  const vs = viewSearch; viewSearch = async function (s) { await vs(s); if (s && location.hash.startsWith('#/search/') && $('#view .sec') && !$('.ln-w')) view.insertAdjacentHTML('beforeend', `<div class="ln-w"><b>Chưa thấy bài cần tìm?</b><span>Mở “${esc(s)}” ở nơi khác, sao chép link rồi dán vào ô tìm kiếm.</span><div class="socials">${WHERE(s)}</div></div>`); };
  Object.assign(NX, { passive: () => ext() && !!X.passive, parse, addLink: add, links: () => list, extInfo: info });
})();

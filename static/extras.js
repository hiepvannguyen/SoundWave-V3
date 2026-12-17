/* SoundWave - phan mo rong: nghe day du, thong ke admin, theme the loai, phong cach / thoi trang / phim */
const P = { seq: 0, eng: 'audio', yt: null, ytp: null, ytTimer: null, sess: null, warned: false, turnT: 0 };
const INS = {}; let MOODP = null;
S.fullpref = true; S.dir = 'next'; try { S.noyt = localStorage.getItem('sw_noyt') === '1'; } catch { }
const enc = encodeURIComponent, hourNow = () => new Date().getHours();
const uid8 = () => (crypto.randomUUID ? crypto.randomUUID().replace(/-/g, '').slice(0, 24) : Math.random().toString(36).slice(2) + Date.now().toString(36));
const THEME = { pop: ['#ff5fa2', '#7c5cff'], hiphop: ['#ffb300', '#ff5a1f'], rock: ['#ff6a00', '#e11d48'], edm: ['#00e5ff', '#d946ef'], rnb: ['#a855f7', '#ec4899'], jazz: ['#f59e0b', '#b45309'], classical: ['#e8c76a', '#a78bfa'], latin: ['#ff6a3d', '#ff2d75'], reggae: ['#22c55e', '#eab308'], metal: ['#ef4444', '#7f1d1d'], alt: ['#7aa2d6', '#6366f1'], lofi: ['#8ab4ff', '#c4a6ff'], kpop: ['#ff5fd2', '#7c5cff'], vpop: ['#ff8fb5', '#ffb86b'], acoustic: ['#e9b44c', '#d97706'], ambient: ['#34d399', '#60a5fa'] };
const chips = (a, cls = 'pill') => (a || []).map(x => `<span class="${cls}">${esc(x)}</span>`).join('');

/* ---------- theme ---------- */
function applyTheme(b) {
  const [a, c] = THEME[b] || THEME.pop, r = document.documentElement.style;
  r.setProperty('--ac', a); r.setProperty('--ac2', c); r.setProperty('--grad', `linear-gradient(135deg,${a},${c})`);
  document.body.dataset.genre = b; FX.set(b);
}
async function getInsight(t) {
  if (INS[t.key + '|' + t.artist]) return INS[t.key + '|' + t.artist];
  const r = await api('/api/insight?' + new URLSearchParams({ key: t.key, title: t.title, artist: t.artist, hour: hourNow() }));
  return INS[t.key + '|' + t.artist] = r;
}

/* ---------- YouTube (chi dung ban nhung chinh thuc, player luon hien) ---------- */
function ytAPI() {
  return P.ytp || (P.ytp = new Promise(res => {
    if (window.YT && YT.Player) return res();
    const prev = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = () => { prev && prev(); res(); };
    const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => res(); document.head.append(s);
    setTimeout(res, 8000);
  }));
}
function ytState(e) {
  if (P.eng !== 'yt') return;
  if (e.data === 0) { if (P.sess) P.sess.done = true; next(true); } else uiPlay();
}
async function ytErr() {
  const t = S.cur; if (!t || P.eng !== 'yt') return;
  api('/api/fullsource/report', { method: 'POST', body: JSON.stringify({ key: t.key }) }).catch(() => { });
  t._full = null; SWX.stopYT(); toast('Video này không cho phép nhúng — chuyển sang bản nghe thử 30s');
  SWX.playAudio(t, t.url, 'preview', P.seq);
}
async function ytStart(t, id, seq) {
  await ytAPI(); if (seq !== P.seq) return true;
  if (!(window.YT && YT.Player)) return false;
  P.eng = 'yt'; if (P.sess) P.sess.engine = 'yt';
  $('#yt-box').classList.remove('hidden'); document.body.classList.add('yt-on');
  if (!P.yt) {
    let ok = await new Promise(res => {
      const to = setTimeout(() => res(false), 8000);
      P.yt = new YT.Player('yt-frame', { width: '100%', height: '100%', videoId: id, playerVars: { autoplay: 1, playsinline: 1, rel: 0, origin: location.origin },
        events: { onReady: e => { clearTimeout(to); e.target.setVolume(audio.volume * 100); e.target.playVideo(); res(true); }, onStateChange: ytState, onError: ytErr } });
    });
    if (!ok) { P.yt = null; SWX.stopYT(); return false; }
  } else P.yt.loadVideoById(id);
  clearInterval(P.ytTimer); P.ytTimer = setInterval(() => { if (P.eng === 'yt') tick(); }, 300);
  SWX.badge('full'); return true;
}

/* ---------- SWX ---------- */
const SWX = {
  cur: () => P.eng === 'yt' && P.yt && P.yt.getCurrentTime ? (P.yt.getCurrentTime() || 0) : audio.currentTime,
  dur: () => P.eng === 'yt' && P.yt && P.yt.getDuration ? (P.yt.getDuration() || 0) : (audio.duration || 0),
  paused() { if (P.eng === 'yt' && P.yt && P.yt.getPlayerState) { const s = P.yt.getPlayerState(); return !(s === 1 || s === 3); } return audio.paused; },
  play() { P.eng === 'yt' && P.yt ? P.yt.playVideo() : audio.play().catch(() => { }); },
  pause() { P.eng === 'yt' && P.yt ? P.yt.pauseVideo() : audio.pause(); },
  toggle() { if (!S.cur) return; this.paused() ? this.play() : this.pause(); },
  seek(s) { P.eng === 'yt' && P.yt ? P.yt.seekTo(s, true) : (audio.currentTime = s); },
  vol(v) { audio.volume = v; if (P.yt && P.yt.setVolume) P.yt.setVolume(v * 100); },
  stopYT() {
    clearInterval(P.ytTimer); if (P.yt && P.yt.stopVideo) { try { P.yt.stopVideo(); } catch { } }
    $('#yt-box').classList.add('hidden'); document.body.classList.remove('yt-on'); P.eng = 'audio';
  },
  badge(kind) {
    const b = $('#p-track .t b'); if (!b) return; const o = b.querySelector('.tag'); if (o) o.remove();
    b.insertAdjacentHTML('beforeend', `<span class="tag ${kind === 'preview' ? '' : 'full'}">${kind === 'preview' ? '30s' : 'FULL'}</span>`);
  },
  playAudio(t, url, eng, seq) {
    if (seq !== P.seq) return; P.eng = 'audio'; if (P.sess) P.sess.engine = eng;
    audio.src = url; audio.play().catch(() => { }); this.badge(eng === 'preview' ? 'preview' : 'full');
  },
  srcUrl: t => (t._full && t._full.kind === 'audius' && t._full.track.url) || t.url,
  async start(t) {
    const seq = ++P.seq; this.stopYT(); audio.pause();
    P.sess = { sid: uid8(), key: t.key, title: t.title, artist: t.artist, src: t.src || '', engine: t.src === 'upload' ? 'upload' : 'preview', listened: 0, sent: 0, dur: t.duration || 0, done: false };
    if (t.full || t.src === 'upload' || !S.fullpref) return this.playAudio(t, t.url, t.src === 'upload' ? 'upload' : (t.full ? 'audius' : 'preview'), seq);
    let f = t._full;
    if (f === undefined) {
      document.body.classList.add('finding');
      const q = new URLSearchParams({ key: t.key, title: t.title, artist: t.artist, duration: t.duration || 0 });
      f = await Promise.race([api('/api/fullsource?' + q).catch(() => null), new Promise(r => setTimeout(() => r('timeout'), 4500))]);
      document.body.classList.remove('finding'); if (seq !== P.seq) return;
      if (f && f !== 'timeout') t._full = f.kind === 'none' ? null : f;
    }
    if (f && f.kind === 'audius' && f.track && f.track.url) return this.playAudio(t, f.track.url, 'audius', seq);
    if (f && f.kind === 'yt' && !S.noyt) { if (await ytStart(t, f.id, seq)) return; }
    this.playAudio(t, t.url, 'preview', seq);
    if (!P.warned) { P.warned = true; toast('Bài này hiện chỉ có bản nghe thử 30s' + (f && f.need_key && S.user?.role === 'admin' ? ' — admin: thêm YOUTUBE_API_KEY trên Render để nghe đủ bài' : '')); }
  },
  onTrack(t) { getInsight(t).then(ins => { if (S.cur && S.cur.key === t.key) { S.ins = ins; applyTheme(ins.genre); } }).catch(() => { }); },
  cover(src) {
    const bk = $('#book'), f = $('#np-cover'), b = $('#np-cover-b');
    if (!bk || f.getAttribute('src') === src) return;
    if ($('#np').classList.contains('hidden') || !f.getAttribute('src')) { f.src = src; b.src = src; return; }
    clearTimeout(P.turnT); b.src = src; bk.classList.remove('turn', 'next', 'prev'); void bk.offsetWidth;
    bk.classList.add('turn', S.dir === 'prev' ? 'prev' : 'next');
    P.turnT = setTimeout(() => { f.src = src; bk.classList.remove('turn', 'next', 'prev'); }, 780);
  },
  /* ---- ghi nhan luot nghe ---- */
  flush(final) {
    const s = P.sess; if (!s || !S.user || s.listened < 5) return;
    const done = s.done || (s.dur > 0 && s.listened >= s.dur * .85);
    const body = JSON.stringify({ sid: s.sid, key: s.key, title: s.title, artist: s.artist, src: s.src, engine: s.engine, listened: Math.round(s.listened), duration: Math.round(s.dur), completed: done ? 1 : 0 });
    s.sent = s.listened;
    if (final && navigator.sendBeacon) navigator.sendBeacon('/api/play/log', new Blob([body], { type: 'application/json' }));
    else fetch('/api/play/log', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => { });
  },
  userChanged(u) {
    $$('.nav-admin').forEach(e => e.remove());
    if (u && u.role === 'admin') $('#side nav').insertAdjacentHTML('beforeend', '<a class="nav-admin" href="#/admin" data-nav="admin"><i>📊</i>Quản trị</a>');
  },
};
setInterval(() => {
  const s = P.sess; if (!s || !S.user || !S.cur || S.cur.key !== s.key || SWX.paused()) return;
  s.listened += 1; s.dur = SWX.dur() || s.dur;
  if (!s.sent ? s.listened >= 5 : s.listened - s.sent >= 30) SWX.flush();
}, 1000);
addEventListener('pagehide', () => SWX.flush(true));
document.addEventListener('visibilitychange', () => { if (document.hidden) SWX.flush(true); });
audio.addEventListener('error', () => { const t = S.cur; if (t && P.eng === 'audio' && t._full && t._full.kind === 'audius' && audio.src.includes('/stream')) { t._full = null; SWX.playAudio(t, t.url, 'preview', P.seq); } });
$('#yt-x').onclick = () => { const t = S.cur; if (!t) return; SWX.stopYT(); t._full = null; SWX.playAudio(t, t.url, 'preview', P.seq); toast('Đã chuyển sang bản nghe thử 30s'); };
{ const bk = $('#book'); let sx = null;
  bk.addEventListener('pointerdown', e => sx = e.clientX);
  bk.addEventListener('pointerup', e => { if (sx == null) return; const dx = e.clientX - sx; sx = null; if (dx < -50) next(false); else if (dx > 50) prev(); }); }
addEventListener('hashchange', () => { const v = $('#view'); v.classList.remove('vt'); void v.offsetWidth; v.classList.add('vt'); });

/* ---------- Phong cach / Thoi trang / Phim ---------- */
const ggl = q => 'https://www.google.com/search?q=' + enc(q);
function vibeHTML(ins, t) {
  const v = ins.vibe;
  return `<div class="insight"><div class="ins-hero"><span class="gtag">✨ ${esc(ins.genre_label)}</span><h3>${esc(v.title)}</h3><p>${esc(v.spirit)}</p></div>
  <div class="ins-grid"><div class="ins-box"><b>Cảm xúc chính</b><div class="pills">${chips(v.feelings)}</div></div>
  <div class="ins-box"><b>Từ khoá</b><div class="pills">${chips(v.keywords)}</div></div>
  <div class="ins-box"><b>Hợp khi</b><ul>${v.when.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
  <div class="ins-box"><b>🎧 Mẹo nghe</b><p>${esc(v.tip)}</p></div></div>
  <p class="src-note">Gợi ý theo thể loại${ins.source_genre ? ' “' + esc(ins.source_genre) + '”' : ''}${ins.audius_mood ? ' và mood “' + esc(ins.audius_mood) + '” do nghệ sĩ gắn trên Audius' : ''} của bài “${esc(t.title)}”. Cảm nhận của bạn có thể khác — đó cũng là cái hay của âm nhạc.</p>
  <div class="btnrow"><button class="btn sm" onclick="npTab('movie')">🎬 Phim hợp mood này</button><button class="btn sm" onclick="npTab('fashion')">👗 Gu thời trang</button></div></div>`;
}
function fashionHTML(ins) {
  const f = ins.fashion, br = f.brands, brandPills = a => a.map(b => `<a class="pill" target="_blank" rel="noopener" href="${esc(f.links.brand_q + enc(b + ' official'))}">${esc(b)}</a>`).join('');
  return `<div class="insight"><div class="ins-hero"><span class="gtag">👗 ${esc(f.known ? f.artist : f.archetype)}</span><h3>${esc(f.headline)}</h3><p>${esc(f.style)}</p></div>
  <div class="fa-media" data-name="${esc(f.artist || '')}"><p class="sm">Đang tìm hình ảnh và video…</p></div>
  <div class="ins-box"><b>Món đồ đặc trưng</b><div class="pills">${chips(f.signature)}</div></div>
  ${f.ties.length ? `<div class="ins-box"><b>Gắn bó / hợp tác công khai</b><ul>${f.ties.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
  <h4 class="ins-h">Phối đồ theo phong cách “${esc(f.archetype)}”</h4>
  <div class="outfits">${f.outfits.map(o => `<div class="outfit"><b>${esc(o.name)}</b><ul>${o.pieces.map(x => `<li>${esc(x)}</li>`).join('')}</ul><span>🕒 ${esc(o.when)}</span></div>`).join('')}</div>
  <div class="ins-box"><b>Thời điểm diện hợp nhất</b><div class="pills">${chips(f.occasions)}</div></div>
  <h4 class="ins-h">Thương hiệu hợp gu này</h4>
  <div class="ins-box"><b>Cao cấp</b><div class="pills">${brandPills(br.premium)}</div></div>
  <div class="ins-box"><b>Dễ mua (quốc tế)</b><div class="pills">${brandPills(br.mid)}</div></div>
  <div class="ins-box"><b>Thương hiệu Việt</b><div class="pills">${brandPills(br.local)}</div></div>
  <div class="btnrow"><a class="btn sm" target="_blank" rel="noopener" href="${esc(f.links.images)}">📷 Xem outfit thật</a><a class="btn sm" target="_blank" rel="noopener" href="${esc(f.links.pinterest)}">📌 Pinterest</a></div>
  <p class="src-note">${f.known ? 'Mô tả dựa trên hình ảnh công chúng của nghệ sĩ, có thể đổi theo từng giai đoạn.' : ''} Thương hiệu là gợi ý theo phong cách, không phải quảng cáo hay tài trợ.</p></div>`;
}
function moodHTML(mk, hint) {
  const M = MOODP.moods, m = M[mk], sl = MOODP.slot;
  return `<div class="insight"><div class="ins-hero"><span class="gtag">🎬 ${esc(sl.label)}</span><h3>Phim hợp tâm trạng của bạn</h3><p>${esc(sl.tip)}</p>${hint ? `<p class="hint">${esc(hint)}</p>` : ''}</div>
  <div class="chips mood-chips">${Object.entries(M).map(([k, x]) => `<span class="chip ${k === mk ? 'on' : ''}" data-mood="${k}">${x.emoji} ${esc(x.label)}</span>`).join('')}</div>
  <div class="ins-box"><b>${m.emoji} ${esc(m.label)}</b><p>${esc(m.desc)}</p><div class="pills">${chips(m.genres)}</div><p class="sm">Thời điểm xem: ${esc(m.when.join(' · '))}</p></div>
  ${filmGrid(m.films)}</div>`;
}
async function moodMount(root, mk, hint) {
  MOODP = MOODP || await api('/api/moods?hour=' + hourNow());

  try { const c = await filmCat(); Object.entries(c.moods).forEach(([k, d]) => { if (MOODP.moods[k] && d.films.length) MOODP.moods[k].films = d.films; }); } catch (e) { console.warn('Kho phim:', e); }
  if (!root.isConnected) return;

  const draw = k => {
    root.innerHTML = moodHTML(k, hint);
    root.querySelectorAll('[data-mood]').forEach(c => c.onclick = () => {
      S.moodSel = k = c.dataset.mood;
      draw(k);
    });
  };

  draw(MOODP.moods[mk] ? mk : MOODP.default);
}
Object.assign(SWX, {
  async insightPane(tab, pane) {
    pane.innerHTML = loading(); const t = S.cur; let ins;
    try { ins = await getInsight(t); } catch { pane.innerHTML = emptyBox('😕', 'Không tải được gợi ý', 'Kiểm tra kết nối mạng rồi thử lại.'); return; }
    if (!S.cur || S.cur.key !== t.key || S.tab !== tab) return;
    if (tab === 'vibe') pane.innerHTML = vibeHTML(ins, t);
    else if (tab === 'fashion') { pane.innerHTML = fashionHTML(ins); fashionMedia(pane); }
    else { pane.innerHTML = '<div id="mood-root"></div>'; await moodMount($('#mood-root'), S.moodSel || ins.mood, `Bài đang nghe thuộc nhóm ${ins.genre_label} nên gợi ý tâm trạng “${ins.mood}” — bạn có thể đổi bên dưới.`); }
  },
  async artistStyle(a) {
    const box = $('#artist-style'), t = (a.tracks || [])[0]; if (!box || !t) return;
    try { const ins = await getInsight({ ...t, artist: a.name }); if (!$('#artist-style')) return; box.innerHTML = `<h2 class="sec">Gu thời trang & phong cách</h2>` + fashionHTML(ins); fashionMedia(box); } catch { }
  },
  async viewMood(mk) {
    view.innerHTML = loading(); MOODP = MOODP || await api('/api/moods?hour=' + hourNow());
    view.innerHTML = `<div class="hero"><h1>🎬 Tâm trạng & Phim</h1><p>Chọn tâm trạng của bạn lúc này, SoundWave gợi ý thể loại và phim hợp với thời điểm trong ngày.</p></div><div id="mood-root"></div>`;
    await moodMount($('#mood-root'), mk || S.moodSel || (S.ins && S.ins.mood), S.ins ? 'Đã gợi ý theo bài bạn vừa nghe.' : '');
  },
});

/* ---------- Admin: thong ke nguoi nghe ---------- */
const ADM = { days: 14, q: '' };
const mins = s => s >= 3600 ? `${Math.floor(s / 3600)} giờ ${Math.round(s % 3600 / 60)} phút` : `${Math.round(s / 60)} phút`;
const ago = ts => { if (!ts) return '—'; const d = Date.now() / 1000 - ts; return d < 90 ? 'vừa xong' : d < 3600 ? Math.round(d / 60) + ' phút trước' : d < 86400 ? Math.round(d / 3600) + ' giờ trước' : Math.round(d / 86400) + ' ngày trước'; };
const barsSVG = (vals, labels, h = 110) => { const mx = Math.max(1, ...vals), n = vals.length, bw = 100 / n; return `<svg viewBox="0 0 100 ${h}" preserveAspectRatio="none" class="ch">${vals.map((v, i) => { const bh = v / mx * (h - 6); return `<rect x="${i * bw + bw * .14}" y="${h - bh}" width="${bw * .72}" height="${Math.max(bh, v ? 1.5 : 0)}" fill="var(--ac)" opacity=".9"><title>${esc(labels[i])}: ${v}</title></rect>`; }).join('')}</svg>`; };
const hbar = (rows, k, v) => { const mx = Math.max(1, ...rows.map(r => r[v])); return rows.map(r => `<div class="hb"><span>${esc(r[k] || '—')}</span><i style="--w:${r[v] / mx * 100}%"></i><em>${r[v]}</em></div>`).join('') || '<p class="sm">Chưa có dữ liệu</p>'; };
SWX.viewAdmin = async function () {
  if (!S.user || S.user.role !== 'admin') { view.innerHTML = emptyBox('🔒', 'Chỉ dành cho quản trị viên', 'Đăng nhập bằng tài khoản có email trong ADMIN_EMAILS.'); return; }
  view.innerHTML = loading();
  try {
    const A = await api('/api/admin/analytics?days=' + ADM.days), k = A.kpi;
    const kp = (l, v, s = '') => `<div class="admin-card"><span>${l}</span><strong>${v}</strong>${s ? `<small>${s}</small>` : ''}</div>`;
    view.innerHTML = `<div class="admin-page"><div class="adm-head"><div><h1 class="sec" style="margin:0">📊 Quản trị SoundWave</h1><p class="sm">Cập nhật ${new Date(A.now * 1000).toLocaleTimeString('vi')} · tự làm mới mỗi 30 giây</p></div>
      <select id="adm-days" class="adm-sel">${[7, 14, 30, 90].map(d => `<option value="${d}" ${d === A.days ? 'selected' : ''}>${d} ngày gần đây</option>`).join('')}</select></div>
     <div class="admin-stats">${kp('Đang nghe (5 phút)', k.online_now)}${kp('Hoạt động hôm nay', k.dau, 'người dùng / 24 giờ')}${kp('Hoạt động 7 ngày', k.wau)}${kp('Hoạt động 30 ngày', k.mau)}
      ${kp('Lượt nghe', k.plays, `trong ${A.days} ngày`)}${kp('Tổng thời gian nghe', mins(k.mins * 60))}${kp('Nghe TB / lượt', Math.round(k.avg_sec) + ' giây')}${kp('Nghe hết bài', k.complete_pct + '%')}${kp('Tổng tài khoản', k.accounts)}</div>
     <div class="adm-cols"><div class="adm-box"><h3>Lượt nghe theo ngày</h3>${barsSVG(A.daily.map(d => d.plays), A.daily.map(d => d.d))}<div class="axis"><span>${A.daily[0].d.slice(5)}</span><span>${A.daily.at(-1).d.slice(5)}</span></div></div>
      <div class="adm-box"><h3>Giờ nghe nhiều nhất (giờ VN)</h3>${barsSVG(A.hours, A.hours.map((_, i) => i + ' giờ'))}<div class="axis"><span>0h</span><span>12h</span><span>23h</span></div></div></div>
     <div class="adm-cols"><div class="adm-box"><h3>Thể loại được nghe</h3>${hbar(A.genres.map(g => ({ ...g, genre: (THEME_LABEL[g.genre] || g.genre) })), 'genre', 'plays')}</div>
      <div class="adm-box"><h3>Nguồn phát</h3>${hbar(A.engines.map(e => ({ ...e, engine: ENG[e.engine] || e.engine })), 'engine', 'plays')}</div></div>
     <div class="adm-cols"><div class="adm-box"><h3>Bài nghe nhiều</h3>${A.top_tracks.map((t, i) => `<div class="hb2"><b>${i + 1}. ${esc(t.title)}</b><span>${esc(t.artist)} · ${t.plays} lượt · ${t.listeners} người</span></div>`).join('') || '<p class="sm">Chưa có dữ liệu</p>'}</div>
      <div class="adm-box"><h3>Nghệ sĩ nghe nhiều</h3>${A.top_artists.map((t, i) => `<div class="hb2"><b>${i + 1}. ${esc(t.artist)}</b><span>${t.plays} lượt · ${t.listeners} người</span></div>`).join('') || '<p class="sm">Chưa có dữ liệu</p>'}</div></div>
     <h2 class="sec">Người dùng nghe như thế nào</h2><input id="adm-q" class="admin-search" placeholder="Tìm theo tên hoặc email..." value="${esc(ADM.q)}">
     <div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Người dùng</th><th>Lượt</th><th>Thời gian nghe</th><th>Gần nhất</th><th>Gu nghe</th><th>Hết bài</th><th>Quyền / TT</th><th></th></tr></thead><tbody id="adm-users"></tbody></table></div>
     <h2 class="sec">Hoạt động mới nhất</h2><div class="adm-box">${A.recent.map(r => `<div class="feed"><b>${esc(r.name)}</b> nghe <i>${esc(r.title)}</i> — ${esc(r.artist)}<span>${esc(THEME_LABEL[r.genre] || '')} · ${Math.round(r.seconds)}s${r.completed ? ' ✓' : ''} · ${ago(r.last)}</span></div>`).join('') || '<p class="sm">Chưa có lượt nghe nào. Hãy nghe thử một bài khi đã đăng nhập.</p>'}</div>
     <p class="sm" style="margin-top:14px">Chỉ ghi nhận người dùng đã đăng nhập. Lượt tính khi nghe từ 5 giây trở lên.</p></div>`;
    const tb = $('#adm-users'), draw = () => {
      const q = ADM.q.toLowerCase();
      tb.innerHTML = A.users.filter(u => (u.name || '').toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q)).map(u => `<tr><td><b>${esc(u.name || '—')}</b><br><small>${esc(u.email || '')}</small></td><td>${u.plays}</td><td>${u.secs ? mins(u.secs) : '—'}</td><td>${ago(u.last_active)}</td>
       <td>${esc(u.top_artist || '—')}<br><small>${esc(THEME_LABEL[u.top_genre] || '')}</small></td><td>${u.plays ? Math.round(100 * u.done / u.plays) + '%' : '—'}</td>
       <td>${u.role === 'admin' ? 'Admin' : 'User'} · ${u.is_active ? 'Hoạt động' : '<span class="err">Đã khóa</span>'}</td>
       <td class="acts"><button class="btn sm" data-detail="${u.id}">Chi tiết</button><button class="btn sm" data-role-id="${u.id}" data-role="${u.role}">Đổi quyền</button><button class="btn sm" data-status-id="${u.id}" data-active="${u.is_active}">${u.is_active ? 'Khóa' : 'Mở khóa'}</button></td></tr>`).join('') || '<tr><td colspan="8">Không có người dùng</td></tr>';
    }; draw();
    $('#adm-q').oninput = e => { ADM.q = e.target.value.trim(); draw(); };
    $('#adm-days').onchange = e => { ADM.days = +e.target.value; SWX.viewAdmin(); };
    tb.onclick = async e => {
      const d = e.target.closest('[data-detail]'), r = e.target.closest('[data-role-id]'), s = e.target.closest('[data-status-id]');
      try {
        if (d) return userDetail(+d.dataset.detail);
        if (r) { const role = r.dataset.role === 'admin' ? 'user' : 'admin'; if (!confirm(`Đổi quyền người dùng #${r.dataset.roleId} thành ${role}?`)) return; await api(`/api/admin/users/${r.dataset.roleId}/role`, { method: 'POST', body: JSON.stringify({ role }) }); toast('Đã cập nhật quyền'); SWX.viewAdmin(); }
        if (s) { const on = s.dataset.active !== 'true'; if (!confirm(on ? 'Mở khóa tài khoản này?' : 'Khóa tài khoản này?')) return; await api(`/api/admin/users/${s.dataset.statusId}/status`, { method: 'POST', body: JSON.stringify({ is_active: on }) }); toast('Đã cập nhật trạng thái'); SWX.viewAdmin(); }
      } catch (er) { toast(er.message); }
    };
    clearInterval(window._adm); window._adm = setInterval(() => { if (location.hash !== '#/admin') return clearInterval(window._adm); if (document.activeElement.tagName !== 'INPUT' && $('#modal').classList.contains('hidden')) SWX.viewAdmin(); }, 30000);
  } catch (e) { view.innerHTML = emptyBox('🔒', 'Không mở được trang quản trị', 'Tài khoản của bạn có thể chưa có quyền Admin.'); }
};
const ENG = { preview: 'Bản nghe thử 30s', audius: 'Audius (đủ bài)', yt: 'YouTube (đủ bài)', upload: 'Tệp tải lên' };
const THEME_LABEL = { pop: 'Pop', hiphop: 'Hip-hop', rock: 'Rock', edm: 'EDM', rnb: 'R&B', jazz: 'Jazz', classical: 'Cổ điển', latin: 'Latin', reggae: 'Reggae', metal: 'Metal', alt: 'Alternative', lofi: 'Lo-fi', kpop: 'K-Pop', vpop: 'V-Pop', acoustic: 'Acoustic', ambient: 'Ambient' };
async function userDetail(id) {
  const D = await api(`/api/admin/users/${id}/activity`), u = D.user, m = $('#modal'); m.classList.remove('hidden');
  m.innerHTML = `<div class="mbox wide"><h2>${esc(u.name || '')}</h2><p class="sub">${esc(u.email || '')} · đăng ký ${new Date(u.created * 1000).toLocaleDateString('vi')} · ${esc(u.provider)}</p>
   <div class="admin-stats sm3"><div class="admin-card"><span>Lượt nghe</span><strong>${D.totals.plays}</strong></div><div class="admin-card"><span>Thời gian</span><strong style="font-size:18px">${mins(D.totals.secs)}</strong></div><div class="admin-card"><span>Bài yêu thích</span><strong>${D.likes}</strong></div></div>
   <div class="adm-box"><h3>Giờ nghe trong ngày</h3>${barsSVG(D.hours, D.hours.map((_, i) => i + ' giờ'), 70)}<div class="axis"><span>0h</span><span>12h</span><span>23h</span></div></div>
   <div class="adm-cols"><div class="adm-box"><h3>Bài nghe nhiều</h3>${D.top_tracks.map(t => `<div class="hb2"><b>${esc(t.title)}</b><span>${esc(t.artist)} · ${t.plays} lượt</span></div>`).join('') || '—'}</div>
   <div class="adm-box"><h3>Nghệ sĩ / thể loại</h3>${D.top_artists.map(t => `<div class="hb2"><b>${esc(t.artist)}</b><span>${t.plays} lượt</span></div>`).join('') || '—'}<div class="pills" style="margin-top:8px">${D.genres.map(g => `<span class="pill">${esc(THEME_LABEL[g.genre] || g.genre)} · ${g.plays}</span>`).join('')}</div></div></div>
   ${D.prefs.genres.length || D.prefs.artists.length ? `<p class="sm">Sở thích đã chọn: ${esc([...D.prefs.genres, ...D.prefs.artists].join(', '))}</p>` : ''}
   <div class="adm-box"><h3>Lịch sử gần đây</h3>${D.recent.map(r => `<div class="feed"><i>${esc(r.title)}</i> — ${esc(r.artist)}<span>${Math.round(r.seconds)}s${r.completed ? ' ✓' : ''} · ${ENG[r.engine] || ''} · ${ago(r.last)}</span></div>`).join('') || '—'}</div>
   <button class="btn pri" style="width:100%;margin-top:12px" id="ud-x">Đóng</button></div>`;
  $('#ud-x').onclick = () => m.classList.add('hidden'); m.onclick = e => { if (e.target === m) m.classList.add('hidden'); };
}

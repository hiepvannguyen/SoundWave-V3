/* SoundWave - giao dien (vanilla JS, khong can build) */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = s => { s = Math.floor(s || 0); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const COVER = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a2a55"/><stop offset="1" stop-color="#1c1c27"/></linearGradient></defs><rect width="100" height="100" fill="url(#g)"/><text x="50" y="62" font-size="44" text-anchor="middle" fill="#ffffff55">♪</text></svg>');
const GENRES = ['Pop', 'Rap/Hip Hop', 'Rock', 'Dance', 'R&B', 'Electro', 'Jazz', 'Classical', 'Latin', 'Reggae', 'Metal', 'Alternative'];

const S = { user: null, cfg: {}, queue: [], idx: -1, cur: null, shuffle: false, repeat: 0, liked: new Set(), beat: {}, mode: 'orig', tab: 'lyrics', mic: null };
const T = {}, CTX = {}; let ctxN = 0;
const audio = new Audio(); audio.preload = 'auto'; audio.volume = .8;

async function api(path, opt = {}) {
  const r = await fetch(path, { credentials: 'same-origin', ...opt, headers: { 'Content-Type': 'application/json', ...(opt.headers || {}) } });
  let j = {}; try { j = await r.json(); } catch { }
  if (!r.ok) throw Object.assign(new Error(j.error || 'Có lỗi xảy ra'), { status: r.status });
  return j;
}
function toast(m) { const d = document.createElement('div'); d.textContent = m; $('#toast').append(d); setTimeout(() => d.remove(), 3200); }
const reg = l => (l.forEach(t => T[t.key] = t), l);
function ctx(list) { const id = 'c' + (++ctxN); CTX[id] = list; return id; }
const imgOf = t => esc(t.cover || COVER);

/* ---------------- render helpers ---------------- */
function trackRows(list, { numbers = true } = {}) {
  reg(list); const c = ctx(list);
  return `<div class="list">` + list.map((t, i) => `
  <div class="row ${S.cur && S.cur.key === t.key ? 'cur' : ''}" data-play="${esc(t.key)}" data-ctx="${c}" data-i="${i}">
    <div class="n">${S.cur && S.cur.key === t.key ? '<span class="eq"><i></i><i></i><i></i></span>' : i + 1}</div>
    <img src="${imgOf(t)}" loading="lazy" alt="" onerror="this.src='${COVER}'">
    <div class="t"><b>${esc(t.title)}<span class="tag ${t.full ? 'full' : ''}">${t.full || S.cfg.fullplay ? 'FULL' : '30s'}</span></b>
      <span>${t.artist_id ? `<a href="#/artist/${t.artist_src}/${t.artist_id}">${esc(t.artist)}</a>` : esc(t.artist)}${t.album ? ' · ' + esc(t.album) : ''}</span></div>
    <button class="like ${S.liked.has(t.key) ? 'on' : ''}" data-like="${esc(t.key)}" title="Yêu thích">${S.liked.has(t.key) ? '♥' : '♡'}</button>
    <div class="d">${t.duration ? fmt(t.duration) : ''}</div><button class="more" data-more="${esc(t.key)}" title="Thêm tuỳ chọn">⋯</button>
  </div>`).join('') + `</div>`;
}
function trackCards(list) {
  reg(list); const c = ctx(list);
  return `<div class="hscroll">` + list.map((t, i) => `<div class="card" data-play="${esc(t.key)}" data-ctx="${c}" data-i="${i}" style="--i:${Math.min(i, 10)}">
    <div class="im"><img src="${imgOf(t)}" loading="lazy" alt="" onerror="this.src='${COVER}'"><div class="pb">▶</div></div>
    <b>${esc(t.title)}</b><span>${esc(t.artist)}</span></div>`).join('') + `</div>`;
}
function artistCards(list) {
  return `<div class="hscroll">` + list.map(a => `<a class="card art" href="#/artist/${a.src}/${a.id}">
    <div class="im"><img src="${esc(a.picture || COVER)}" loading="lazy" alt="" onerror="this.src='${COVER}'"></div>
    <b>${esc(a.name)}</b><span>Nghệ sĩ${a.fans ? ' · ' + Intl.NumberFormat('vi').format(a.fans) + ' fan' : ''}</span></a>`).join('') + `</div>`;
}
const loading = () => `<div class="loading"><div class="spin"></div></div>`;
const emptyBox = (ic, t, sub = '') => `<div class="empty"><div class="big">${ic}</div><b>${t}</b><p>${sub}</p></div>`;

/* ---------------- player ---------------- */
function playTrack(t, list, i, dir) {
  if (!t.url) return toast('Bài này không có bản nghe thử');
  SWX.flush(true);
  S.queue = (list || [t]).slice(); S.idx = i ?? S.queue.findIndex(x => x.key === t.key);
  S.dir = dir || 'next'; S.cur = t; S.mode = 'orig'; T[t.key] = t;
  uiTrack(); loadLyrics(t); SWX.start(t); SWX.onTrack(t);
  if (S.user) api('/api/history', { method: 'POST', body: JSON.stringify(t) }).catch(() => { });
}
function next(auto) {
  if (!S.queue.length) return;
  if (auto && S.repeat === 2) { SWX.seek(0); SWX.play(); return; }
  let i = S.shuffle ? Math.floor(Math.random() * S.queue.length) : S.idx + 1;
  if (i >= S.queue.length) { if (S.repeat === 1 || !auto) i = 0; else { uiPlay(); return; } }
  playTrack(S.queue[i], S.queue, i, 'next');
}
function prev() {
  if (SWX.cur() > 4) { SWX.seek(0); return; }
  const i = S.idx - 1 < 0 ? S.queue.length - 1 : S.idx - 1; if (S.queue[i]) playTrack(S.queue[i], S.queue, i, 'prev');
}
const toggle = () => SWX.toggle();

function uiTrack() {
  const t = S.cur; if (!t) return;
  $('#p-track').innerHTML = `<img src="${imgOf(t)}" alt="" onerror="this.src='${COVER}'"><div class="t"><b>${esc(t.title)}</b><span>${esc(t.artist)}</span></div>
   <button class="like ${S.liked.has(t.key) ? 'on' : ''}" data-like="${esc(t.key)}">${S.liked.has(t.key) ? '♥' : '♡'}</button>`;
  $('#b-mode').hidden = false; modeBtn();
  SWX.cover(t.cover || COVER); $('#np-title').textContent = t.title;
  $('#np-artist').innerHTML = t.artist_id ? `<a href="#/artist/${t.artist_src}/${t.artist_id}" onclick="closeNP()">${esc(t.artist)}</a>` : esc(t.artist);
  $('#np-bg').style.backgroundImage = `url("${t.cover || ''}")`;
  const l = $('#np-like'); l.classList.toggle('on', S.liked.has(t.key)); l.textContent = S.liked.has(t.key) ? '♥ Đã thích' : '♡ Thích';
  document.title = `${t.title} · ${t.artist}`;
  $$('.row').forEach(r => r.classList.toggle('cur', r.dataset.play === t.key));
  if ('mediaSession' in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.artist, album: t.album || '', artwork: t.cover ? [{ src: t.cover, sizes: '500x500' }] : [] });
  }
  if (!$('#np').classList.contains('hidden')) npTab(S.tab);
  if (window.SHELL) SHELL.onTrack();
}
function modeBtn() {
  const b = $('#b-mode'); const m = S.mode;
  b.textContent = m === 'beat' ? '🎤 Đang hát (beat)' : m === 'vocals' ? '🎤 Chỉ giọng' : '🎤 Karaoke';
  b.classList.toggle('beat', m !== 'orig');
}
function uiPlay() {
  const p = !SWX.paused();
  $('#b-play').innerHTML = p ? IC.pause : IC.play; $('#np-play').textContent = p ? '⏸' : '▶';
  document.body.classList.toggle('paused', !p);
}
const setP = (el, v) => el.style.setProperty('--p', v + '%');
audio.addEventListener('play', uiPlay); audio.addEventListener('pause', uiPlay);
audio.addEventListener('ended', () => next(true));
audio.addEventListener('error', () => { if (S.cur) toast('Không phát được bài này (kiểm tra kết nối mạng)'); });
function tick() {
  const d = SWX.dur(), c = SWX.cur(); const v = d ? c / d * 1000 : 0;
  if (!seeking) { $('#seek').value = v; setP($('#seek'), v / 10); $('#np-seek').value = v; setP($('#np-seek'), v / 10); }
  $('#t-cur').textContent = fmt(c); $('#t-dur').textContent = fmt(d); syncLyrics(c);
}
audio.addEventListener('timeupdate', tick);
let seeking = false;
['#seek', '#np-seek'].forEach(id => {
  const el = $(id);
  el.addEventListener('pointerdown', () => seeking = true); el.addEventListener('pointerup', () => seeking = false);
  el.addEventListener('input', () => { setP(el, el.value / 10); if (SWX.dur()) SWX.seek(el.value / 1000 * SWX.dur()); });
});
$('#vol').addEventListener('input', e => { SWX.vol(e.target.value / 100); setP(e.target, e.target.value); });
setP($('#vol'), 80);
$('#b-play').onclick = $('#np-play').onclick = toggle;
$('#b-next').onclick = $('#np-next').onclick = () => next(false);
$('#b-prev').onclick = $('#np-prev').onclick = prev;
$('#b-shuffle').onclick = e => { S.shuffle = !S.shuffle; e.currentTarget.classList.toggle('on', S.shuffle); };
$('#b-repeat').onclick = e => { S.repeat = (S.repeat + 1) % 3; const b = e.currentTarget; b.classList.toggle('on', S.repeat > 0); b.innerHTML = S.repeat === 2 ? IC.repeat1 : IC.repeat; };
$('#b-np').onclick = $('#p-track').onclick = e => { if (e.target.closest('.like')) return; openNP(); };
$('#b-mode').onclick = () => openNP('karaoke');
$('#np-like').onclick = () => S.cur && toggleLike(S.cur.key);
if ('mediaSession' in navigator) {
  navigator.mediaSession.setActionHandler('play', toggle); navigator.mediaSession.setActionHandler('pause', toggle);
  navigator.mediaSession.setActionHandler('nexttrack', () => next(false)); navigator.mediaSession.setActionHandler('previoustrack', prev);
}
document.addEventListener('keydown', e => {
  if (['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
  if (e.code === 'Space') { e.preventDefault(); toggle(); }
  if (e.code === 'ArrowRight' && e.shiftKey) next(false);
  if (e.code === 'ArrowLeft' && e.shiftKey) prev();
});

/* ---------------- likes ---------------- */
async function toggleLike(key) {
  if (!S.user) return openAuth('login', 'Đăng nhập để lưu bài hát yêu thích');
  const t = T[key]; if (!t) return; const on = !S.liked.has(key);
  on ? S.liked.add(key) : S.liked.delete(key);
  $$(`[data-like="${CSS.escape(key)}"]`).forEach(b => { b.classList.toggle('on', on); b.textContent = on ? '♥' : '♡'; });
  if (S.cur && S.cur.key === key) { const l = $('#np-like'); l.classList.toggle('on', on); l.textContent = on ? '♥ Đã thích' : '♡ Thích'; }
  try { on ? await api('/api/likes', { method: 'POST', body: JSON.stringify(t) }) : await api('/api/likes?key=' + encodeURIComponent(key), { method: 'DELETE' }); }
  catch { toast('Không lưu được, thử lại sau'); }
  if (window.SHELL) SHELL.libSoon();
}

/* ---------------- lyrics ---------------- */
const L = { key: null, synced: [], plain: '', state: 'none', idx: -1 };
async function loadLyrics(t, override) {
  L.key = t.key; L.synced = []; L.plain = ''; L.state = 'loading'; L.idx = -1; renderLyrics();
  try {
    const q = new URLSearchParams({ title: override?.title || t.title, artist: override?.artist ?? t.artist, duration: t.full ? '' : '' });
    const r = await api('/api/lyrics?' + q); if (L.key !== t.key) return;
    L.synced = r.synced; L.plain = r.plain; L.state = (r.synced.length || r.plain) ? 'ok' : 'none';
  } catch { L.state = 'none'; }
  renderLyrics();
}
function lyricsHTML() {
  if (L.state === 'loading') return loading();
  if (L.state === 'none') return `<div class="empty"><div class="big">📝</div><b>Chưa tìm thấy lời bài này</b><p>Bạn có thể nhập lại tên bài / ca sĩ ở tab Karaoke để tìm lời.</p></div>`;
  if (L.synced.length) return `<div class="lyr" data-synced="1">${L.synced.map((l, i) => `<p data-t="${l.t}" data-i="${i}">${esc(l.text) || '♪'}</p>`).join('')}</div>`;
  return `<div class="lyr plain">${L.plain.split('\n').map(l => `<p>${esc(l) || '&nbsp;'}</p>`).join('')}</div>`;
}
function renderLyrics() { $$('.lyr-slot').forEach(el => el.innerHTML = lyricsHTML()); syncLyrics(audio.currentTime, true); }
function syncLyrics(c, force) {
  if (!L.synced.length) return;
  let i = -1; for (let k = 0; k < L.synced.length; k++) { if (L.synced[k].t <= c + .2) i = k; else break; }
  if (i === L.idx && !force) return; L.idx = i;
  $$('.lyr[data-synced]').forEach(box => {
    const ps = box.children;
    for (let k = 0; k < ps.length; k++) { ps[k].classList.toggle('act', k === i); ps[k].classList.toggle('past', k < i); }
    const a = ps[i]; if (a && box.offsetParent) { const sc = box.closest('.np-right'); if (sc) sc.scrollTo({ top: a.offsetTop - sc.clientHeight / 2 + a.clientHeight / 2, behavior: force ? 'auto' : 'smooth' }); }
  });
}

/* ---------------- now playing overlay ---------------- */
function openNP(tab) { if (!S.cur) return; $('#np').classList.remove('hidden'); npTab(tab || S.tab); }
function closeNP() { $('#np').classList.add('hidden'); }
window.closeNP = closeNP;
$('#np-close').onclick = closeNP;
$('#np-tabs').onclick = e => { const b = e.target.closest('button'); if (b) npTab(b.dataset.tab); };
async function npTab(tab) {
  S.tab = tab; const t = S.cur; if (!t) return;
  $$('#np-tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  const pane = $('#np-pane'); pane.scrollTop = 0;
  if (tab === 'lyrics') { pane.innerHTML = `<div class="lyr-slot"></div>`; renderLyrics(); }
  else if (tab === 'karaoke') { karaokePane(pane); }
  else if (tab === 'mv') {
    pane.innerHTML = loading();
    const q = `${t.title} ${t.artist} official music video`;
    const r = await api('/api/videos?kind=mv&q=' + encodeURIComponent(q)).catch(() => null); if (S.tab !== 'mv') return;
    pane.innerHTML = videoHTML(r, 'Video nhạc (MV)', 'Mở trên YouTube', 'youtube');
  } else if (tab === 'social') {
    pane.innerHTML = loading();
    const q = `${t.title} ${t.artist}`;
    const r = await api('/api/videos?kind=social&q=' + encodeURIComponent(q)).catch(() => null); if (S.tab !== 'social') return;
    const lk = r?.links || {};
    pane.innerHTML = `<h3>Video dùng bản nhạc này trên mạng xã hội</h3><p style="color:var(--mut);margin:6px 0 14px">TikTok, Instagram, Facebook không cho phép nhúng kết quả tìm kiếm tự do, nên SoundWave mở thẳng trang tìm kiếm của từng mạng cho bài này:</p>
    <div class="socials" style="margin-bottom:20px">
      <a class="pill" target="_blank" rel="noopener" href="${esc(lk.tiktok)}">🎵 TikTok</a><a class="pill" target="_blank" rel="noopener" href="${esc(lk.instagram)}">📸 Instagram Reels</a>
      <a class="pill" target="_blank" rel="noopener" href="${esc(lk.facebook)}">👍 Facebook</a><a class="pill" target="_blank" rel="noopener" href="${esc(lk.shorts)}">▶ YouTube Shorts</a></div>` +
      (r && r.items.length ? `<h3 style="margin-bottom:10px">Shorts / clip ngắn trên YouTube</h3><div class="vgrid">${r.items.map(v => `<div class="vwrap"><iframe loading="lazy" allowfullscreen src="https://www.youtube-nocookie.com/embed/${esc(v.id)}"></iframe></div>`).join('')}</div>`
        : r?.need_key ? `<div class="notice">Muốn xem clip ngắn ngay trong app, thêm <b>YOUTUBE_API_KEY</b> (miễn phí) khi chạy server. Xem README.</div>` : '');
  } else if (['vibe', 'fashion', 'movie'].includes(tab)) { SWX.insightPane(tab, pane);
  } else if (tab === 'artist') {
    if (!t.artist_id) { pane.innerHTML = emptyBox('🎤', 'Không có thông tin nghệ sĩ'); return; }
    pane.innerHTML = loading();
    try { const a = await api(`/api/artist/${t.artist_src}/${t.artist_id}`); if (S.tab !== 'artist') return; pane.innerHTML = artistHTML(a); }
    catch { pane.innerHTML = emptyBox('😕', 'Không tải được thông tin nghệ sĩ'); }
  }
}
function videoHTML(r, title, linkText, linkKey) {
  if (r && r.items.length) return `<h3 style="margin-bottom:12px">${title}</h3><div class="vwrap" id="vmain"><iframe allowfullscreen allow="autoplay;encrypted-media;picture-in-picture" src="https://www.youtube-nocookie.com/embed/${esc(r.items[0].id)}"></iframe></div>
   <h3 style="margin:18px 0 10px">Video khác</h3><div class="vgrid">${r.items.slice(1).map(v => `<div class="vcard" onclick="document.querySelector('#vmain iframe').src='https://www.youtube-nocookie.com/embed/${esc(v.id)}?autoplay=1'"><img src="${esc(v.thumb)}" alt=""><b>${esc(v.title)}</b><span>${esc(v.channel)}</span></div>`).join('')}</div>`;
  return `<h3>${title}</h3><div class="notice" style="margin-top:12px">${r?.need_key ? 'Để xem MV ngay trong app, thêm <b>YOUTUBE_API_KEY</b> (miễn phí từ Google Cloud) khi chạy server — xem README.' : 'Không tìm thấy video phù hợp.'}</div>
   ${r ? `<a class="btn pri" target="_blank" rel="noopener" href="${esc(r.links[linkKey])}">▶ ${linkText}</a>` : ''}`;
}

/* ---------------- KARAOKE ---------------- */
function karaokePane(pane) {
  const t = S.cur, b = S.beat[t.key];
  pane.innerHTML = `
  <div class="kbox"><h3>🎤 Chế độ Karaoke — tách beat</h3>
    <p class="m">Tách giọng ca sĩ khỏi nhạc nền để bạn tự hát. ${t.full ? '' : 'Bài này là bản nghe thử 30 giây nên beat cũng dài 30 giây (bài FULL từ Audius hoặc file bạn tải lên sẽ tách trọn bài).'}</p>
    <div id="k-ctl">${b ? karaokeCtl(b) : `<button class="btn pri" id="k-make">✂ Tách beat bài này</button>`}</div></div>
  <div class="kbox"><h3>🎙 Micro</h3><p class="m">Hát cùng beat và nghe lại giọng mình. <b>Hãy đeo tai nghe</b> để tránh hú.</p>
    <button class="btn sm" id="k-mic">${S.mic ? 'Tắt micro' : 'Bật micro'}</button>
    <label style="margin-left:10px;font-size:13px;color:var(--mut)"><input type="checkbox" id="k-echo" ${S.mic?.echo ? 'checked' : ''}> Vang</label>
    <div style="display:flex;gap:10px;align-items:center;margin-top:10px;font-size:13px;color:var(--mut)">Âm lượng mic <input type="range" id="k-mgain" min="0" max="200" value="${S.mic ? S.mic.gain.gain.value * 100 : 100}"></div></div>
  <div class="kbox"><h3>Sai lời bài hát?</h3><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
    <input id="k-lt" class="field" style="flex:1;min-width:140px;background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:10px" placeholder="Tên bài" value="${esc(t.title)}">
    <input id="k-la" class="field" style="flex:1;min-width:140px;background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:10px" placeholder="Ca sĩ" value="${esc(t.artist)}">
    <button class="btn sm" id="k-ls">Tìm lời</button></div></div>
  <div class="lyr-slot"></div>`;
  renderLyrics();
  const mk = $('#k-make'); if (mk) mk.onclick = () => makeBeat(t);
  bindKaraokeCtl();
  $('#k-ls').onclick = () => loadLyrics(t, { title: $('#k-lt').value, artist: $('#k-la').value });
  $('#k-mic').onclick = async () => { await toggleMic(); karaokePane(pane); };
  $('#k-echo').onchange = e => { if (S.mic) setEcho(e.target.checked); };
  $('#k-mgain').oninput = e => { if (S.mic) S.mic.gain.gain.value = e.target.value / 100; };
}
function karaokeCtl(b) {
  return `<div class="seg" id="k-seg"><button data-m="orig" class="${S.mode === 'orig' ? 'on' : ''}">Bản gốc</button><button data-m="beat" class="${S.mode === 'beat' ? 'on' : ''}">Beat (không giọng)</button>${b.vocals ? `<button data-m="vocals" class="${S.mode === 'vocals' ? 'on' : ''}">Chỉ giọng</button>` : ''}</div>
  <p class="m" style="margin:8px 0 0">${b.engine === 'demucs' ? '✓ Tách bằng AI (Demucs) — chất lượng cao.' : 'Tách cơ bản (ffmpeg): giữ bass/trống, loại giọng ở giữa; còn sót chút tiếng. Cài Demucs để tách sạch hơn (xem README).'}</p>`;
}
function bindKaraokeCtl() {
  const seg = $('#k-seg'); if (seg) seg.onclick = e => { const m = e.target.dataset.m; if (m) { setMode(m); $$('#k-seg button').forEach(x => x.classList.toggle('on', x.dataset.m === m)); } };
}
function setMode(m) {
  const t = S.cur, b = S.beat[t.key]; if (!b) return;
  if (m === 'orig' && t._full && t._full.kind === 'yt') { S.mode = 'orig'; modeBtn(); SWX.start(t); return; }
  const url = m === 'beat' ? b.urls.beat : m === 'vocals' ? b.urls.vocals : (t.src === 'upload' ? b.urls.original : SWX.srcUrl(t));
  const pos = SWX.cur(), was = !SWX.paused(); SWX.stopYT(); S.mode = m; audio.src = url;
  audio.addEventListener('loadedmetadata', () => { try { audio.currentTime = pos; } catch { } if (was) audio.play().catch(() => { }); }, { once: true });
  modeBtn();
}
async function pollJob(jid, onTick) {
  for (; ;) {
    const j = await api('/api/karaoke/job/' + jid); onTick(j);
    if (j.status === 'done' || j.status === 'error') return j;
    await new Promise(r => setTimeout(r, 1500));
  }
}
const STATUS = { queued: 'Đang xếp hàng…', downloading: 'Đang lấy file nhạc…', separating: 'Đang tách giọng và beat… (có thể mất vài chục giây)' };
async function makeBeat(t) {
  const ctl = $('#k-ctl'); ctl.innerHTML = `<p class="m" id="k-st">Đang gửi yêu cầu…</p><div class="prog"><i></i></div>`;
  try {
    const { job } = await api('/api/karaoke/from-track', { method: 'POST', body: JSON.stringify({ url: new URL(SWX.srcUrl(t), location.href).href, title: t.title }) });
    const j = await pollJob(job, j => { const s = $('#k-st'); if (s) s.textContent = STATUS[j.status] || j.status; });
    if (j.status === 'error') { ctl.innerHTML = `<p class="err">${esc(j.error)}</p><button class="btn pri" id="k-make">Thử lại</button>`; $('#k-make').onclick = () => makeBeat(t); return; }
    S.beat[t.key] = { urls: j.urls, engine: j.engine, vocals: j.vocals };
    toast('Tách beat xong! Bấm "Beat" để hát 🎤');
    if (S.cur && S.cur.key === t.key && S.tab === 'karaoke') { ctl.innerHTML = karaokeCtl(S.beat[t.key]); bindKaraokeCtl(); setMode('beat'); $$('#k-seg button').forEach(x => x.classList.toggle('on', x.dataset.m === 'beat')); }
  } catch (e) { ctl.innerHTML = `<p class="err">${esc(e.message)}</p><button class="btn pri" id="k-make">Thử lại</button>`; $('#k-make').onclick = () => makeBeat(t); }
}
async function toggleMic() {
  if (S.mic) { S.mic.stream.getTracks().forEach(x => x.stop()); S.mic.ctx.close(); S.mic = null; return; }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    const ctx = new (window.AudioContext || window.webkitAudioContext)(); const src = ctx.createMediaStreamSource(stream);
    const gain = ctx.createGain(); gain.gain.value = 1; src.connect(gain); gain.connect(ctx.destination);
    const delay = ctx.createDelay(1); delay.delayTime.value = .16; const fb = ctx.createGain(); fb.gain.value = .35; const wet = ctx.createGain(); wet.gain.value = 0;
    gain.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(ctx.destination);
    S.mic = { stream, ctx, gain, wet, echo: false };
  } catch { toast('Không bật được micro — hãy cho phép quyền micro (cần HTTPS hoặc localhost)'); }
}
function setEcho(on) { S.mic.echo = on; S.mic.wet.gain.value = on ? .5 : 0; }

/* ---------------- artist ---------------- */
function artistHTML(a) {
  reg(a.tracks || []);
  const so = a.socials || {}, nf = n => Intl.NumberFormat('vi').format(n);
  const sl = [];
  if (a.link) sl.push(`<a class="pill" target="_blank" rel="noopener" href="${esc(a.link)}">🔗 ${a.src === 'deezer' ? 'Deezer' : 'Audius'}</a>`);
  if (so.instagram) sl.push(`<a class="pill" target="_blank" rel="noopener" href="https://instagram.com/${esc(so.instagram)}">📸 Instagram</a>`);
  if (so.tiktok) sl.push(`<a class="pill" target="_blank" rel="noopener" href="https://tiktok.com/@${esc(so.tiktok)}">🎵 TikTok</a>`);
  if (so.twitter) sl.push(`<a class="pill" target="_blank" rel="noopener" href="https://x.com/${esc(so.twitter)}">𝕏 Twitter</a>`);
  if (so.website) sl.push(`<a class="pill" target="_blank" rel="noopener" href="${esc(/^https?:/.test(so.website) ? so.website : 'https://' + so.website)}">🌐 Website</a>`);
  const q = encodeURIComponent(a.name);
  sl.push(`<a class="pill" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${q}">▶ YouTube</a>`);
  sl.push(`<a class="pill" target="_blank" rel="noopener" href="https://www.tiktok.com/search?q=${q}">TikTok</a>`);
  return `<div class="ahead"><img src="${esc(a.picture || COVER)}" alt="" onerror="this.src='${COVER}'"><div><span style="color:var(--mut);font-weight:700;font-size:13px">NGHỆ SĨ</span><h1>${esc(a.name)}</h1>
    <p class="meta">${a.fans != null ? nf(a.fans) + (a.src === 'deezer' ? ' người hâm mộ' : ' người theo dõi') : ''}${a.albums_count ? ' · ' + a.albums_count + (a.src === 'deezer' ? ' album' : ' bài hát') : ''}</p>
    ${a.tracks?.length ? `<button class="btn pri" data-play-all="${ctx(a.tracks)}">▶ Phát nhạc</button>` : ''}</div></div>
  ${a.bio ? `<div class="bio"><b>Tiểu sử</b><p style="margin-top:6px">${esc(a.bio.text)}</p>${a.bio.url ? `<p style="margin-top:8px"><a target="_blank" rel="noopener" href="${esc(a.bio.url)}">Đọc thêm trên Wikipedia ↗</a></p>` : ''}</div>` : `<div class="bio" style="color:var(--mut)">Chưa có tiểu sử cho nghệ sĩ này.</div>`}
  <div class="socials">${sl.join('')}</div>
  ${a.tracks?.length ? `<h2 class="sec">Bài hát nổi bật</h2>${trackRows(a.tracks)}` : ''}
  ${a.albums?.length ? `<h2 class="sec">Album</h2><div class="hscroll">${a.albums.map(x => `<a class="card" href="#/album/${x.id}"><div class="im"><img src="${esc(x.cover || COVER)}" loading="lazy" alt=""></div><b>${esc(x.title)}</b><span>${esc(x.year)} · ${esc(x.type || '')}</span></a>`).join('')}</div>` : ''}
  ${a.related?.length ? `<h2 class="sec">Nghệ sĩ tương tự</h2>${artistCards(a.related)}` : ''}
  <div id="artist-style"></div>`;
}

/* ---------------- views ---------------- */
const view = $('#view');
async function viewHome() {
  const hr = new Date().getHours(), g = hr < 11 ? 'Chào buổi sáng' : hr < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
  view.innerHTML = `<div class="hero"><h1>${g}${S.user ? ', ' + esc(S.user.name.split(' ').pop()) : ''} 👋</h1><p>Nghe nhạc online, xem MV, tìm hiểu nghệ sĩ và biến mọi bài hát thành beat karaoke để tự hát.</p>
   <div class="row"><a class="btn pri" href="#/karaoke">🎤 Tách beat karaoke</a>${S.user ? '' : '<button class="btn" id="h-login">Đăng nhập / Đăng ký</button>'}</div></div><div id="home-body">${loading()}</div>`;
  const hl = $('#h-login'); if (hl) hl.onclick = () => openAuth('login');
  let h, rec = null;
  try { h = await api('/api/home'); } catch { $('#home-body').innerHTML = emptyBox('📡', 'Không có kết nối mạng', 'Hãy kiểm tra wifi rồi tải lại trang.'); return; }
  if (S.user) rec = await api('/api/recommend').catch(() => null);
  if (location.hash && !/^#\/?$/.test(location.hash)) return;
  let html = '';
  if (S.user) html += rec?.tracks?.length ? `<h2 class="sec">Dành cho bạn</h2>${trackCards(rec.tracks)}` : `<div class="notice" style="background:var(--bg3)">Chọn thể loại / nghệ sĩ yêu thích ở <a href="#/library/prefs" style="color:var(--ac)"><b>Thư viện → Sở thích</b></a> để nhận gợi ý riêng.</div>`;
  if (h.audius.length) html += `<h2 class="sec">Thịnh hành · nghe trọn bài <small>Audius</small></h2>${trackCards(h.audius)}`;
  if (h.deezer.length) html += `<h2 class="sec">Bảng xếp hạng hôm nay <small>nghe thử 30s</small></h2>${trackRows(h.deezer.slice(0, 15))}`;
  if (h.artists.length) html += `<h2 class="sec">Nghệ sĩ đang hot</h2>${artistCards(h.artists)}`;
  $('#home-body').innerHTML = html || emptyBox('🎧', 'Chưa tải được nhạc');
}

let searchTimer;
let searchController = null;
let searchRequestId = 0;

function cancelSearchRequest() {
  clearTimeout(searchTimer);
  if (searchController) {
    searchController.abort();
    searchController = null;
  }
  searchRequestId++;
}

async function viewSearch(q) {
  clearTimeout(searchTimer);

  if (searchController) {
    searchController.abort();
    searchController = null;
  }

  const requestId = ++searchRequestId;

  view.innerHTML = q
    ? loading()
    : `<h2 class="sec">Duyệt theo thể loại</h2><div class="chips">${GENRES.map(g => `<a class="chip" href="#/search/${encodeURIComponent(g)}">${g}</a>`).join('')}</div>${emptyBox('🔎', 'Tìm bài hát, nghệ sĩ', 'Gõ vào ô tìm kiếm phía trên.')}`;

  if (!q) return;

  const controller = new AbortController();
  searchController = controller;

  try {
    const r = await api(
      '/api/search?q=' + encodeURIComponent(q),
      { signal: controller.signal }
    );

    if (requestId !== searchRequestId) return;

    const currentQ = decodeURIComponent(
      (location.hash.split('/')[2] || '')
    );

    if (currentQ !== q) return;

    view.innerHTML =
      `<h2 class="sec">Kết quả cho “${esc(q)}”</h2>` +
      (r.artists.length
        ? `<h2 class="sec" style="font-size:18px">Nghệ sĩ</h2>${artistCards(r.artists)}`
        : '') +
      (r.tracks.length
        ? `<h2 class="sec" style="font-size:18px">Bài hát</h2>${trackRows(r.tracks)}`
        : emptyBox('😕', 'Không tìm thấy bài hát nào'));

  } catch (e) {
    if (e.name === 'AbortError' || requestId !== searchRequestId) return;

    view.innerHTML = emptyBox(
      '📡',
      'Không tìm kiếm được',
      'Kiểm tra kết nối mạng.'
    );

  } finally {
    if (requestId === searchRequestId) {
      searchController = null;
    }
  }
}
async function viewArtist(src, id) {
  view.innerHTML = loading();
  try { const a = await api(`/api/artist/${src}/${id}`); view.innerHTML = artistHTML(a); SWX.artistStyle(a); } catch { view.innerHTML = emptyBox('😕', 'Không tải được nghệ sĩ'); }
}
async function viewAlbum(id) {
  view.innerHTML = loading();
  try {
    const a = await api('/api/album/' + id); reg(a.tracks);
    view.innerHTML = `<div class="ahead"><img style="border-radius:16px" src="${esc(a.cover || COVER)}" alt=""><div><span style="color:var(--mut);font-weight:700;font-size:13px">ALBUM</span><h1 style="font-size:40px">${esc(a.title)}</h1><p class="meta">${a.artist_id ? `<a href="#/artist/deezer/${a.artist_id}">${esc(a.artist)}</a>` : esc(a.artist || '')}</p><button class="btn pri" data-play-all="${ctx(a.tracks)}">▶ Phát album</button></div></div>${trackRows(a.tracks)}`;
  } catch { view.innerHTML = emptyBox('😕', 'Không tải được album'); }
}
async function viewLibrary(tab = 'likes') {
  if (!S.user) { view.innerHTML = emptyBox('🔒', 'Đăng nhập để dùng Thư viện', 'Lưu bài yêu thích, lịch sử nghe và sở thích cá nhân.') + `<p style="text-align:center"><button class="btn pri" id="l-login">Đăng nhập</button></p>`; $('#l-login').onclick = () => openAuth('login'); return; }
  const tabs = `<div class="tabs">${[['likes', '♥ Yêu thích'], ['history', '◷ Đã nghe'], ['prefs', '⚙ Sở thích']].map(([k, n]) => `<a class="chip ${tab === k ? 'on' : ''}" href="#/library/${k}">${n}</a>`).join('')}</div>`;
  view.innerHTML = tabs + loading();
  if (tab === 'prefs') {
    const p = await api('/api/prefs').catch(() => ({ genres: [], artists: [] })); const sel = new Set(p.genres);
    view.innerHTML = tabs + `<h2 class="sec" style="margin-top:6px">Thể loại bạn thích</h2><div class="chips" id="pg">${GENRES.map(g => `<span class="chip ${sel.has(g) ? 'on' : ''}" data-g="${esc(g)}">${esc(g)}</span>`).join('')}</div>
     <h2 class="sec">Nghệ sĩ yêu thích</h2><div class="field"><input id="pa" placeholder="Ví dụ: Sơn Tùng M-TP, Taylor Swift, BTS" value="${esc(p.artists.join(', '))}"><label>Ngăn cách bằng dấu phẩy</label></div>
     <button class="btn pri" id="ps">Lưu sở thích</button>`;
    $('#pg').onclick = e => { const c = e.target.closest('[data-g]'); if (c) { c.classList.toggle('on'); c.classList.contains('on') ? sel.add(c.dataset.g) : sel.delete(c.dataset.g); } };
    $('#ps').onclick = async () => { await api('/api/prefs', { method: 'PUT', body: JSON.stringify({ genres: [...sel], artists: $('#pa').value.split(',').map(s => s.trim()).filter(Boolean) }) }); toast('Đã lưu sở thích ✓'); };
    return;
  }
  try {
    const r = await api('/api/' + (tab === 'history' ? 'history' : 'likes')); if (tab === 'likes') r.tracks.forEach(t => S.liked.add(t.key));
    view.innerHTML = tabs + (r.tracks.length ? trackRows(r.tracks) : emptyBox(tab === 'likes' ? '♡' : '🎧', tab === 'likes' ? 'Chưa có bài yêu thích' : 'Chưa nghe bài nào', 'Hãy bấm ♡ hoặc phát một bài hát.'));
  } catch { view.innerHTML = tabs + emptyBox('😕', 'Không tải được dữ liệu'); }
}
function viewKaraoke() {
  view.innerHTML = `<div class="hero"><h1>🎤 Tách beat karaoke</h1><p>Tải lên bài hát của bạn (mp3, wav, m4a, flac…) — SoundWave tách giọng ca sĩ ra khỏi nhạc nền để bạn hát. Lời bài hát chạy theo nhạc nếu tìm thấy.</p></div>
  <div class="drop" id="drop"><div class="big">📁</div><b>Kéo thả file nhạc vào đây</b><p style="color:var(--mut)">hoặc bấm để chọn file (tối đa 80MB)</p><input type="file" id="kf" accept="audio/*,.mp3,.wav,.m4a,.flac,.ogg,.opus,.aac" hidden></div>
  <div id="kstat"></div>
  <p style="color:var(--mut);font-size:13px;margin-top:16px">Mẹo: với bài hát trong app, mở trình phát lớn rồi chọn tab <b>🎤 Karaoke</b> để tách beat ngay bài đang nghe. Chỉ dùng cho nhạc bạn có quyền sử dụng và mục đích cá nhân.</p>`;
  const drop = $('#drop'), inp = $('#kf');
  drop.onclick = () => inp.click();
  drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); }; drop.ondragleave = () => drop.classList.remove('over');
  drop.ondrop = e => { e.preventDefault(); drop.classList.remove('over'); if (e.dataTransfer.files[0]) upload(e.dataTransfer.files[0]); };
  inp.onchange = () => inp.files[0] && upload(inp.files[0]);
  async function upload(f) {
    const st = $('#kstat'); st.innerHTML = `<div class="kbox" style="background:var(--bg3);margin-top:16px"><b>${esc(f.name)}</b><p class="m" id="u-st" style="margin-top:6px">Đang tải lên…</p><div class="prog"><i></i></div></div>`;
    try {
      const fd = new FormData(); fd.append('file', f);
      const r = await fetch('/api/karaoke/upload', { method: 'POST', body: fd, credentials: 'same-origin' }); const jj = await r.json(); if (!r.ok) throw new Error(jj.error);
      const j = await pollJob(jj.job, j => { const s = $('#u-st'); if (s) s.textContent = STATUS[j.status] || j.status; });
      if (j.status === 'error') throw new Error(j.error);
      const name = f.name.replace(/\.[^.]+$/, '');
      const t = { key: 'up:' + jj.job, src: 'upload', id: jj.job, title: name, artist: 'Tệp của bạn', cover: null, duration: 0, url: j.urls.original, full: true };
      T[t.key] = t; S.beat[t.key] = { urls: j.urls, engine: j.engine, vocals: j.vocals };
      st.innerHTML = `<div class="kbox" style="background:var(--bg3);margin-top:16px"><b>✓ Đã tách xong: ${esc(name)}</b><p class="m" style="margin:6px 0 12px">${j.engine === 'demucs' ? 'Tách bằng AI Demucs.' : 'Tách cơ bản bằng ffmpeg.'} Bấm để bắt đầu hát:</p>
        <button class="btn pri" id="u-go">🎤 Hát với beat</button> <button class="btn" id="u-orig">▶ Nghe bản gốc</button></div>`;
      $('#u-go').onclick = () => { playTrack(t, [t], 0); setMode('beat'); openNP('karaoke'); };
      $('#u-orig').onclick = () => playTrack(t, [t], 0);
    } catch (e) { st.innerHTML = `<p class="err" style="margin-top:14px">${esc(e.message)}</p>`; }
  }
}

/* ---------------- auth ---------------- */
function openAuth(mode = 'login', msg = '', err = '') {
  const m = $('#modal'); m.classList.remove('hidden'); const reg_ = mode === 'register';
  m.innerHTML = `<div class="mbox"><h2>${reg_ ? 'Tạo tài khoản' : 'Đăng nhập'}</h2><p class="sub">${esc(msg) || 'Lưu yêu thích, lịch sử nghe và sở thích của bạn.'}</p>
   <a class="sbtn g" href="/auth/google"><svg width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z"/><path fill="#FBBC05" d="M10.5 28.7a14.500 14.500 0 010-9.400l-7.900-6.100a24 24 0 000 21.600l7.900-6.100z"/><path fill="#34A853" d="M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.600-5.900c-2.100 1.400-4.900 2.300-8.300 2.300-6.300 0-11.600-4.100-13.500-9.800l-7.900 6.100C6.500 42.600 14.600 48 24 48z"/></svg>Tiếp tục với Google</a>
   <a class="sbtn f" href="/auth/facebook"><b style="font-size:18px">f</b> Tiếp tục với Facebook</a>
   <div class="or">hoặc dùng email</div><div class="err" id="a-err">${esc(err)}</div>
   ${reg_ ? `<div class="field"><label>Tên hiển thị</label><input id="a-name" autocomplete="name"></div>` : ''}
   <div class="field"><label>Email</label><input id="a-email" type="email" autocomplete="email"></div>
   <div class="field"><label>Mật khẩu</label><input id="a-pw" type="password" autocomplete="${reg_ ? 'new-password' : 'current-password'}" placeholder="Tối thiểu 6 ký tự"></div>
   <button class="btn pri" style="width:100%" id="a-go">${reg_ ? 'Đăng ký' : 'Đăng nhập'}</button>
   <p style="text-align:center;margin-top:14px;color:var(--mut);font-size:14px">${reg_ ? 'Đã có tài khoản?' : 'Chưa có tài khoản?'} <a href="#" id="a-sw" style="color:var(--ac);font-weight:700">${reg_ ? 'Đăng nhập' : 'Đăng ký'}</a></p>
   <p style="text-align:center;margin-top:8px"><a href="#" id="a-x" style="color:var(--mut);font-size:13px">Đóng</a></p></div>`;
  $('#a-sw').onclick = e => { e.preventDefault(); openAuth(reg_ ? 'login' : 'register', msg); };
  $('#a-x').onclick = e => { e.preventDefault(); closeAuth(); }; m.onclick = e => { if (e.target === m) closeAuth(); };
  const go = async () => {
    try {
      const body = { email: $('#a-email').value, password: $('#a-pw').value, name: $('#a-name')?.value };
      const r = await api(reg_ ? '/api/register' : '/api/login', { method: 'POST', body: JSON.stringify(body) });
      closeAuth(); await onUser(r.user); toast('Xin chào ' + r.user.name + ' 👋'); route();
    } catch (e) { $('#a-err').textContent = e.message; }
  };
  $('#a-go').onclick = go;
  const pw = $('#a-pw');
  pw.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      go();
    }
  });
}
function closeAuth() { $('#modal').classList.add('hidden'); if (location.hash.startsWith('#/login')) location.hash = '#/'; }
async function onUser(u) {
  S.user = u; S.liked.clear(); SWX.userChanged(u); if (window.SHELL) SHELL.libRefresh();
  const ub = $('#userbox');
  if (u) {
    ub.innerHTML = `<div class="avatar" id="u-av" title="${esc(u.name)}">${u.avatar ? `<img src="${esc(u.avatar)}" alt="" referrerpolicy="no-referrer">` : esc(u.name[0].toUpperCase())}</div>`;
    $('#u-av').onclick = () => { const m = $('#modal'); m.classList.remove('hidden'); m.innerHTML = `<div class="mbox"><h2>${esc(u.name)}</h2><p class="sub">${esc(u.email)}</p><a class="btn" style="display:block;text-align:center;margin-bottom:10px" href="#/library/prefs" id="m-p">⚙ Sở thích của tôi</a>${u.role === 'admin' ? '<a class="btn" style="display:block;text-align:center;margin-bottom:10px" href="#/admin" id="m-a">📊 Bảng quản trị</a>' : ''}<p class="sub" style="font-size:12px">Lượt nghe của bạn được ghi lại để thống kê cho quản trị viên.</p><button class="btn pri" style="width:100%" id="m-o">Đăng xuất</button></div>`; m.onclick = e => { if (e.target === m || ['m-p', 'm-a'].includes(e.target.id)) m.classList.add('hidden'); }; $('#m-o').onclick = async () => { await api('/api/logout', { method: 'POST' }); m.classList.add('hidden'); await onUser(null); route(); }; };
    api('/api/likes').then(r => { r.tracks.forEach(t => S.liked.add(t.key)); uiTrack(); }).catch(() => { });
  } else ub.innerHTML = `<button class="btn" id="u-reg">Đăng ký</button><button class="btn pri" id="u-log">Đăng nhập</button>`, $('#u-reg').onclick = () => openAuth('register'), $('#u-log').onclick = () => openAuth('login');
}

/* ---------------- router + events ---------------- */
function route() {
  const h = location.hash || '#/', parts = h.slice(2).split('?')[0].split('/'), p = parts[0] || 'home';
  if (p !== 'search') cancelSearchRequest();
  $$('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === (p === 'artist' || p === 'album' ? '' : p)));
  $('#main').scrollTo(0, 0);
  if (p !== 'search' && document.activeElement !== $('#q')) $('#q').value = '';
  if (p === 'home') viewHome();
  else if (p === 'search') { const q = decodeURIComponent(parts[1] || ''); $('#q').value = q; viewSearch(q); }
  else if (p === 'artist') viewArtist(parts[1], parts[2]);
  else if (p === 'album') viewAlbum(parts[1]);
  else if (p === 'library') viewLibrary(parts[1]);
  else if (p === 'karaoke') viewKaraoke();
  else if (p === 'admin') SWX.viewAdmin();
  else if (p === 'mood') SWX.viewMood(parts[1]);
  else if (p === 'create') SWX.viewCreate();
  else if (p === 'studio') stView();
  else if (p === 'cover') artView();
  else if (p === 'mv') mvView();
  else if (p === 'offline') SWX.viewOffline();
  else if (p === 'login') { const e = new URLSearchParams(h.split('?')[1] || '').get('err'); viewHome(); openAuth('login', '', e || ''); }
  else viewHome();
}
window.addEventListener('hashchange', route);
/* go chu chi hien goi y (search.js); bam Enter / chon goi y moi chuyen trang ket qua */
document.addEventListener('click', e => {
  const like = e.target.closest('[data-like]'); if (like) { e.stopPropagation(); toggleLike(like.dataset.like); return; }
  if (e.target.closest('a')) return;
  const all = e.target.closest('[data-play-all]'); if (all) { const l = CTX[all.dataset.playAll]; if (l?.length) playTrack(l[0], l, 0); return; }
  const pl = e.target.closest('[data-play]'); if (pl) { const l = CTX[pl.dataset.ctx] || [T[pl.dataset.play]]; const i = +pl.dataset.i || 0; playTrack(T[pl.dataset.play], l, l[i] && l[i].key === pl.dataset.play ? i : l.findIndex(x => x.key === pl.dataset.play)); }
});
window.addEventListener('online', () => { toast('Đã kết nối mạng'); netUI(); }); window.addEventListener('offline', () => { toast('Mất kết nối mạng'); netUI(); });
function netUI() { $('#net').innerHTML = navigator.onLine ? `<b>●</b> Đang online${S.cfg.demucs ? ' · tách beat AI' : ''}` : `<b class="off">●</b> Mất kết nối`; }

(async function init() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => { });
  S.cfg = await api('/api/config').catch(() => ({})); netUI();
  const me = await api('/api/me').catch(() => ({ user: null })); await onUser(me.user);
  if (document.readyState === 'loading') await new Promise(r => document.addEventListener('DOMContentLoaded', r)); // doi cac file script phia sau nap xong
  route();
})();

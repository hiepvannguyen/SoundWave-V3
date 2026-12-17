/* SoundWave Plus: rap phim + trailer, anh/video nghe si, nghe offline, Ban AI */
const nfC = n => Intl.NumberFormat('vi', { notation: 'compact' }).format(n || 0);
const ytThumb = id => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

/* ================= RAP PHIM ================= */
const FILMS = []; // phim dang hien tren man hinh, tra theo data-film
function filmCard(f) {
  const i = FILMS.push(f) - 1, th = f.thumb || (f.yt ? ytThumb(f.yt) : '');
  const meta = [f.year, f.genre || (f.genres || []).join(', '), f.min ? f.min + ' phút' : '', f.views ? nfC(f.views) + ' lượt xem' : ''].filter(Boolean).join(' · ');
  return `<button class="fc" data-film="${i}"><span class="fc-im">${th ? `<img src="${esc(th)}" alt="" loading="lazy">` : `<em>${esc(f.title)}</em>`}<i>${f.src ? '▶ Xem phim' : '▶ Trailer'}</i></span><b>${esc(f.title)}</b><small>${esc(meta)}</small>${f.why ? `<span class="fc-w">${esc(f.why)}</span>` : ''}</button>`;
}
const filmGrid = list => `<div class="fgrid">${list.map(filmCard).join('')}</div>`;
function cineClose() { const c = $('#cine'); if (c) c.remove(); }
async function cineOpen(f) {
  cineClose(); if (S.cur && !SWX.paused()) SWX.pause(); if (typeof STU !== 'undefined' && STU.playing) stStop();
  const d = document.createElement('div'); d.id = 'cine'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', f.title);
  d.innerHTML = `<div class="cn-box"><header><div><b>${esc(f.title)}</b><span>${esc([f.year, f.genre || (f.genres || []).join(', ')].filter(Boolean).join(' · '))}</span></div><button id="cn-x" title="Đóng (Esc)">✕</button></header><div class="cn-v" id="cn-v">${loading()}</div>
   <footer>${f.why ? `<p>${esc(f.why)}</p>` : ''}<div class="pills" id="cn-l"></div></footer></div>`;
  document.body.append(d); d.onclick = e => { if (e.target === d || e.target.id === 'cn-x') cineClose(); }; $('#cn-x').focus();
  let id = f.src === 'yt' ? f.id : f.yt, url = id ? 'https://www.youtube.com/watch?v=' + id : '';
  if (!id && f.src !== 'ia') { const r = await api('/api/plus/trailer?t=' + enc(f.title)).catch(() => null); if (!d.isConnected) return; id = r && r.video_id; url = r ? r.search_url : ''; }
  const src = f.src === 'ia' ? 'https://archive.org/embed/' + enc(f.id) : id ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1` : '';
  $('#cn-v').innerHTML = src ? `<iframe src="${esc(src)}" title="${esc(f.title)}" allow="autoplay;encrypted-media;picture-in-picture;fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`
    : `<div class="empty"><div class="big">🎬</div><b>Chưa tìm được trailer nhúng cho phim này</b><p>Bấm nút bên dưới để xem trên YouTube.</p></div>`;
  const a = (h, t) => `<a class="pill" target="_blank" rel="noopener" href="${esc(h)}">${t}</a>`;
  $('#cn-l').innerHTML = (f.src === 'ia' ? a('https://archive.org/details/' + enc(f.id), 'Mở trên Internet Archive ↗') : a(url || ggl(f.title + ' trailer'), 'Mở trên YouTube ↗')) + (f.src ? '' : a(ggl(f.title + ' xem phim ở đâu'), 'Xem phim ở đâu?'));
}
document.addEventListener('click', e => { const c = e.target.closest('[data-film]'); if (c) { e.preventDefault(); cineOpen(FILMS[+c.dataset.film]); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape') cineClose(); });
document.addEventListener('play', e => { if (e.target.tagName === 'VIDEO' && !e.target.muted && S.cur && !SWX.paused()) SWX.pause(); }, true);

const MV_ = { tab: 'mood', kind: 'trending', page: 1, genre: '', items: [], cat: null, q: '' };
const filmCat = async () => MV_.cat || (MV_.cat = await api('/api/plus/films'));
SWX.viewMood = async function (p) {
  const isTab = ['new', 'full', 'all'].includes(p); MV_.tab = isTab ? p : 'mood'; const here = location.hash;
  view.innerHTML = `<div class="hero"><h1>🎬 Tâm trạng & Phim</h1><p>Chọn phim theo tâm trạng, xem trailer ngay tại đây, hoặc xem trọn bộ những phim được phép phát miễn phí.</p></div>
   <div class="tabs fm-tabs">${[['mood', '💭 Theo tâm trạng', '#/mood'], ['new', '🔥 Trailer mới', '#/mood/new'], ['full', '🍿 Xem trọn bộ', '#/mood/full'], ['all', '🗂 Tất cả phim', '#/mood/all']].map(([k, n, h]) => `<a class="chip ${k === MV_.tab ? 'on' : ''}" href="${h}">${n}</a>`).join('')}</div><div id="mood-root">${loading()}</div>`;
  const root = $('#mood-root');
  try {
    if (MV_.tab === 'mood') return await moodMount(root, isTab ? null : p || S.moodSel || (S.ins && S.ins.mood), S.ins ? 'Đã gợi ý theo bài bạn vừa nghe.' : '');
    if (MV_.tab === 'new') return await newTrailers(root, true);
    const c = await filmCat(); if (location.hash !== here) return;
    if (MV_.tab === 'full') {
      const part = (h, s, l) => `<h2 class="sec">${h} <small>${s}</small></h2>${filmGrid(l)}`;
      root.innerHTML = part('Phim hoạt hình mở', 'Blender Studio, giấy phép CC BY', c.full.filter(f => f.src === 'yt')) + part('Điện ảnh kinh điển', 'phim phổ biến tự do trên Internet Archive', c.full.filter(f => f.src === 'ia'));
    } else {
      const all = Object.entries(c.moods).flatMap(([k, m]) => m.films.map(f => ({ ...f, ml: m.label })));
      root.innerHTML = `<input id="fm-q" class="fm-q" placeholder="Tìm trong ${all.length} phim, hoặc gõ tên phim bất kỳ rồi Enter để xem trailer" value="${esc(MV_.q)}" aria-label="Tìm phim"><div id="fm-r"></div>`;
      const draw = () => { const q = pl(MV_.q); const l = all.filter(f => pl(f.title + ' ' + f.genre + ' ' + f.ml).includes(q)); $('#fm-r').innerHTML = l.length ? filmGrid(l) : emptyBox('🔎', 'Không có trong danh sách', 'Nhấn Enter để tìm trailer trên YouTube.'); };
      draw(); const inp = $('#fm-q'); inp.oninput = () => { MV_.q = inp.value.trim(); draw(); }; inp.onkeydown = e => { if (e.key === 'Enter' && MV_.q) { const hit = all.find(f => pl(f.title) === pl(MV_.q)); cineOpen(hit || { title: MV_.q }); } };
    }
  } catch { if (location.hash === here) root.innerHTML = emptyBox('📡', 'Chưa tải được phim', 'Kiểm tra kết nối mạng rồi thử lại.'); }
};
async function newTrailers(root, reset) {
  if (reset) { MV_.page = 1; MV_.items = []; MV_.genre = ''; root.innerHTML = loading(); }
  const r = await api(`/api/plus/new-trailers?kind=${MV_.kind}&page=${MV_.page}`); if (!root.isConnected) return;
  const seen = new Set(MV_.items.map(x => x.yt)); MV_.items.push(...r.items.filter(x => !seen.has(x.yt))); MV_.pages = r.pages;
  const draw = () => {
    const gs = [...new Set(MV_.items.flatMap(x => x.genres))].sort((a, b) => a.localeCompare(b, 'vi')), l = MV_.genre ? MV_.items.filter(x => x.genres.includes(MV_.genre)) : MV_.items;
    root.innerHTML = `<div class="fm-bar"><div class="seg">${[['trending', 'Đang hot'], ['latest', 'Mới nhất']].map(([k, n]) => `<button data-nk="${k}" class="${k === MV_.kind ? 'on' : ''}">${n}</button>`).join('')}</div><div class="chips"><span class="chip ${MV_.genre ? '' : 'on'}" data-ng="">Tất cả</span>${gs.map(g => `<span class="chip ${g === MV_.genre ? 'on' : ''}" data-ng="${esc(g)}">${esc(g)}</span>`).join('')}</div></div>
     ${filmGrid(l)}${MV_.page < MV_.pages ? '<p class="fm-more"><button class="btn" id="nt-more">Tải thêm trailer</button></p>' : ''}<p class="src-note">Nguồn danh sách: KinoCheck · ${Intl.NumberFormat('vi').format(r.total)} trailer</p>`;
  };
  draw();
  root.onclick = async e => {
    if (!$('[data-nk]', root)) return; const k = e.target.closest('[data-nk]'), g = e.target.closest('[data-ng]');
    if (k) { MV_.kind = k.dataset.nk; newTrailers(root, true).catch(() => { root.innerHTML = emptyBox('📡', 'Chưa tải được trailer mới'); }); }
    else if (g) { MV_.genre = g.dataset.ng; draw(); }
    else if (e.target.id === 'nt-more') { e.target.disabled = true; e.target.textContent = 'Đang tải…'; MV_.page++; const keep = MV_.genre; try { await newTrailers(root); MV_.genre = keep; } catch { MV_.page--; toast('Chưa tải thêm được'); draw(); } }
  };
}

/* ================= ANH / VIDEO NGHE SI ================= */
const AMEDIA = {};
async function fashionMedia(root) {
  const el = root && $('.fa-media', root); if (!el || !el.dataset.name) return; const name = el.dataset.name; let m;
  try { m = AMEDIA[name] || (AMEDIA[name] = await api('/api/plus/artist-media?name=' + enc(name))); } catch { el.innerHTML = '<p class="sm">Chưa tải được hình ảnh, video của nghệ sĩ.</p>'; return; }
  if (!el.isConnected) return;
  const pic = (p, cap) => `<figure><img src="${esc(p.src)}" alt="${esc(m.name)}" loading="lazy" data-zoom="${esc(p.src)}"><figcaption>${cap}</figcaption></figure>`;
  const parts = [];
  if (m.photos.length) parts.push(`<h4 class="ins-h">📸 Hình ảnh ${esc(m.name)}</h4><div class="fa-g">${m.photos.map(p => pic(p, `<a href="${esc(p.page)}" target="_blank" rel="noopener">© ${esc(p.credit)}${p.license ? ' · ' + esc(p.license) : ''}</a>`)).join('')}</div>`);
  if (m.clips.length) parts.push(`<h4 class="ins-h">🎞 Phong cách trong MV <small>đoạn xem trước 30 giây</small></h4><div class="fa-v">${m.clips.map(c => `<figure><video controls playsinline preload="none" poster="${esc(c.poster)}" src="${esc(c.video)}"></video><figcaption><b>${esc(c.title)}</b> <a href="${esc(c.link)}" target="_blank" rel="noopener">${esc(c.year)} · Apple Music ↗</a></figcaption></figure>`).join('')}</div>`);
  if (m.style.length) parts.push(`<h4 class="ins-h">👗 Video về thời trang</h4>${filmGrid(m.style.map(v => ({ title: v.title, yt: v.id, genre: v.channel, clip: 1 }))).replaceAll('▶ Trailer', '▶ Xem')}`);
  if (m.pics.length) parts.push(`<h4 class="ins-h">💿 Tạo hình qua từng album</h4><div class="fa-g sq">${m.pics.map(p => pic(p, `<a href="${esc(p.page || '#')}" target="_blank" rel="noopener">${esc(p.label)}</a>`)).join('')}</div>`);
  el.innerHTML = parts.join('') || '<p class="sm">Chưa có hình ảnh công khai cho nghệ sĩ này.</p>';
}
document.addEventListener('click', e => { const z = e.target.closest('[data-zoom]'); if (!z) return; const d = document.createElement('div'); d.className = 'zoomer'; d.innerHTML = `<img src="${esc(z.dataset.zoom)}" alt="">`; d.onclick = () => d.remove(); document.body.append(d); });

/* ================= NGHE OFFLINE ================= */
const OFF = {
  meta: new Map(), busy: new Map(), url: null, dbp: null,
  db() { return this.dbp || (this.dbp = new Promise((res, rej) => { const r = indexedDB.open('sw_offline', 1); r.onupgradeneeded = () => { r.result.createObjectStore('tracks', { keyPath: 'key' }); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); })); },
  async tx(mode, fn) { const db = await this.db(); return new Promise((res, rej) => { const t = db.transaction('tracks', mode), q = fn(t.objectStore('tracks')); t.oncomplete = () => res(q && q.result); t.onerror = t.onabort = () => rej(t.error || new Error('Không đủ bộ nhớ')); }); },
  get(k) { return this.tx('readonly', s => s.get(k)); },
  async put(rec) { await this.tx('readwrite', s => s.put(rec)); this.note(rec); },
  async del(k) { await this.tx('readwrite', s => s.delete(k)); this.meta.delete(k); offUI(); },
  note(r) { const t = { ...r.track }; if (r.cover) t.cover = URL.createObjectURL(r.cover); this.meta.set(r.key, { track: t, size: r.blob.size, ts: r.ts }); },
  async load() { try { (await this.tx('readonly', s => s.getAll())).sort((a, b) => b.ts - a.ts).forEach(r => this.note(r)); } catch { } offUI(); },
};
OFF.ready = OFF.load();
const mb = n => (n / 1048576).toFixed(n < 1e7 ? 1 : 0) + ' MB';
function offUI() {
  const b = $('#b-dl'), k = S.cur && S.cur.key, has = k && OFF.meta.has(k), p = k && OFF.busy.get(k);
  if (b) { b.hidden = !k; b.classList.toggle('on', !!has); b.textContent = p != null ? (p ? p + '%' : '…') : has ? '✓' : '⤓'; b.title = has ? 'Đã lưu để nghe offline' : 'Tải về nghe offline'; }
  if (location.hash === '#/offline' && OFF.busy.size === 0 && $('#off-list')) SWX.viewOffline();
}
async function offCover(u) { if (!u) return null; try { const r = await fetch(u, { mode: 'cors' }); const b = await r.blob(); return r.ok && b.type.startsWith('image/') ? b : null; } catch { return null; } }
async function offSave(t) {
  if (OFF.meta.has(t.key)) return toast('Bài này đã có trong thư viện offline'); if (OFF.busy.has(t.key)) return;
  OFF.busy.set(t.key, 0); offUI();
  try {
    let url = t.src === 'upload' || t.full ? t.url : null;
    if (!url) {
      const f = t._full !== undefined ? t._full : await api('/api/fullsource?' + new URLSearchParams({ key: t.key, title: t.title, artist: t.artist, duration: t.duration || 0 })).catch(() => null);
      if (f && f.kind === 'audius' && f.track) url = f.track.url;
    }
    if (!url) { toast('Bài này chỉ có trên YouTube / Deezer nên không tải được. Hãy chọn bài có nhãn FULL từ Audius hoặc thêm file của bạn ở mục Nghe offline.'); return; }
    const r = await fetch(url); if (!r.ok) throw new Error('Nguồn nhạc trả về lỗi ' + r.status);
    const total = +r.headers.get('content-length') || 0, rd = r.body.getReader(), parts = []; let got = 0;
    for (; ;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; if (total) { const p = Math.min(99, Math.floor(got / total * 100)); if (p !== OFF.busy.get(t.key)) { OFF.busy.set(t.key, p); offUI(); } } }
    const blob = new Blob(parts, { type: r.headers.get('content-type') || 'audio/mpeg' }); if (blob.size < 2000) throw new Error('File nhạc rỗng');
    const [cover, ly] = await Promise.all([offCover(t.cover), api('/api/lyrics?' + new URLSearchParams({ title: t.title, artist: t.artist })).catch(() => null)]);
    const { _full, ...clean } = t; if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
    await OFF.put({ key: t.key, track: { ...clean, full: true }, blob, cover, lyrics: ly, ts: Date.now() }); toast(`Đã lưu “${t.title}” (${mb(blob.size)}) để nghe offline ✓`);
  } catch (e) { toast('Không tải được: ' + (e.name === 'QuotaExceededError' ? 'trình duyệt hết dung lượng' : e.message)); }
  finally { OFF.busy.delete(t.key); offUI(); }
}
/* luu mot ban nhac tu tao / file tu may vao thu vien offline */
async function offAddBlob(blob, title, artist, duration) {
  const key = 'up:off' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  await OFF.put({ key, track: { key, src: 'upload', id: key, title, artist, cover: '', duration: Math.round(duration || 0), url: 'offline:' + key, full: true }, blob, cover: null, lyrics: null, ts: Date.now() }); offUI(); return key;
}
{ /* uu tien ban da luu khi phat */
  const start = SWX.start;
  SWX.start = async function (t) {
    if (!OFF.meta.has(t.key)) return start.call(this, t);
    const seq = ++P.seq; this.stopYT(); audio.pause(); const r = await OFF.get(t.key).catch(() => null); if (seq !== P.seq) return; if (!r) return start.call(this, t);
    P.sess = { sid: uid8(), key: t.key, title: t.title, artist: t.artist, src: t.src || '', engine: t.src === 'upload' ? 'upload' : 'audius', listened: 0, sent: 0, dur: t.duration || 0, done: false };
    const old = OFF.url; OFF.url = URL.createObjectURL(r.blob); this.playAudio(t, OFF.url, P.sess.engine, seq); if (old) URL.revokeObjectURL(old);
  };
  const lyr = loadLyrics;
  loadLyrics = async function (t, o) {
    const r = !o && OFF.meta.has(t.key) ? await OFF.get(t.key).catch(() => null) : null;
    if (!r || !r.lyrics || !(r.lyrics.synced.length || r.lyrics.plain)) return lyr(t, o);
    L.key = t.key; L.synced = r.lyrics.synced; L.plain = r.lyrics.plain; L.idx = -1; L.state = 'ok'; renderLyrics();
  };
  const tr = uiTrack; uiTrack = function () { tr(); offUI(); };
}
$('#b-dl').onclick = () => { const t = S.cur; if (!t) return; if (OFF.meta.has(t.key)) location.hash = '#/offline'; else offSave(t); };
SWX.viewOffline = async function () {
  await OFF.ready; const l = [...OFF.meta.values()], size = l.reduce((a, x) => a + x.size, 0); if (location.hash !== '#/offline') return;
  view.innerHTML = `<div class="hero"><h1>⤓ Nghe offline</h1><p>Nhạc được lưu ngay trong trình duyệt này, mất mạng vẫn phát được. Tải được: bài <b>FULL</b> từ Audius, file của bạn và nhạc bạn làm trong Studio. Bài chỉ có trên YouTube hoặc Deezer thì không, vì hai dịch vụ đó không cho phép tải.</p>
   <div class="btnrow" style="margin-top:14px">${l.length ? `<button class="btn pri" id="off-all">▶ Phát tất cả</button>` : ''}<button class="btn" id="off-add">＋ Thêm file từ máy</button></div></div>
   <p class="sm">${navigator.onLine ? 'Đang có mạng' : '📴 Đang mất mạng, bạn vẫn nghe được danh sách này'} · ${l.length} bài · ${mb(size)}</p><div id="off-list"></div>`;
  const box = $('#off-list'), ts = l.map(x => x.track);
  if (!ts.length) box.innerHTML = emptyBox('⤓', 'Chưa có bài nào', 'Khi đang nghe, bấm ⤓ ở thanh phát nhạc, hoặc mở ⋯ trên bài hát rồi chọn “Tải về nghe offline”.') + (navigator.onLine ? '<div id="off-sug"></div>' : '');
  else { box.innerHTML = trackRows(ts); $$('.row', box).forEach((r, i) => { const d = $('.d', r); d.textContent = mb(l[i].size); const b = document.createElement('button'); b.className = 'off-x'; b.title = 'Xoá khỏi máy'; b.textContent = '🗑'; b.onclick = e => { e.stopPropagation(); if (confirm(`Xoá “${ts[i].title}” khỏi thư viện offline?`)) OFF.del(ts[i].key); }; $('.like', r).replaceWith(b); }); $('#off-all').onclick = () => playTrack(ts[0], ts, 0); }
  $('#off-add').onclick = () => { const f = document.createElement('input'); f.type = 'file'; f.accept = 'audio/*'; f.multiple = true; f.onchange = async () => { try { for (const x of f.files) await offAddBlob(x, x.name.replace(/\.[^.]+$/, ''), 'File của tôi', 0); toast(`Đã thêm ${f.files.length} file`); } catch (e) { toast('Không lưu được: ' + e.message); } }; f.click(); };
  if ($('#off-sug')) api('/api/home').then(h => { const s = $('#off-sug'); if (s && h.audius.length) s.innerHTML = `<h2 class="sec">Tải thử mấy bài này</h2>` + trackRows(h.audius.slice(0, 8)); }).catch(() => { });
};

/* ================= BAN AI ================= */
const FR = { open: false, busy: false, ai: false, msgs: [] };
try { FR.msgs = JSON.parse(localStorage.getItem('sw_friend') || '[]').slice(-30); } catch { }
const FR_HI = { role: 'assistant', content: '', hi: 1, quick: ['Mình đang vui 😄', 'Hơi buồn 🥀', 'Chỉ muốn chill 🍃', 'Gợi ý hết luôn ✨'] };
const frHi = () => { const h = hourNow(), n = S.user ? ' ' + S.user.name.split(' ').pop() : ''; return `${h < 11 ? 'Chào buổi sáng' : h < 18 ? 'Chào buổi chiều' : h < 23 ? 'Tối rồi' : 'Khuya rồi'}${n}! Mình là Sóng 🌊 Nay tâm trạng bạn như nào? Muốn nghe gì, xem gì, hay để mình gợi ý hết luôn?`; };
document.body.insertAdjacentHTML('beforeend', `<button id="fr-btn" title="Trò chuyện với Sóng, bạn AI của bạn"><span>🌊</span><b id="fr-tip" class="hidden">Nay tâm trạng bạn như nào?</b></button>
 <section id="fr" class="hidden" aria-label="Bạn AI"><header><span class="fr-av">🌊</span><div><b>Sóng</b><small id="fr-st">Bạn AI của bạn</small></div><button id="fr-new" title="Trò chuyện mới">↺</button><button id="fr-x" title="Đóng">✕</button></header><div id="fr-log" aria-live="polite"></div>
 <form id="fr-f"><input id="fr-i" maxlength="1000" placeholder="Kể mình nghe…" autocomplete="off" aria-label="Nhắn cho Sóng"><button class="btn pri sm">Gửi</button></form></section>`);
function frDraw() {
  const log = $('#fr-log'), l = [{ ...FR_HI, content: frHi() }, ...FR.msgs];
  log.innerHTML = l.map((m, i) => `<div class="fr-m ${m.role === 'user' ? 'me' : ''}"><p>${esc(m.content).replace(/\n/g, '<br>')}</p></div>` + (m.tracks && m.tracks.length ? `<div class="fr-c">${trackRows(m.tracks)}<button class="btn sm" data-play-all="${ctx(m.tracks)}">▶ Phát cả danh sách</button></div>` : '') + (m.films && m.films.length ? `<div class="fr-c">${filmGrid(m.films)}</div>` : '')
    + (i === l.length - 1 && m.quick && !FR.busy ? `<div class="chips fr-q">${m.quick.map(q => `<button class="chip" data-fq="${esc(q)}">${esc(q)}</button>`).join('')}</div>` : '')).join('') + (FR.busy ? '<div class="fr-m"><p class="fr-dot"><i></i><i></i><i></i></p></div>' : '');
  log.scrollTop = log.scrollHeight;
}
const frSave = () => { try { localStorage.setItem('sw_friend', JSON.stringify(FR.msgs.slice(-30))); } catch { } };
async function frSend(text) {
  text = text.trim(); if (!text || FR.busy) return; frOpen(); FR.msgs.push({ role: 'user', content: text }); FR.busy = true; frDraw();
  try {
    const r = await api('/api/ai/chat', { method: 'POST', body: JSON.stringify({ messages: FR.msgs.slice(-16).map(m => ({ role: m.role, content: m.content })), hour: hourNow(), playing: S.cur ? `${S.cur.title} - ${S.cur.artist}` : '' }) });
    FR.msgs.push({ role: 'assistant', content: r.reply, tracks: r.tracks, films: r.films, quick: r.quick }); if (r.mood) S.moodSel = r.mood; frStatus(r.engine === 'claude');
  } catch { FR.msgs.push({ role: 'assistant', content: navigator.onLine ? 'Mình bị vấp một chút rồi, bạn nhắn lại giúp mình nhé.' : 'Đang mất mạng nên mình chưa gợi ý được. Bạn mở mục Nghe offline nghe tạm nha.', quick: navigator.onLine ? [text] : [] }); }
  FR.busy = false; frSave(); frDraw();
}
const frStatus = ai => { $('#fr-st').textContent = ai ? 'Đang dùng Claude AI' : 'Chế độ cơ bản (chưa bật AI)'; };
function frOpen() { if (FR.open) return; FR.open = true; $('#fr').classList.remove('hidden'); $('#fr-btn').classList.add('hidden'); $('#fr-tip').classList.add('hidden'); try { localStorage.setItem('sw_friend_day', new Date().toDateString()); } catch { } frDraw(); if (innerWidth > 860) $('#fr-i').focus(); api('/api/ai/status').then(r => frStatus(r.ai)).catch(() => { }); }
function frClose() { FR.open = false; $('#fr').classList.add('hidden'); $('#fr-btn').classList.remove('hidden'); }
$('#fr-btn').onclick = frOpen; $('#fr-x').onclick = frClose; $('#fr-new').onclick = () => { FR.msgs = []; frSave(); frDraw(); };
$('#fr-f').onsubmit = e => { e.preventDefault(); const i = $('#fr-i'), v = i.value; i.value = ''; frSend(v); };
document.addEventListener('click', e => { const q = e.target.closest('[data-fq]'); if (q) return frSend(q.dataset.fq); if (e.target.closest('[data-friend]')) { e.preventDefault(); frOpen(); } });
setTimeout(() => { let d = ''; try { d = localStorage.getItem('sw_friend_day'); } catch { } if (d !== new Date().toDateString() && !FR.open) { $('#fr-tip').classList.remove('hidden'); setTimeout(() => $('#fr-tip').classList.add('hidden'), 9000); } }, 3500);
{ /* o hoi tam trang tren trang chu */
  const home = viewHome;
  viewHome = async function () {
    const p = home(), hero = $('.hero', view);
    if (hero) hero.insertAdjacentHTML('afterend', `<div class="mood-ask"><span class="fr-av">🌊</span><div><b>Nay tâm trạng bạn như nào?</b><div class="chips">${['😄 Vui', '🥀 Buồn', '🍃 Chill', '⚡ Tràn năng lượng', '💞 Đang yêu', '📼 Hoài niệm', '✨ Gợi ý hết luôn'].map(x => `<button class="chip" data-fq="${x}">${x}</button>`).join('')}</div></div></div>${OFF.meta.size || !navigator.onLine ? `<p class="sm" style="margin:-6px 0 14px"><a href="#/offline" style="color:var(--sp);font-weight:700">⤓ Mở ${OFF.meta.size} bài nghe offline</a></p>` : ''}`);
    return p;
  };
}

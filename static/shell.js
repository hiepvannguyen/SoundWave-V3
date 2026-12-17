/* SoundWave shell - giao dien kieu Spotify: thanh tren, thu vien, bang Dang phat, hang cho, thiet bi, mini player, app .exe */
const SW_ = b => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${b}</svg>`;
const SF_ = b => `<svg class="ic" viewBox="0 0 24 24" fill="currentColor">${b}</svg>`;
const IC = {
  home: SF_('<path d="M12 2.6 2 9.2V21h7.2v-6.6h5.6V21H22V9.2z"/>'), search: SW_('<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5.5 5.5"/>'),
  browse: SW_('<rect x="3.5" y="7" width="17" height="12.5" rx="2"/><path d="M8.5 7V4.5h7V7"/>'), library: SF_('<path d="M4 3h2.2v18H4zM9 3h2.2v18H9zM14 4.6l2.1-.5 4.1 15.9-2.1.5z"/>'),
  play: SF_('<path d="M7 4.2v15.6L20 12z"/>'), pause: SF_('<path d="M6 4h4.2v16H6zM13.8 4H18v16h-4.2z"/>'),
  prev: SF_('<path d="M5.5 5h2.2v14H5.5zM19 5.2v13.6L8.6 12z"/>'), next: SF_('<path d="M16.3 5h2.2v14h-2.2zM5 5.2v13.6L15.4 12z"/>'),
  shuffle: SW_('<path d="M3 7h3.5c2 0 3.2 1 4.3 2.6l2.4 3.6c1.1 1.6 2.3 2.6 4.3 2.6H21M3 17h3.5c2 0 3.2-1 4.3-2.6M13.2 8.8C14.3 7.5 15.5 7 17.5 7H21M18 4l3 3-3 3M18 14l3 3-3 3"/>'),
  repeat: SW_('<path d="M4 11V9a3 3 0 0 1 3-3h13M17 3l3 3-3 3M20 13v2a3 3 0 0 1-3 3H4M7 21l-3-3 3-3"/>'),
  repeat1: SW_('<path d="M4 11V9a3 3 0 0 1 3-3h13M17 3l3 3-3 3M20 13v2a3 3 0 0 1-3 3H4M7 21l-3-3 3-3"/><path d="M11 10.5l1.5-1v5.5" stroke-width="1.6"/>'),
  queue: SW_('<path d="M3 6h13M3 12h13M3 18h8"/><path d="M17 13.5v7l5-3.5z" fill="currentColor"/>'), device: SW_('<rect x="2.5" y="4" width="14" height="11" rx="1.5"/><path d="M6.5 19h6M9.5 15v4"/><rect x="15" y="9" width="6.5" height="11" rx="1.5"/>'),
  volume: SW_('<path d="M3 9.5v5h4l5 4v-13l-5 4z" fill="currentColor"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>'), mute: SW_('<path d="M3 9.5v5h4l5 4v-13l-5 4z" fill="currentColor"/><path d="m16 9.5 5 5M21 9.5l-5 5"/>'),
  mini: SW_('<rect x="3" y="5" width="18" height="14" rx="2"/><rect x="12" y="11" width="7" height="6" rx="1" fill="currentColor"/>'), full: SW_('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>'),
  lyrics: SW_('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>'), nowplaying: SW_('<rect x="3" y="4" width="18" height="16" rx="2"/><rect x="13" y="7.5" width="5" height="9" rx="1" fill="currentColor"/>'),
  bt: SW_('<path d="M7 7l10 10-5 5V2l5 5L7 17"/>'), cast: SW_('<path d="M3 8V6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-5M3 12a9 9 0 0 1 9 9M3 16a5 5 0 0 1 5 5M3 20h.01"/>'),
};
$$('[data-ic]').forEach(e => { e.innerHTML = IC[e.dataset.ic] || ''; });
$('#b-play').innerHTML = IC.play;
const pl = s => (typeof plain === 'function' ? plain(s) : s).toLowerCase();

/* ---------- menu noi ---------- */
let _pop = null;
function popClose() { if (_pop) { _pop.remove(); _pop = null; } }
function popMenu(x, y, items, cls) {
  popClose(); const m = document.createElement('div'); m.className = 'pop ' + (cls || ''); m.style.visibility = 'hidden';
  m.innerHTML = items.map((it, i) => it === '-' ? '<hr>' : `<button data-i="${i}" class="${it.danger ? 'dg' : ''}"><span>${it.ic || ''}</span>${esc(it.t)}</button>`).join('');
  document.body.append(m); const r = m.getBoundingClientRect(); m.style.left = Math.max(8, Math.min(x, innerWidth - r.width - 8)) + 'px'; m.style.top = Math.max(8, Math.min(y, innerHeight - r.height - 8)) + 'px'; m.style.visibility = '';
  m.onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; const it = items[+b.dataset.i]; popClose(); it.fn && it.fn(); }; _pop = m;
}
document.addEventListener('pointerdown', e => { if (_pop && !e.target.closest('.pop')) popClose(); }, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape') { popClose(); devClose(); } });
addEventListener('blur', popClose);

/* ---------- hang cho ---------- */
const qUp = () => S.queue.slice(S.idx + 1);
function qBadge() { const n = qUp().length, b = $('#q-badge'); b.textContent = n > 99 ? '99+' : n; b.classList.toggle('hidden', !n); }
function qAfter() { qBadge(); if (RP.open && RP.tab === 'q') rpRender(); }
function qNext(t) { reg([t]); if (!S.cur) return playTrack(t, [t], 0); S.queue.splice(S.idx + 1, 0, t); qAfter(); toast('Sẽ phát tiếp theo'); }
function qAdd(t) { reg([t]); if (!S.cur) return playTrack(t, [t], 0); S.queue.push(t); qAfter(); toast('Đã thêm vào hàng chờ'); }
function qMove(a, b) { if (a === b || a <= S.idx || b <= S.idx) return; const [x] = S.queue.splice(a, 1); S.queue.splice(b, 0, x); qAfter(); }
function qSort(mode) {
  const up = qUp(), by = { title: (a, b) => a.title.localeCompare(b.title, 'vi'), artist: (a, b) => (a.artist || '').localeCompare(b.artist || '', 'vi'), dur: (a, b) => (a.duration || 0) - (b.duration || 0) }[mode];
  if (!by) return; up.sort(by); S.queue.splice(S.idx + 1, up.length, ...up); qAfter();
}
function trackMenu(key, x, y) {
  const t = T[key]; if (!t) return; const liked = S.liked.has(key);
  popMenu(x, y, [{ ic: '▶', t: 'Phát ngay', fn: () => playTrack(t, [t], 0) }, { ic: '⏭', t: 'Phát tiếp theo', fn: () => qNext(t) }, { ic: '＋', t: 'Thêm vào hàng chờ', fn: () => qAdd(t) }, '-',
    { ic: liked ? '♥' : '♡', t: liked ? 'Bỏ khỏi bài hát yêu thích' : 'Thêm vào bài hát yêu thích', fn: () => toggleLike(key) },
    ...(t.artist_id ? [{ ic: '👤', t: 'Đi tới nghệ sĩ', fn: () => { location.hash = `#/artist/${t.artist_src}/${t.artist_id}`; } }] : []), '-',
    OFF.meta.has(key) ? { ic: '🗑', t: 'Xoá bản nghe offline', fn: () => OFF.del(key).then(() => toast('Đã xoá bản offline')) } : { ic: '⤓', t: 'Tải về nghe offline', fn: () => offSave(t) },
    { ic: '🎨', t: 'Làm bìa cho bài này', fn: () => { window.ARTCTX = { title: t.title, artist: t.artist }; location.hash = '#/cover'; } }]);
}
document.addEventListener('click', e => { const m = e.target.closest('[data-more]'); if (!m) return; e.stopPropagation(); e.preventDefault(); const r = m.getBoundingClientRect(); trackMenu(m.dataset.more, r.left - 180, r.bottom + 4); }, true);
document.addEventListener('contextmenu', e => { const r = e.target.closest('[data-play]'); if (!r || !T[r.dataset.play]) return; e.preventDefault(); trackMenu(r.dataset.play, e.clientX, e.clientY); });

/* ---------- bang ben phai: Dang phat / Hang cho ---------- */
const RP = { open: false, tab: 'np', seen: false }, ARTC = {};
const rpSave = () => { try { localStorage.setItem('sw_rp_open', RP.open ? '1' : '0'); localStorage.setItem('sw_rp_tab', RP.tab); } catch { } };
function rpOpen(tab) { RP.open = true; if (tab) RP.tab = tab; document.body.classList.add('rp-open'); $('#rp').classList.remove('hidden'); rpSave(); rpRender(); }
function rpClose() { RP.open = false; document.body.classList.remove('rp-open'); $('#rp').classList.add('hidden'); rpSave(); }
function rpToggle(tab) { RP.open && RP.tab === tab ? rpClose() : rpOpen(tab); }
const rpTitle = t => t.album || t.artist || 'Đang phát';
function rpNP() {
  const t = S.cur; if (!t) return `<div class="empty" style="padding:40px 10px"><div class="big">🎧</div><b>Chưa phát bài nào</b><p>Chọn một bài hát để xem lời, nghệ sĩ và hàng chờ ở đây.</p></div>`;
  const up = qUp()[0], yt = document.body.classList.contains('yt-on');
  return `<div class="rp-np"><div class="rp-top">${esc(rpTitle(t))}</div>
   <div class="rp-media ${yt ? 'yt' : ''}" id="rp-media"><img src="${imgOf(t)}" alt="" onerror="this.src='${COVER}'"></div>
   ${yt ? '<button class="rp-link" id="rp-noyt">⏏ Chuyển sang bản nghe thử 30s (không video)</button>' : ''}
   <div class="rp-meta"><div class="rp-mt"><b>${esc(t.title)}</b><span>${t.artist_id ? `<a href="#/artist/${t.artist_src}/${t.artist_id}">${esc(t.artist)}</a>` : esc(t.artist)}</span></div>
    <button class="like ${S.liked.has(t.key) ? 'on' : ''}" data-like="${esc(t.key)}">${S.liked.has(t.key) ? '♥' : '♡'}</button></div>
   <div class="rp-card" id="rp-lyc"><h4>Lời bài hát <a href="#" data-open="lyrics">Mở rộng</a></h4><div class="rp-lyr" id="rp-lyr"></div></div>
   <div class="rp-card" id="rp-about"><h4>Giới thiệu nghệ sĩ</h4><div class="sm">${t.artist_id ? 'Đang tải…' : esc(t.artist)}</div></div>
   <div class="rp-card"><h4>Phong cách &amp; gợi ý</h4><div class="chips"><span class="chip" data-open="vibe">✨ Phong cách</span><span class="chip" data-open="fashion">👗 Thời trang</span><span class="chip" data-open="movie">🎬 Phim hợp mood</span><span class="chip" data-open="mv">▶ Video MV</span></div></div>
   <div class="rp-card"><h4>Tiếp theo trong hàng chờ <a href="#" data-rp-go="q">Mở hàng chờ</a></h4>${up ? `<div class="q-i"><img src="${imgOf(up)}" alt=""><div class="q-t"><b>${esc(up.title)}</b><span>${esc(up.artist)}</span></div></div>` : '<div class="sm">Chưa có bài nào tiếp theo.</div>'}</div></div>`;
}
function rpQueue() {
  const t = S.cur, up = qUp();
  return `<div class="q-h"><b>Hàng chờ</b><div class="q-tools"><select id="q-sort"><option value="">Sắp xếp…</option><option value="title">Tên bài A–Z</option><option value="artist">Nghệ sĩ A–Z</option><option value="dur">Thời lượng ngắn → dài</option></select><button id="q-shuf" title="Trộn các bài tiếp theo">Trộn</button><button id="q-clr" title="Xoá hàng chờ">Xoá</button></div></div>
   ${t ? `<div class="q-sec">Đang phát</div><div class="q-i cur"><img src="${imgOf(t)}" alt=""><div class="q-t"><b>${esc(t.title)}</b><span>${esc(t.artist)}</span></div></div>` : '<div class="sm" style="padding:14px">Chưa phát bài nào.</div>'}
   <div class="q-sec">Tiếp theo (${up.length}) <small>kéo ⋮⋮ để sắp xếp</small></div>
   <div id="q-list">${up.map((x, k) => `<div class="q-i" draggable="true" data-qi="${S.idx + 1 + k}"><span class="grip" title="Kéo để đổi thứ tự">⋮⋮</span><img src="${imgOf(x)}" alt="" loading="lazy"><div class="q-t" data-qplay="${S.idx + 1 + k}"><b>${esc(x.title)}</b><span>${esc(x.artist)}</span></div><span class="q-d">${x.duration ? fmt(x.duration) : ''}</span><button class="q-x" data-qrm="${S.idx + 1 + k}" title="Bỏ khỏi hàng chờ">✕</button></div>`).join('') || '<div class="sm" style="padding:14px">Hàng chờ trống. Dùng ⋯ trên bài hát để “Phát tiếp theo” hoặc “Thêm vào hàng chờ”.</div>'}</div>`;
}
async function rpAbout(t) {
  const box = $('#rp-about'); if (!box || !t.artist_id) return; const k = t.artist_src + t.artist_id;
  try { const a = ARTC[k] || (ARTC[k] = await api(`/api/artist/${t.artist_src}/${t.artist_id}`)); if (!S.cur || S.cur.key !== t.key || !$('#rp-about')) return;
    box.innerHTML = `<h4>Giới thiệu nghệ sĩ</h4><a class="rp-ab" href="#/artist/${t.artist_src}/${t.artist_id}"><img src="${esc(a.picture || COVER)}" alt=""><div><b>${esc(a.name)}</b><span>${a.fans != null ? Intl.NumberFormat('vi', { notation: 'compact' }).format(a.fans) + (a.src === 'deezer' ? ' người hâm mộ' : ' người theo dõi') : ''}</span></div></a>${a.bio ? `<p class="rp-bio">${esc(a.bio.text)}</p>` : ''}`;
  } catch { }
}
function rpLyr() {
  const el = $('#rp-lyr'); if (!el) return; let h = '';
  if (L.state === 'loading') h = '<span class="sm">Đang tìm lời…</span>'; else if (L.state === 'none') h = '<span class="sm">Chưa có lời cho bài này.</span>';
  else if (L.synced.length) { const i = Math.max(0, L.idx); h = [L.synced[i - 1], L.synced[i], L.synced[i + 1], L.synced[i + 2]].map((l, k) => l ? `<p class="${k === 1 ? 'act' : ''}">${esc(l.text) || '♪'}</p>` : '').join(''); }
  else h = L.plain.split('\n').filter(Boolean).slice(0, 5).map(l => `<p>${esc(l)}</p>`).join('');
  if (el.dataset.h !== h) { el.innerHTML = h; el.dataset.h = h; }
}
function rpRender() {
  if (!RP.open) return; $$('#rp-tabs button').forEach(b => b.classList.toggle('on', b.dataset.rp === RP.tab)); const body = $('#rp-body');
  body.innerHTML = RP.tab === 'q' ? rpQueue() : rpNP(); if (RP.tab === 'np' && S.cur) { rpLyr(); rpAbout(S.cur); } ytPlace();
}
$('#rp-tabs').onclick = e => { const b = e.target.closest('[data-rp]'); if (b) { RP.tab = b.dataset.rp; rpSave(); rpRender(); } };
$('#rp-x').onclick = rpClose; $('#b-rp').onclick = () => rpToggle('np'); $('#b-q').onclick = () => rpToggle('q'); $('#b-lyr').onclick = () => S.cur ? openNP('lyrics') : toast('Hãy phát một bài hát trước');
$('#rp-body').addEventListener('click', e => {
  const o = e.target.closest('[data-open]'); if (o) { e.preventDefault(); openNP(o.dataset.open); return; }
  const g = e.target.closest('[data-rp-go]'); if (g) { e.preventDefault(); RP.tab = g.dataset.rpGo; rpRender(); return; }
  if (e.target.closest('#rp-noyt')) { $('#yt-x').click(); return; }
  const rm = e.target.closest('[data-qrm]'); if (rm) { S.queue.splice(+rm.dataset.qrm, 1); qAfter(); return; }
  const pq = e.target.closest('[data-qplay]'); if (pq) { const i = +pq.dataset.qplay; playTrack(S.queue[i], S.queue, i, 'next'); return; }
  if (e.target.id === 'q-shuf') { const up = qUp(); for (let i = up.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [up[i], up[j]] = [up[j], up[i]]; } S.queue.splice(S.idx + 1, up.length, ...up); qAfter(); }
  else if (e.target.id === 'q-clr') { S.queue.splice(S.idx + 1); qAfter(); }
});
$('#rp-body').addEventListener('change', e => { if (e.target.id === 'q-sort') { qSort(e.target.value); } });
let _dq = null;
$('#rp-body').addEventListener('dragstart', e => { const i = e.target.closest('.q-i[data-qi]'); if (!i) return; _dq = +i.dataset.qi; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(_dq)); i.classList.add('drag'); });
$('#rp-body').addEventListener('dragend', () => { _dq = null; $$('.q-i.drag,.q-i.ov-t,.q-i.ov-b').forEach(x => x.classList.remove('drag', 'ov-t', 'ov-b')); });
$('#rp-body').addEventListener('dragover', e => { const i = e.target.closest('.q-i[data-qi]'); if (!i || _dq == null) return; e.preventDefault(); $$('.q-i.ov-t,.q-i.ov-b').forEach(x => x.classList.remove('ov-t', 'ov-b')); const r = i.getBoundingClientRect(); i.classList.add(e.clientY < r.top + r.height / 2 ? 'ov-t' : 'ov-b'); });
$('#rp-body').addEventListener('drop', e => { const i = e.target.closest('.q-i[data-qi]'); if (!i || _dq == null) return; e.preventDefault(); const r = i.getBoundingClientRect(); let to = +i.dataset.qi + (e.clientY < r.top + r.height / 2 ? 0 : 1); if (_dq < to) to--; qMove(_dq, to); _dq = null; });
setInterval(() => { if (RP.open && RP.tab === 'np') rpLyr(); }, 450);

/* ---------- vi tri video YouTube (luon hien, nam trong bang Dang phat) ---------- */
function ytPlace() {
  const b = $('#yt-box'); if (!b || b.classList.contains('hidden')) return; const mini = document.body.classList.contains('mini'), media = $('#rp-media'), pn = $('#rp');
  b.classList.remove('slot', 'dock', 'mini'); b.style.cssText = '';
  if (mini) { b.classList.add('mini'); return; }
  if (media && RP.open && RP.tab === 'np' && media.offsetParent) { const r = media.getBoundingClientRect(), p = pn.getBoundingClientRect(); if (r.top >= p.top - 1 && r.bottom <= p.bottom + 1 && r.height >= 190) { b.classList.add('slot'); Object.assign(b.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', right: 'auto', bottom: 'auto' }); return; } }
  b.classList.add('dock');
}
let _ytRaf = 0;
new MutationObserver(() => { const on = document.body.classList.contains('yt-on'); const m = $('#rp-media'); if (m) m.classList.toggle('yt', on); if (RP.open && RP.tab === 'np') { const n = $('#rp-noyt'); if (on !== !!n) rpRender(); } if (on && !_ytRaf) { const loop = () => { ytPlace(); _ytRaf = document.body.classList.contains('yt-on') ? requestAnimationFrame(loop) : 0; }; loop(); } }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
addEventListener('resize', ytPlace);

/* ---------- thu vien ben trai ---------- */
const LIB = { likes: [], hist: [], f: 'all', q: '', sort: 'recent', t: 0 };
async function libRefresh() {
  if (!S.user) { LIB.likes = []; LIB.hist = []; return libRender(); }
  try { const [a, b] = await Promise.all([api('/api/likes'), api('/api/history')]); LIB.likes = reg(a.tracks || []); LIB.hist = reg(b.tracks || []); } catch { }
  libRender();
}
function libSoon() { clearTimeout(LIB.t); LIB.t = setTimeout(libRefresh, 1500); }
function libRender() {
  const el = $('#lib-list'); if (!el) return;
  if (!S.user) { el.innerHTML = `<div class="lib-empty"><b>Tạo thư viện của bạn</b><p>Đăng nhập để lưu bài hát yêu thích, lịch sử nghe và nghệ sĩ bạn theo dõi.</p><button class="btn pri sm" id="lib-login">Đăng nhập</button></div>`; return; }
  const q = pl(LIB.q), seen = new Map();
  [...LIB.hist, ...LIB.likes].forEach(t => { if (t.artist && !seen.has(t.artist)) seen.set(t.artist, { name: t.artist, id: t.artist_id, src: t.artist_src, cover: t.cover }); });
  let artists = [...seen.values()]; if (LIB.sort === 'az') artists.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  const items = [];
  if (LIB.f !== 'artist') items.push({ k: 'pin', href: '#/library/likes', img: '<div class="lib-ph heart">♥</div>', t: 'Bài hát yêu thích', s: `Danh sách · ${LIB.likes.length} bài` }, { k: 'pin', href: '#/library/history', img: '<div class="lib-ph clock">◷</div>', t: 'Đã nghe gần đây', s: `Danh sách · ${LIB.hist.length} bài` });
  if (LIB.f !== 'track') artists.forEach(a => items.push({ k: 'artist', href: a.id ? `#/artist/${a.src}/${a.id}` : '#/search/' + encodeURIComponent(a.name), img: `<img class="lib-im r" src="${esc(a.cover || COVER)}" alt="" loading="lazy" onerror="this.src='${COVER}'">`, t: a.name, s: 'Nghệ sĩ' }));
  let tr = []; if (LIB.f === 'track') { tr = LIB.f === 'track' ? LIB.likes.concat(LIB.hist.filter(h => !LIB.likes.some(l => l.key === h.key))) : []; if (LIB.sort === 'az') tr.sort((a, b) => a.title.localeCompare(b.title, 'vi')); }
  const c = ctx(tr);
  const html = items.filter(i => !q || pl(i.t).includes(q)).map(i => `<a class="lib-i" href="${i.href}">${i.img}<div class="lib-x"><b>${esc(i.t)}</b><span>${esc(i.s)}</span></div></a>`).join('')
    + tr.filter(t => !q || pl(t.title + ' ' + t.artist).includes(q)).map((t, i) => `<div class="lib-i" data-play="${esc(t.key)}" data-ctx="${c}" data-i="${i}"><img class="lib-im" src="${imgOf(t)}" alt="" loading="lazy"><div class="lib-x"><b>${esc(t.title)}</b><span>Bài hát · ${esc(t.artist)}</span></div></div>`).join('');
  el.innerHTML = html || '<div class="lib-empty"><p>Không có mục nào.</p></div>';
}
$('#lib-list').onclick = e => { if (e.target.closest('#lib-login')) openAuth('login', 'Đăng nhập để dùng Thư viện'); };
$('#lib-chips').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; LIB.f = b.dataset.f; $$('#lib-chips button').forEach(x => x.classList.toggle('on', x === b)); libRender(); };
$('#lib-q').oninput = e => { LIB.q = e.target.value; libRender(); };
$('#lib-sort').onclick = e => { LIB.sort = LIB.sort === 'recent' ? 'az' : 'recent'; e.currentTarget.textContent = LIB.sort === 'recent' ? 'Gần đây ☰' : 'A–Z ☰'; libRender(); };
$('#lib-exp').onclick = () => document.body.classList.toggle('lib-wide');
$('#lib-add').onclick = e => { const r = e.currentTarget.getBoundingClientRect(); popMenu(r.left, r.bottom + 6, [{ ic: '🎛', t: 'Làm nhạc mới trong Studio', fn: () => { location.hash = '#/studio'; } }, { ic: '🎨', t: 'Vẽ bìa / tranh mới', fn: () => { location.hash = '#/cover'; } }, { ic: '🎤', t: 'Karaoke từ file của bạn', fn: () => { location.hash = '#/karaoke'; } }, '-', { ic: '🎧', t: 'Nghe file nhạc từ máy (phát đủ, không video)', fn: playLocalFiles }]); };
function playLocalFiles() {
  const f = document.createElement('input'); f.type = 'file'; f.accept = 'audio/*'; f.multiple = true;
  f.onchange = () => { const list = [...f.files].map((x, i) => ({ key: 'up:' + Date.now().toString(36) + i, title: x.name.replace(/\.[^.]+$/, ''), artist: 'File của tôi', url: URL.createObjectURL(x), full: true, src: 'upload', cover: '', duration: 0 })); if (!list.length) return; reg(list); playTrack(list[0], list, 0); toast(`Đang phát ${list.length} file từ máy của bạn`); };
  f.click();
}

/* ---------- thanh tren ---------- */
$('#tb-back').onclick = () => history.back(); $('#tb-fwd').onclick = () => history.forward();
addEventListener('keydown', e => { if (e.altKey && e.key === 'ArrowLeft') history.back(); else if (e.altKey && e.key === 'ArrowRight') history.forward(); });

/* ---------- am luong / tat tieng ---------- */
S.muted = false;
function setMute(m) { S.muted = m; audio.muted = m; if (P.yt && P.yt.mute) { m ? P.yt.mute() : P.yt.unMute(); } $('#b-mute').innerHTML = m || +$('#vol').value === 0 ? IC.mute : IC.volume; }
$('#b-mute').onclick = () => setMute(!S.muted);
$('#vol').addEventListener('input', () => { if (S.muted && +$('#vol').value > 0) setMute(false); else $('#b-mute').innerHTML = +$('#vol').value === 0 ? IC.mute : IC.volume; });

/* ---------- thiet bi phat / Bluetooth ---------- */
const devOS = /Win/.test(navigator.platform) ? 'win' : /Mac/.test(navigator.platform) ? 'mac' : /Android/.test(navigator.userAgent) ? 'android' : 'other';
let _dev = null;
function devClose() { if (_dev) { _dev.remove(); _dev = null; $('#b-dev').classList.remove('on'); } }
async function applySink(id, label) {
  try { if (audio.setSinkId) await audio.setSinkId(id); if (typeof STU !== 'undefined' && STU.ctx && STU.ctx.setSinkId) await STU.ctx.setSinkId(id); localStorage.setItem('sw_sink', id); toast('Đang phát qua: ' + (label || 'Mặc định của hệ thống')); }
  catch (e) { toast('Không chuyển được thiết bị: ' + (e.message || e)); }
}
async function devList() {
  let outs = []; try { outs = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audiooutput'); } catch { }
  return outs;
}
async function devOpen() {
  if (_dev) return devClose(); $('#b-dev').classList.add('on'); const d = document.createElement('div'); d.className = 'devp'; _dev = d; document.body.append(d);
  const canSink = 'setSinkId' in HTMLMediaElement.prototype, cur = localStorage.getItem('sw_sink') || 'default';
  const draw = async () => { const outs = canSink ? await devList() : [], named = outs.some(o => o.label);
    const bt = window.swDesktop ? '<button class="dv-b" id="dv-bt">Mở cài đặt Bluetooth của Windows</button>' : devOS === 'win' ? '<a class="dv-b" href="ms-settings:bluetooth">Mở cài đặt Bluetooth của Windows</a>' : devOS === 'mac' ? '<a class="dv-b" href="x-apple.systempreferences:com.apple.Bluetooth">Mở cài đặt Bluetooth của macOS</a>' : '<span class="sm">Ghép đôi Bluetooth trong phần Cài đặt của thiết bị.</span>';
    d.innerHTML = `<h3>Kết nối thiết bị</h3><div class="dv-now"><span class="eq"><i></i><i></i><i></i></span><div><b>${window.swDesktop ? 'SoundWave Desktop' : 'SoundWave Web'} — thiết bị này</b><span>${SWX.paused() ? 'Đang tạm dừng' : 'Đang phát'}</span></div></div>
     <h4>Thiết bị âm thanh</h4>${canSink ? (outs.length ? outs.map(o => `<button class="dv-i ${o.deviceId === cur ? 'on' : ''}" data-sink="${esc(o.deviceId)}" data-l="${esc(o.label)}"><span>${/bluetooth|airpods|buds|headset|tai nghe|wh-|jbl|sony/i.test(o.label) ? IC.bt : IC.volume}</span>${esc(o.label || (o.deviceId === 'default' ? 'Mặc định của hệ thống' : 'Thiết bị âm thanh'))}</button>`).join('') : '<p class="sm">Chưa liệt kê được thiết bị.</p>') + (named ? '' : '<p class="sm">Chưa thấy tên thiết bị — bấm nút dưới để cho phép trình duyệt hiển thị tên.</p>') + (navigator.mediaDevices && navigator.mediaDevices.selectAudioOutput ? '<button class="dv-b" id="dv-pick">Chọn thiết bị âm thanh…</button>' : (named ? '' : '<button class="dv-b" id="dv-allow">Cho phép hiển thị tên thiết bị</button>')) : '<p class="sm">Trình duyệt này không hỗ trợ đổi thiết bị phát (dùng Chrome / Edge, hoặc bản Desktop).</p>'}
     <h4>Bluetooth</h4><p class="sm">Ghép đôi loa / tai nghe Bluetooth với máy trong cài đặt hệ điều hành; sau khi kết nối chúng sẽ hiện ở danh sách trên để chọn.</p>${bt}
     ${'remote' in HTMLMediaElement.prototype ? '<h4>Cast / AirPlay</h4><button class="dv-b" id="dv-cast">Phát lên thiết bị Cast / AirPlay…</button>' : ''}
     <h4>Video YouTube</h4><label class="dv-chk"><input type="checkbox" id="dv-noyt" ${S.noyt ? 'checked' : ''}> Không dùng video YouTube (chỉ nghe bản Audius đủ bài hoặc bản 30s)</label>
     <p class="sm dv-n">Bản phát qua YouTube dùng thiết bị âm thanh mặc định của hệ thống.</p>`; };
  d.onchange = e => { if (e.target.id === 'dv-noyt') { S.noyt = e.target.checked; try { localStorage.setItem('sw_noyt', S.noyt ? '1' : '0'); } catch { } toast(S.noyt ? 'Đã tắt video YouTube từ bài hát tiếp theo' : 'Đã bật lại video YouTube'); } };
  d.onclick = async e => {
    const s = e.target.closest('[data-sink]'); if (s) { await applySink(s.dataset.sink, s.dataset.l); draw(); return; }
    if (e.target.id === 'dv-pick') { try { const x = await navigator.mediaDevices.selectAudioOutput(); await applySink(x.deviceId, x.label); draw(); } catch { } }
    else if (e.target.id === 'dv-allow') { try { const st = await navigator.mediaDevices.getUserMedia({ audio: true }); st.getTracks().forEach(t => t.stop()); draw(); } catch { toast('Bạn chưa cho phép'); } }
    else if (e.target.id === 'dv-cast') { try { await audio.remote.prompt(); } catch { toast('Không tìm thấy thiết bị Cast / AirPlay'); } }
    else if (e.target.id === 'dv-bt') window.swDesktop.openBluetooth();
  };
  await draw(); setTimeout(() => document.addEventListener('pointerdown', function h(e) { if (!_dev) return document.removeEventListener('pointerdown', h); if (!e.target.closest('.devp,#b-dev')) { devClose(); document.removeEventListener('pointerdown', h); } }), 0);
}
$('#b-dev').onclick = devOpen;
try { const sk = localStorage.getItem('sw_sink'); if (sk && audio.setSinkId) audio.setSinkId(sk).catch(() => { }); } catch { }

/* ---------- mini player ---------- */
let _pip = null;
function miniMode(on) { document.body.classList.toggle('mini', on); if (window.swDesktop) swDesktop.mini(on, { video: document.body.classList.contains('yt-on') }); ytPlace(); }
async function pipOpen() {
  const w = await documentPictureInPicture.requestWindow({ width: 360, height: 150 }); _pip = w; const d = w.document;
  [...document.styleSheets].forEach(ss => { if (ss.href) { const l = d.createElement('link'); l.rel = 'stylesheet'; l.href = ss.href; d.head.append(l); } });
  d.body.className = 'pip-mini'; d.body.innerHTML = `<div class="pm"><img id="pm-i" alt=""><div class="pm-r"><div class="pm-t"><b id="pm-t"></b><span id="pm-a"></span></div><div class="p-btns"><button id="pm-p">${IC.prev}</button><button id="pm-pl" class="big">${IC.play}</button><button id="pm-n">${IC.next}</button></div><input type="range" id="pm-s" min="0" max="1000" value="0"></div></div>`;
  d.getElementById('pm-p').onclick = prev; d.getElementById('pm-n').onclick = () => next(); d.getElementById('pm-pl').onclick = toggle; d.getElementById('pm-s').oninput = e => { if (SWX.dur()) SWX.seek(e.target.value / 1000 * SWX.dur()); };
  const sync = () => { if (!_pip || _pip.closed) return; const t = S.cur; if (t) { d.getElementById('pm-i').src = t.cover || COVER; d.getElementById('pm-t').textContent = t.title; d.getElementById('pm-a').textContent = t.artist; } d.getElementById('pm-pl').innerHTML = SWX.paused() ? IC.play : IC.pause; const du = SWX.dur(); if (du) d.getElementById('pm-s').value = SWX.cur() / du * 1000; };
  const iv = setInterval(sync, 400); w.addEventListener('pagehide', () => { clearInterval(iv); _pip = null; }); sync();
}
$('#b-mini').onclick = async () => {
  if (window.swDesktop || document.body.classList.contains('mini')) return miniMode(!document.body.classList.contains('mini'));
  if (window.documentPictureInPicture) { try { if (_pip) _pip.close(); else await pipOpen(); return; } catch { } }
  miniMode(true); toast('Chế độ thu gọn — bấm lại biểu tượng để mở rộng');
};

/* ---------- app .exe (Electron) ---------- */
if (window.swDesktop) {
  document.body.classList.add('electron'); $('#winctl').classList.remove('hidden'); $('#tb-menu').classList.remove('hidden');
  $('#wc-min').onclick = () => swDesktop.minimize(); $('#wc-max').onclick = () => swDesktop.maximize(); $('#wc-x').onclick = () => swDesktop.close();
  swDesktop.onMediaKey(k => { if (k === 'play') toggle(); else if (k === 'next') next(); else if (k === 'prev') prev(); });
  let top = false;
  $('#tb-menu').onclick = e => { const r = e.currentTarget.getBoundingClientRect(); popMenu(r.left, r.bottom + 6, [{ ic: '⧉', t: 'Chế độ thu nhỏ (mini player)', fn: () => miniMode(true) }, { ic: '📌', t: 'Luôn hiển thị trên cùng', fn: () => { top = !top; swDesktop.alwaysOnTop(top); toast(top ? 'Đã ghim cửa sổ lên trên cùng' : 'Đã bỏ ghim'); } }, { ic: '🔄', t: 'Tải lại', fn: () => location.reload() }, '-', { ic: '⏻', t: 'Thoát SoundWave', fn: () => swDesktop.quit() }]); };
}

/* ---------- ket noi voi app.js ---------- */
const SHELL = {
  libRefresh, libSoon, rpRender,
  onTrack() {
    qBadge(); if (!RP.seen) { RP.seen = true; let want = null; try { want = localStorage.getItem('sw_rp_open'); RP.tab = localStorage.getItem('sw_rp_tab') || 'np'; } catch { } if (want !== '0' && innerWidth >= 1100) { rpOpen(); return; } }
    rpRender(); libSoon();
  },
};

/* ---------- adjustable library sidebar ---------- */
(() => {
  const side = document.getElementById('side');
  const app = document.getElementById('app');
  const lib = document.getElementById('sd-lib');
  const nav = document.getElementById('sd-nav');
  if (!side || !app || !lib || !nav) return;

  const MIN_W = 280, MAX_W = 600;
  const MIN_H = 180, MAX_H = 760;
  let width = 320, height = null;

  try {
    const w = Number(localStorage.getItem('sw_lib_width'));
    if (Number.isFinite(w) && w >= MIN_W && w <= MAX_W) width = w;
    const h = Number(localStorage.getItem('sw_lib_height'));
    if (Number.isFinite(h) && h >= MIN_H && h <= MAX_H) height = h;
  } catch {}

  const applyWidth = value => {
    width = Math.max(MIN_W, Math.min(MAX_W, value));
    app.style.setProperty('--side-width', width + 'px');
    try { localStorage.setItem('sw_lib_width', String(width)); } catch {}
  };

  const applyHeight = value => {
    const max = Math.max(MIN_H, Math.min(MAX_H, side.clientHeight - nav.offsetHeight - 16));
    height = Math.max(MIN_H, Math.min(max, value));
    document.body.classList.add('lib-height-set');
    lib.style.setProperty('--lib-height', height + 'px');
    try { localStorage.setItem('sw_lib_height', String(height)); } catch {}
  };

  const makeGrip = (id, title, orientation) => {
    const el = document.createElement('div');
    el.id = id;
    el.title = title;
    el.setAttribute('role', 'separator');
    el.setAttribute('aria-orientation', orientation);
    el.setAttribute('aria-label', title);
    return el;
  };

  const widthGrip = makeGrip('side-resizer', 'Keo de thay doi chieu rong Thu vien', 'vertical');
  side.appendChild(widthGrip);

  const heightGrip = makeGrip('lib-height-resizer', 'Keo de thay doi chieu cao Thu vien', 'horizontal');
  lib.appendChild(heightGrip);

  const bindDrag = (grip, update) => {
    let dragging = false;
    grip.addEventListener('pointerdown', event => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      dragging = true;
      grip.setPointerCapture(event.pointerId);
      document.body.classList.add('side-resizing');
      if (grip.id === 'lib-height-resizer') document.body.classList.add('lib-height-resizing');
      event.preventDefault();
    });
    grip.addEventListener('pointermove', event => {
      if (dragging) update(event);
    });
    const stop = () => {
      dragging = false;
      document.body.classList.remove('side-resizing', 'lib-height-resizing');
    };
    grip.addEventListener('pointerup', stop);
    grip.addEventListener('pointercancel', stop);
    grip.addEventListener('lostpointercapture', stop);
  };

  bindDrag(widthGrip, event => {
    applyWidth(event.clientX - app.getBoundingClientRect().left - 8);
  });
  bindDrag(heightGrip, event => {
    applyHeight(event.clientY - lib.getBoundingClientRect().top);
  });

  const expand = document.getElementById('lib-exp');
  if (expand) {
    expand.onclick = () => {
      const wide = width < 500;
      applyWidth(wide ? 520 : 320);
      document.body.classList.toggle('lib-wide', wide);
    };
  }

  applyWidth(width);
  if (height !== null) applyHeight(height);
})();




window.SHELL = SHELL; $('#b-play').innerHTML = IC.play; libRender();

/* SoundWave - goi y khi tim kiem: gan day, thinh hanh, nghe si, bai hat, album, the loai, tu khoa */
const SUG = { box: null, items: [], idx: -1, ctl: null, timer: 0, q: '', cache: {} };
const HK = 'sw_search_hist';
const hist = {
  get() { try { return JSON.parse(localStorage.getItem(HK) || '[]'); } catch { return []; } },
  set(a) { try { localStorage.setItem(HK, JSON.stringify(a.slice(0, 8))); } catch { } },
  add(q) { q = (q || '').trim(); if (!q) return; this.set([q, ...this.get().filter(x => x.toLowerCase() !== q.toLowerCase())]); },
  del(q) { this.set(this.get().filter(x => x !== q)); }, clear() { this.set([]); },
};
const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
function hl(text, q) {
  text = text || ''; const p = plain(text).toLowerCase(), k = plain(q).toLowerCase(), i = k && p.length === text.length ? p.indexOf(k) : -1;
  return i < 0 ? esc(text) : esc(text.slice(0, i)) + '<mark>' + esc(text.slice(i, i + k.length)) + '</mark>' + esc(text.slice(i + k.length));
}
const nfan = n => n ? Intl.NumberFormat('vi', { notation: 'compact' }).format(n) + ' fan' : '';

function sugBuild(r, q) {
  const items = [], sec = (t, extra = '') => `<div class="sg-h">${t}${extra}</div>`; let html = '';
  const add = (it, inner, cls = '') => { items.push(it); return `<div class="sg-i ${cls}" data-n="${items.length - 1}">${inner}</div>`; };
  if (!q) {
    const h = hist.get();
    if (h.length) html += sec('Tìm kiếm gần đây', '<button class="sg-clear" data-clear>Xóa tất cả</button>') + h.map(x => add({ type: 'term', q: x }, `<span class="sg-ic">🕘</span><span class="sg-t">${esc(x)}</span><button class="sg-x" data-del="${esc(x)}" title="Xóa">✕</button>`)).join('');
  } else {
    html += r.terms.length ? sec('Gợi ý') + r.terms.map(x => add({ type: 'term', q: x }, `<span class="sg-ic">🔎</span><span class="sg-t">${hl(x, q)}</span>`)).join('') : '';
    html += r.genres.length ? r.genres.map(g => add({ type: 'term', q: g }, `<span class="sg-ic">🏷</span><span class="sg-t">Thể loại <b>${esc(g)}</b></span>`)).join('') : '';
  }
  if (r.artists.length) html += sec(r.trending ? 'Nghệ sĩ thịnh hành' : 'Nghệ sĩ') + r.artists.map(a => add({ type: 'artist', a }, `<img class="sg-av" src="${esc(a.picture || COVER)}" alt=""><span class="sg-t">${hl(a.name, q)}<small>Nghệ sĩ${a.fans ? ' · ' + nfan(a.fans) : ''}</small></span>`)).join('');
  if (r.tracks.length) html += sec(r.trending ? 'Bài hát thịnh hành' : 'Bài hát') + r.tracks.map(t => add({ type: 'track', t }, `<img class="sg-cv" src="${esc(t.cover || COVER)}" alt=""><span class="sg-t">${hl(t.title, q)}<small>${hl(t.artist, q)}${t.full ? ' · nghe trọn bài' : ''}</small></span><span class="sg-play">▶</span>`)).join('');
  if (r.albums.length) html += sec('Album') + r.albums.map(a => add({ type: 'album', a }, `<img class="sg-cv" src="${esc(a.cover || COVER)}" alt=""><span class="sg-t">${hl(a.title, q)}<small>Album · ${esc(a.artist)}</small></span>`)).join('');
  if (q) html += add({ type: 'all', q }, `<span class="sg-ic">↵</span><span class="sg-t">Xem tất cả kết quả cho “<b>${esc(q)}</b>”</span>`, 'sg-all');
  return { html, items };
}
function sugShow(r, q) {
  const { html, items } = sugBuild(r, q); SUG.items = items; SUG.idx = -1;
  if (!html) { SUG.box.classList.add('hidden'); return; }
  SUG.box.innerHTML = html; SUG.box.classList.remove('hidden');
}
function sugMark(i) {
  SUG.box.querySelectorAll('.sg-i').forEach(e => e.classList.toggle('on', +e.dataset.n === i)); SUG.idx = i;
  const e = SUG.box.querySelector('.sg-i.on'); if (e) e.scrollIntoView({ block: 'nearest' });
}
async function sugQuery(q) {
  SUG.q = q; clearTimeout(SUG.timer);
  if (SUG.cache[q]) return sugShow(SUG.cache[q], q);
  if (!q) { sugShow({ artists: [], tracks: [], albums: [], terms: [], genres: [] }, ''); }
  SUG.timer = setTimeout(async () => {
    if (SUG.ctl) SUG.ctl.abort(); SUG.ctl = new AbortController();
    try {
      const r = await fetch('/api/suggest?q=' + encodeURIComponent(q), { signal: SUG.ctl.signal, credentials: 'same-origin' }).then(x => x.json());
      SUG.cache[q] = r; if (SUG.q === q && document.activeElement === $('#q')) sugShow(r, q);
    } catch { }
  }, q ? 160 : 0);
}
function sugPick(it) {
  if (!it) return; SUG.box.classList.add('hidden');
  if (it.type === 'term' || it.type === 'all') { hist.add(it.q); $('#q').value = it.q; location.hash = '#/search/' + encodeURIComponent(it.q); }
  else if (it.type === 'artist') { hist.add(it.a.name); location.hash = `#/artist/${it.a.src}/${it.a.id}`; }
  else if (it.type === 'album') { hist.add(it.a.title); location.hash = '#/album/' + it.a.id; }
  else if (it.type === 'track') { hist.add(it.t.title); reg([it.t]); playTrack(it.t, [it.t], 0); }
  $('#q').blur();
}
(function () {
  const sb = document.querySelector('.searchbox'), inp = $('#q'); if (!sb || !inp) return;
  sb.classList.add('has-sug'); SUG.box = document.createElement('div'); SUG.box.id = 'sug'; SUG.box.className = 'hidden'; sb.append(SUG.box);
  inp.setAttribute('role', 'combobox'); inp.setAttribute('aria-autocomplete', 'list'); inp.setAttribute('aria-controls', 'sug');
  inp.addEventListener('focus', () => sugQuery(inp.value.trim()));
  inp.addEventListener('input', () => sugQuery(inp.value.trim()));
  inp.addEventListener('keydown', e => {
    const open = !SUG.box.classList.contains('hidden'), n = SUG.items.length;
    if (e.key === 'ArrowDown' && n) { e.preventDefault(); sugMark((SUG.idx + 1) % n); }
    else if (e.key === 'ArrowUp' && n) { e.preventDefault(); sugMark((SUG.idx - 1 + n) % n); }
    else if (e.key === 'Escape') { SUG.box.classList.add('hidden'); inp.blur(); }
    else if (e.key === 'Enter') {
      e.preventDefault(); const q = inp.value.trim();
      if (open && SUG.idx >= 0) sugPick(SUG.items[SUG.idx]); else if (q) sugPick({ type: 'all', q });
    }
  });
  SUG.box.addEventListener('mousedown', e => e.preventDefault()); // giu focus o o tim kiem
  SUG.box.addEventListener('click', e => {
    if (e.target.closest('[data-clear]')) { hist.clear(); sugQuery(inp.value.trim()); return; }
    const d = e.target.closest('[data-del]'); if (d) { hist.del(d.dataset.del); sugQuery(inp.value.trim()); return; }
    const it = e.target.closest('.sg-i'); if (it) sugPick(SUG.items[+it.dataset.n]);
  });
  SUG.box.addEventListener('mousemove', e => { const it = e.target.closest('.sg-i'); if (it && +it.dataset.n !== SUG.idx) sugMark(+it.dataset.n); });
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.searchbox')) SUG.box.classList.add('hidden'); });
  inp.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== inp) SUG.box.classList.add('hidden'); }, 150));
})();

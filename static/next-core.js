/* SoundWave Next - loi: cai dat, trang moi, keo tha cac muc, khung keo ra / keo vao.
   Chi gan them vao app cu (boc lai ham), khong sua file nao cua ban V3. */
const NX = (() => {
  const KEY = 'sw_next', DEF = { skin: 'cd', auto: true, px: false, scene: 'auto', body: 'steel', click: true, nav: [], navOff: [], home: [], fold: [], rpW: 360, sideOff: false, pos: {}, size: {}, name: '', voice: false };
  const cfg = { ...DEF }; try { Object.assign(cfg, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch { } };
  const lim = (v, a, b) => Math.max(a, Math.min(b, v)), pages = {};
  const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const slug = s => plain(String(s)).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

  /* ---------- keo bang con tro: dung chung cho moi thu ---------- */
  function drag(e, el, o) {
    if (e.button) return; const nosel = ev => ev.preventDefault(); document.addEventListener('selectstart', nosel); const sx = e.clientX, sy = e.clientY, r = el.getBoundingClientRect(); let on = false, g = null;
    const mv = ev => {
      if (!on) { if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 7) return; on = true; if (o.ghost !== false) { g = el.cloneNode(true); g.removeAttribute('id'); g.classList.add('nx-ghost'); g.style.width = r.width + 'px'; document.body.append(g); el.classList.add('nx-ph'); } document.body.classList.add('nx-drag'); o.start && o.start(); }
      ev.preventDefault(); if (g) g.style.transform = `translate(${r.left + ev.clientX - sx}px,${r.top + ev.clientY - sy}px) rotate(1.2deg)`; o.move && o.move(ev, g, ev.clientX - sx, ev.clientY - sy);
    };
    const up = ev => {
      removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); document.removeEventListener('selectstart', nosel); if (!on) return;
      if (g) g.remove(); el.classList.remove('nx-ph'); document.body.classList.remove('nx-drag');
      const stop = c => { c.preventDefault(); c.stopPropagation(); }; addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => removeEventListener('click', stop, true), 60);
      o.end && o.end(ev);
    };
    addEventListener('pointermove', mv, { passive: false }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }
  const slotAt = (box, sel, y, me) => [...box.querySelectorAll(sel)].filter(x => x !== me && x.parentElement === box && x.offsetParent).find(x => { const r = x.getBoundingClientRect(); return y < r.top + r.height / 2; }) || null;

  /* ---------- menu trai: them muc, keo de sap xep, keo ra ngoai de an ---------- */
  const NAV = [['dia', '💿', 'Sân khấu đĩa CD'], ['pixel', '👾', 'Giao diện Pixel'], ['maycu', '📻', 'Máy nghe cổ điển'], ['nguon', '🔗', 'Nối nguồn nhạc']];
  const nav = $('#sd-nav nav'), fr = $('[data-friend]', nav);
  NAV.forEach(([k, i, n]) => { const a = document.createElement('a'); a.href = '#/' + k; a.dataset.nav = k; a.innerHTML = `<span class="em">${i}</span>${n}`; nav.insertBefore(a, fr); });
  nav.parentElement.insertAdjacentHTML('beforeend', '<div id="nx-tray"></div>');
  const nk = a => a.dataset.nav || 'friend', items = () => [...nav.children].filter(x => x.tagName === 'A');
  const nname = a => a.textContent.replace(/^\P{L}+/u, '').trim();
  function navDraw() {
    if (cfg.nav.length) { const m = new Map(items().map(a => [nk(a), a])); cfg.nav.forEach(k => { const a = m.get(k); if (a) { nav.append(a); m.delete(k); } }); m.forEach(a => nav.append(a)); }
    items().forEach(a => { a.draggable = false; a.hidden = cfg.navOff.includes(nk(a)); a.title = 'Giữ và kéo để đổi chỗ, kéo ra ngoài để ẩn'; });
    const off = items().filter(a => a.hidden), t = $('#nx-tray');
    t.innerHTML = off.length ? `<small>Đã kéo ra ngoài (bấm hoặc kéo để đưa vào lại)</small>${off.map(a => `<button data-back="${nk(a)}">${a.querySelector('.em')?.textContent || '•'} ${esc(nname(a))}</button>`).join('')}` : '';
  }
  const navSave = () => { cfg.nav = items().map(nk); save(); navDraw(); };
  nav.addEventListener('pointerdown', e => {
    const a = e.target.closest('a'); if (!a || e.pointerType === 'touch') return; let out = false;
    drag(e, a, {
      move(ev, g) { const r = $('#side').getBoundingClientRect(); out = ev.clientX > r.right + 50; g.classList.toggle('out', out); g.dataset.tip = out ? 'Thả ra để ẩn mục này' : ''; if (!out) nav.insertBefore(a, slotAt(nav, 'a', ev.clientY, a)); },
      end() { if (out) { cfg.navOff.push(nk(a)); toast(`Đã ẩn “${nname(a)}”, bấm ở cuối menu để đưa vào lại`); } navSave(); },
    });
  });
  $('#nx-tray').addEventListener('pointerdown', e => {
    const b = e.target.closest('[data-back]'); if (!b) return; const a = items().find(x => nk(x) === b.dataset.back);
    const back = () => { cfg.navOff = cfg.navOff.filter(k => k !== b.dataset.back); navSave(); };
    b.onclick = back; drag(e, b, { end(ev) { const r = nav.getBoundingClientRect(); if (ev.clientX > r.right || ev.clientX < r.left) return; nav.insertBefore(a, slotAt(nav, 'a', ev.clientY, a)); back(); } });
  });
  navDraw();
  const uch = SWX.userChanged; SWX.userChanged = function (u) { uch.call(this, u); navDraw(); };

  /* ---------- trang moi + trang chu keo tha duoc ---------- */
  const home0 = viewHome;
  viewHome = async function () {
    const p = (location.hash || '#/').slice(2).split('?')[0].split('/'); if (pages[p[0]]) return pages[p[0]](p);
    await home0(); homeDress();
  };
  function homeDress() {
    const b = $('#home-body'); if (!b || b.dataset.nx || $('.loading', b)) return; b.dataset.nx = 1; let cur = null;
    [...b.children].forEach(el => {
      if (el.matches('h2.sec')) { const k = slug(el.firstChild.textContent); cur = document.createElement('section'); cur.className = 'nx-sec'; cur.dataset.k = k; el.before(cur); el.insertAdjacentHTML('afterbegin', '<button class="nx-grip" title="Kéo để đổi chỗ" aria-label="Kéo để đổi chỗ">⠿</button>'); el.insertAdjacentHTML('beforeend', '<button class="nx-fold" title="Thu gọn / mở ra" aria-label="Thu gọn hoặc mở ra">⌃</button>'); }
      if (cur) cur.append(el);
    });
    b.insertAdjacentHTML('beforeend', `<section class="nx-sec" data-k="cach-nghe"><h2 class="sec"><button class="nx-grip" title="Kéo để đổi chỗ" aria-label="Kéo để đổi chỗ">⠿</button>Cách nghe mới<button class="nx-fold" title="Thu gọn / mở ra" aria-label="Thu gọn hoặc mở ra">⌃</button></h2>${hub()}</section>`);
    if (cfg.home.length) cfg.home.forEach(k => { const s = $(`.nx-sec[data-k="${k}"]`, b); if (s) b.append(s); });
    $$('.nx-sec', b).forEach(s => s.classList.toggle('fold', cfg.fold.includes(s.dataset.k)));
    b.addEventListener('click', e => { const f = e.target.closest('.nx-fold'); if (!f) return; const s = f.closest('.nx-sec'), k = s.dataset.k; s.classList.toggle('fold'); cfg.fold = cfg.fold.filter(x => x !== k); if (s.classList.contains('fold')) cfg.fold.push(k); save(); });
    b.addEventListener('pointerdown', e => {
      if (!e.target.closest('.nx-grip')) return; const s = e.target.closest('.nx-sec'), h = $('h2', s);
      drag(e, h, { start() { b.classList.add('sorting'); }, move(ev) { const m = $('#main'), r = m.getBoundingClientRect(); if (ev.clientY < r.top + 60) m.scrollBy(0, -14); else if (ev.clientY > r.bottom - 60) m.scrollBy(0, 14); b.insertBefore(s, slotAt(b, '.nx-sec', ev.clientY, s)); }, end() { b.classList.remove('sorting'); cfg.home = $$('.nx-sec', b).map(x => x.dataset.k); save(); } });
    });
  }
  const hub = () => `<div class="hub nx-hub"><a href="#/dia" style="--c:#7f9b86"><i>💿</i><b>Sân khấu đĩa CD</b><span>Đĩa in bìa bài hát xoay giữa rừng sương, tên bài tan thành ô vuông rồi hiện lại.</span></a><a href="#/pixel" style="--c:#38c9d6"><i>👾</i><b>Giao diện Pixel</b><span>Ban nhạc pixel chạy theo bài, lời hát phóng to từng chữ.</span></a><a href="#/maycu" style="--c:#c98d4b"><i>📻</i><b>Máy nghe cổ điển</b><span>Xoay núm để lướt bìa, bấm giữa để phát.</span></a><a href="#/nguon" style="--c:#1ed760"><i>🔗</i><b>Nối nguồn nhạc</b><span>Dán link Spotify, SoundCloud, Zing MP3, YouTube, Apple Music, Deezer.</span></a></div>`;
  const vc = SWX.viewCreate; SWX.viewCreate = function () { vc.call(this); view.insertAdjacentHTML('beforeend', '<h2 class="sec">Cách nghe mới</h2>' + hub()); };

  /* ---------- khung trai / phai: keo mep de doi co, keo sat mep de cat, keo ra lai ---------- */
  const app = $('#app'), rp = $('#rp');
  const side = off => { cfg.sideOff = off; document.body.classList.toggle('nx-side-off', off); save(); };
  document.body.insertAdjacentHTML('beforeend', '<button id="nx-el" class="nx-edge" title="Kéo ra hoặc bấm để mở menu">›</button><button id="nx-er" class="nx-edge" title="Kéo ra hoặc bấm để mở bảng Đang phát">‹</button><div id="nx-drop">＋ Thả vào đây để thêm vào hàng chờ</div>');
  side(cfg.sideOff);
  $('#side-resizer').addEventListener('pointermove', e => { if (document.body.classList.contains('side-resizing')) { const off = e.clientX < 130; if (off !== cfg.sideOff) side(off); } });
  const setRp = w => { cfg.rpW = lim(w, 280, 620); app.style.setProperty('--rp-w', cfg.rpW + 'px'); }; setRp(cfg.rpW);
  rp.insertAdjacentHTML('beforeend', '<div id="nx-rpg" title="Kéo để đổi độ rộng, kéo sát mép để cất"></div>');
  const rpDrag = e => drag(e, e.currentTarget, { ghost: false, move(ev) { const w = innerWidth - ev.clientX - 8; if (w < 170) { if (RP.open) rpClose(); } else { if (!RP.open) rpOpen(); setRp(w); } }, end: save });
  $('#nx-rpg').addEventListener('pointerdown', rpDrag); $('#nx-er').addEventListener('pointerdown', rpDrag); $('#nx-er').onclick = () => rpOpen();
  $('#nx-el').addEventListener('pointerdown', e => drag(e, e.currentTarget, { ghost: false, move(ev) { const off = ev.clientX < 130; if (off !== cfg.sideOff) side(off); if (!off) app.style.setProperty('--side-width', lim(ev.clientX - 8, 280, 600) + 'px'); } })); $('#nx-el').onclick = () => side(false);

  /* ---------- cua so noi: Ban AI, nut AI, khung video ---------- */
  function place(el, k) { const p = cfg.pos[k]; if (!p) return; const w = el.offsetWidth || 60, h = el.offsetHeight || 60; Object.assign(el.style, { left: lim(p[0], 4, Math.max(4, innerWidth - w - 4)) + 'px', top: lim(p[1], 4, Math.max(4, innerHeight - h - 4)) + 'px', right: 'auto', bottom: 'auto' }); }
  function floaty(el, handle, k) {
    handle.style.touchAction = 'none'; handle.classList.add('nx-mv');
    handle.addEventListener('pointerdown', e => { if (e.target.closest('button') && e.target.closest('button') !== handle) return; const r = el.getBoundingClientRect(); drag(e, handle, { ghost: false, move(ev, g, dx, dy) { cfg.pos[k] = [r.left + dx, r.top + dy]; place(el, k); }, end: save }); });
    handle.addEventListener('dblclick', e => { if (e.target.closest('button')) return; delete cfg.pos[k]; save(); ['left', 'top', 'right', 'bottom'].forEach(x => el.style[x] = ''); });
  }
  const frb = $('#fr'), frh = $('#fr header');
  if (innerWidth > 860) {
    floaty(frb, frh, 'fr'); frh.title = 'Kéo để di chuyển, nhấp đúp để trả về chỗ cũ';
    if (cfg.size.fr) { frb.style.width = cfg.size.fr[0] + 'px'; frb.style.height = cfg.size.fr[1] + 'px'; }
    frb.addEventListener('pointerup', () => { if (frb.style.width) { cfg.size.fr = [frb.offsetWidth, frb.offsetHeight]; save(); } });
  }
  floaty($('#fr-btn'), $('#fr-btn'), 'frb'); floaty($('#yt-box'), $('#yt-box .yt-head'), 'yt');
  const fo = frOpen; frOpen = function () { fo(); if (innerWidth > 860) place(frb, 'fr'); }; $('#fr-btn').onclick = () => frOpen();
  const replace = () => { place($('#fr-btn'), 'frb'); if (FR.open && innerWidth > 860) place(frb, 'fr'); }; addEventListener('resize', replace); replace();
  /* khung video YouTube: nam trong giao dien moi neu dang mo, luon hien ro theo quy dinh cua YouTube */
  const slot = () => { const s = $('.nx-yt.on'); if (!s || !s.offsetParent) return null; const r = s.getBoundingClientRect(); return r.width >= 200 && r.height >= 110 && r.top >= 0 && r.bottom <= innerHeight + 1 ? r : null; };
  const yp = ytPlace; ytPlace = function () {
    const b = $('#yt-box'); if (!b || b.classList.contains('hidden')) return; const r = !document.body.classList.contains('mini') && slot();
    if (r) { b.classList.remove('dock', 'mini'); b.classList.add('slot'); Object.assign(b.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', right: 'auto', bottom: 'auto', zIndex: 66 }); return; }
    yp(); if (b.classList.contains('dock')) { place(b, 'yt'); if ($('#nx') && !$('#nx').classList.contains('hidden')) b.style.zIndex = 66; }
  };

  /* ---------- keo bai hat tha vao hang cho / Ban AI ---------- */
  let song = null; const zone = e => e.target.closest && e.target.closest('#nx-drop,#rp,#player,#fr');
  document.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') return; const r = e.target.closest('.row[data-play],.card[data-play],.lib-i[data-play]'); if (r) { r.draggable = true; $$('img,a', r).forEach(x => x.draggable = false); } }, true);
  document.addEventListener('dragstart', e => { const r = e.target.closest && e.target.closest('[data-play]'); if (!r || !T[r.dataset.play]) return; song = T[r.dataset.play]; e.dataTransfer.effectAllowed = 'copy'; e.dataTransfer.setData('text/plain', `${song.title} - ${song.artist}`); document.body.classList.add('nx-song'); });
  document.addEventListener('dragend', () => { song = null; document.body.classList.remove('nx-song'); $$('.nx-over').forEach(x => x.classList.remove('nx-over')); });
  document.addEventListener('dragover', e => { if (!song) return; const z = zone(e); $$('.nx-over').forEach(x => x !== z && x.classList.remove('nx-over')); if (z) { e.preventDefault(); z.classList.add('nx-over'); } });
  document.addEventListener('drop', e => { if (!song) return; const z = zone(e), t = song; if (!z) return; e.preventDefault(); if (z.id === 'fr') frSend(`Kể mình nghe về bài “${t.title}” của ${t.artist}`); else qAdd(t); });

  /* ---------- giao dien pixel cho ca app ---------- */
  const pxTheme = on => { cfg.px = on; document.body.classList.toggle('nx-px', on); save(); }; pxTheme(cfg.px);
  document.head.insertAdjacentHTML('beforeend', '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Great+Vibes&family=VT323&family=Handjet:wght@400..700&display=swap">');
  const reset = () => { Object.assign(cfg, { nav: [], navOff: [], home: [], fold: [], rpW: 360, sideOff: false, pos: {}, size: {} }); save(); location.reload(); };

  /* ---------- biet bai duoc chon tay hay tu chuyen ---------- */
  const st = { auto: false }, n0 = next, p0 = prev, wrap = f => function (...a) { st.auto = true; try { return f.apply(this, a); } finally { st.auto = false; } };
  next = wrap(n0); prev = wrap(p0); $('#b-prev').onclick = $('#np-prev').onclick = () => prev();
  return { cfg, save, lim, pages, hash, slug, drag, st, pxTheme, reset, hub, place, floaty, slot };
})();

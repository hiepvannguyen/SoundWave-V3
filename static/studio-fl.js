/* SoundWave Studio - giao dien kieu DAW: Browser, Channel Rack, Playlist nhieu track, Piano Roll, Mixer */
const FLW = Object.assign({ br: innerWidth > 1250, rk: true, pl: true, lo: true, full: false }, (() => { try { return JSON.parse(localStorage.getItem('sw_fl') || '{}'); } catch { return {}; } })());
const PL = { z: 3, snap: 16, tool: 'draw', only: false, len: STEPS, HW: 118, RH: 22, TH: 32, drag: null, sx: 0, sy: 0 };
const RL = { z: 1, chord: 'one', ghost: true, VH: 56, drag: null };
const PATC = ['#ff5a8a', '#5ac8ff', '#b58bff', '#8dff5a', '#ffc15a', '#5affd0', '#ff5ae8', '#c8c8c8'];
const CHORDS = { one: ['Nốt đơn'], tri: ['Hợp âm theo giọng'], maj: ['Trưởng', 0, 4, 7], min: ['Thứ', 0, 3, 7], dom7: ['7', 0, 4, 7, 10], min7: ['m7', 0, 3, 7, 10], maj7: ['maj7', 0, 4, 7, 11], sus4: ['sus4', 0, 5, 7], oct: ['Quãng 8', 0, 12] };
const flSave = () => { try { localStorage.setItem('sw_fl', JSON.stringify(FLW)); } catch { } };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function stFreeTrack() { const P = STU.proj, u = new Set([...P.arr.map(k => k.tr), ...P.clips.map(k => k.tr)]); for (let i = 0; i < NTRK; i++) if (!u.has(i)) return i; return NTRK - 1; }

/* ---- num xoay ---- */
const knob = (act, v, min, max, label, def) => `<span class="knob" role="slider" tabindex="0" data-act="${act}" data-min="${min}" data-max="${max}" data-def="${def}" data-v="${v}" aria-label="${label}" aria-valuemin="${min}" aria-valuemax="${max}" aria-valuenow="${v}" title="${label}: ${v}" style="--r:${-135 + 270 * (v - min) / (max - min)}deg"></span>`;
function knobSet(k, v) { const d = k.dataset, lo = +d.min, hi = +d.max; v = Math.round(clamp(v, lo, hi)); if (v === +d.v) return; d.v = v; k.value = v; k.style.setProperty('--r', -135 + 270 * (v - lo) / (hi - lo) + 'deg'); k.title = `${k.getAttribute('aria-label')}: ${v}`; k.setAttribute('aria-valuenow', v); k.dispatchEvent(new Event('input', { bubbles: true })); stHint(k.title); }
document.addEventListener('pointerdown', e => {
  const k = e.target.closest && e.target.closest('.knob'); if (!k) return; e.preventDefault(); k.focus(); k.setPointerCapture(e.pointerId); const y0 = e.clientY, v0 = +k.dataset.v, span = k.dataset.max - k.dataset.min;
  const mv = ev => knobSet(k, v0 + (y0 - ev.clientY) / (ev.shiftKey ? 500 : 130) * span), up = () => { k.removeEventListener('pointermove', mv); k.removeEventListener('pointerup', up); k.removeEventListener('pointercancel', up); };
  k.addEventListener('pointermove', mv); k.addEventListener('pointerup', up); k.addEventListener('pointercancel', up);
});
document.addEventListener('dblclick', e => { const k = e.target.closest('.knob'); if (k) knobSet(k, +k.dataset.def); });
document.addEventListener('keydown', e => { const k = e.target.closest && e.target.closest('.knob'); if (!k) return; const s = (k.dataset.max - k.dataset.min) / 20, d = { ArrowUp: s, ArrowRight: s, ArrowDown: -s, ArrowLeft: -s }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); knobSet(k, +k.dataset.v + d); } }, true);
const stHint = t => { const h = $('#st-hintbar'); if (h) h.textContent = t; };

/* ---- khung giao dien ---- */
function stHTML() {
  const p = STU.proj, tg = (k, ic, t) => `<button data-tg="${k}" class="${FLW[k] ? 'on' : ''}" title="${t}">${ic}</button>`, wh = (k, t, x) => `<header><b>${t}</b><span>${x || ''}<button class="w-x" data-hide="${k}" title="Ẩn cửa sổ">—</button></span></header>`;
  return `<div class="stu fl"><div class="fl-top">
   <div class="fl-row"><input id="st-name" class="st-name" value="${esc(p.name)}" maxlength="60" title="Tên bài" aria-label="Tên bài">
    <div class="st-files"><button class="btn sm" id="st-new">Mới</button><button class="btn sm" id="st-open">📂 Mở</button><button class="btn sm" id="st-save">💾 Lưu</button><button class="btn sm" id="st-imp" title="Nhập file âm thanh (mp3, wav, m4a…) hoặc MIDI">📥 Nhập</button><button class="btn sm" id="st-mv" title="Dựng music video cho bài này">📽 Làm MV</button><button class="btn pri sm" id="st-export">⬇ Xuất file</button><input type="file" id="st-file" accept=".json,application/json" hidden><input type="file" id="st-impf" multiple accept="audio/*,.mid,.midi,.json" hidden></div>
    <div class="fl-hint" id="st-hintbar">Chào mừng đến SoundWave Studio</div></div>
   <div class="fl-row"><div class="seg" id="st-mode"><button data-m="pattern" class="${STU.mode === 'pattern' ? 'on' : ''}" title="Chỉ phát pattern đang mở">PAT</button><button data-m="song" class="${STU.mode === 'song' ? 'on' : ''}" title="Phát cả Playlist">SONG</button></div>
    <div class="st-tr"><button id="st-play" class="st-play" title="Phát / tạm dừng (Space)">▶</button><button id="st-stop" title="Dừng, về đầu">■</button><button id="st-rec" class="${STU.rec ? 'on' : ''}" title="Ghi nốt từ bàn phím vào pattern">●</button><button id="st-metro" class="${STU.metro ? 'on' : ''}" title="Máy đếm nhịp">⏱</button></div>
    <label class="lcd">BPM<input id="st-bpm" type="number" min="40" max="220" value="${p.bpm}"></label><div class="lcd wide2">Ô : phách : 1/16<b id="st-time">001:1:1</b></div>
    <div class="fl-pat"><button data-pp="-1" aria-label="Pattern trước">◂</button><select id="st-pats" aria-label="Pattern">${Array.from({ length: NPAT }, (_, i) => `<option value="${i}" ${i === p.curPat ? 'selected' : ''}>Pattern ${i + 1}${p.channels.some(c => patUsed(c, i)) ? ' •' : ''}</option>`).join('')}</select><button data-pp="1" aria-label="Pattern sau">▸</button><button id="st-dup" title="Chép pattern này sang pattern trống">⧉</button></div>
    <label class="st-f">Giọng<span><select id="st-key" aria-label="Nốt chủ">${NOTE_NAMES.map((n, i) => `<option value="${i}" ${i === p.key ? 'selected' : ''}>${n}</option>`).join('')}</select><select id="st-scale" aria-label="Âm giai">${Object.keys(SCALES).map(k => `<option value="${k}" ${k === p.scale ? 'selected' : ''}>${SCALE_LABEL[k]}</option>`).join('')}</select></span></label>
    <div class="fl-k">${knob('swing', Math.round(p.swing * 100), 0, 30, 'Swing', 0)}<small>Swing</small></div><div class="fl-k">${knob('master', Math.round(p.master * 100), 0, 100, 'Âm lượng tổng', 85)}<small>Master</small></div><canvas id="st-scope" width="130" height="34" title="Dạng sóng đầu ra"></canvas>
    <div class="fl-tg" id="st-tg"><button id="st-undo" title="Hoàn tác (Ctrl+Z)">↶</button><button id="st-redo" title="Làm lại (Ctrl+Y)">↷</button>${tg('br', '🗂', 'Browser')}${tg('rk', '▤', 'Channel Rack (F6)')}${tg('pl', '▦', 'Playlist (F8)')}${tg('lo', '🎹', 'Piano Roll / Mixer (F7, F9)')}<button id="st-keys" class="${STU.keys ? 'on' : ''}" title="Đánh đàn bằng bàn phím máy tính: hàng Z và hàng Q">⌨</button><button id="st-midi" title="Kết nối đàn MIDI">MIDI</button>${tg('full', '⛶', 'Toàn màn hình')}</div></div></div>
   <details class="st-theme" ${STU.themeOpen === false ? '' : 'open'}><summary>🎵 Làm nhạc theo chủ đề</summary><div id="st-banner">${stBannerHTML()}</div></details>
   <div class="fl-main ${FLW.br ? '' : 'nobr'}">${FLW.br ? '<aside class="fl-br" id="fl-br"></aside>' : ''}<div class="fl-work">
    ${FLW.rk ? `<section class="win w-rack">${wh('rk', 'Channel Rack', '<button class="btn sm" id="st-addch">＋ Thêm kênh</button>')}<div id="rack" class="rack"></div></section>` : ''}
    ${FLW.pl ? `<section class="win w-list">${wh('pl', 'Playlist', `<span class="seg pl-tools" id="pl-tools">${[['draw', '✏️', 'Vẽ / kéo clip'], ['paint', '🖌', 'Quét nhiều clip'], ['slice', '✂', 'Cắt clip'], ['erase', '🧽', 'Xoá (hoặc chuột phải)']].map(([k, i, t]) => `<button data-tool="${k}" class="${PL.tool === k ? 'on' : ''}" title="${t}">${i}</button>`).join('')}</span><select id="pl-snap" title="Bắt lưới" aria-label="Bắt lưới">${[[32, '2 ô nhịp'], [16, '1 ô nhịp'], [4, '1 phách'], [1, '1/16']].map(([v, t]) => `<option value="${v}" ${PL.snap === v ? 'selected' : ''}>${t}</option>`).join('')}</select><label class="sm"><input type="checkbox" id="pl-only" ${PL.only ? 'checked' : ''}> Chỉ kênh đang chọn</label><button class="btn sm" data-pl="split" title="Tách clip pattern thành từng kênh">Tách kênh</button><button class="btn sm" data-pl="x">Xoá hết</button><button class="btn sm" data-pl="-" aria-label="Thu nhỏ">−</button><button class="btn sm" data-pl="+" aria-label="Phóng to">＋</button>`)}<div id="plist"></div></section>` : ''}
    ${FLW.lo ? `<section class="win w-low"><header><div class="tabs" id="st-low"><button data-w="roll">🎹 Piano Roll</button><button data-w="mixer">🎚 Mixer</button><button data-w="audio">🎙 Audio</button></div><span><span id="st-lowtools"></span><button class="w-x" data-hide="lo" title="Ẩn cửa sổ">—</button></span></header><div id="low"></div></section>` : ''}
   </div></div></div>`;
}
function stView(keep) {
  if (!STU.proj) STU.proj = stLoad() || (S.cur && S.ins ? genProject(S.ins.genre, S.ins.mood, S.cur.key, `Beat theo “${S.cur.title}”`) : blankProject());
  STU.sel = clamp(STU.sel, 0, STU.proj.channels.length - 1); if (!STU.hist.length) stSnap();
  view.innerHTML = stHTML(); document.body.classList.toggle('stu-full', FLW.full); stBind(); stBrowser(); stRack(); stPlaylist(); stLow(); stUndoUI(); audLoadAll();
  cancelAnimationFrame(STU.raf); STU.raf = requestAnimationFrame(stLoop); stTransportUI();
  if (!keep && S.cur && !S.ins && typeof getInsight === 'function') getInsight(S.cur).then(i => { S.ins = i; const b = $('#st-banner'); if (b) { b.innerHTML = stBannerHTML(); stBindBanner(); } }).catch(() => { });
}
const stUndoUI = () => { const u = $('#st-undo'); if (u) { u.disabled = STU.hi <= 0; $('#st-redo').disabled = STU.hi >= STU.hist.length - 1; } };
function stSetPat(i) { STU.proj.curPat = (i + NPAT) % NPAT; const s = $('#st-pats'); if (s) s.value = STU.proj.curPat; stRack(); stLow(); stPlaylist(); stAuto(); }

/* ---- browser ---- */
function stBrowser() {
  const b = $('#fl-br'); if (!b) return; const it = (d, c, t, plus) => `<div class="br-i" ${d} style="--c:${c}" tabindex="0"><i></i><span>${t}</span>${plus ? '<button title="Thêm vào dự án">＋</button>' : ''}</div>`;
  const sec = (t, h, o) => `<details ${o ? 'open' : ''}><summary>${t}</summary>${h}</details>`, files = Object.values(AUD);
  b.innerHTML = `<p class="br-h">Browser</p>` + sec('🥁 Trống', DRUM_INST.filter(i => i !== 'sample').map(i => it(`data-bi="${i}"`, INST_COLOR[i], INST_LABEL[i], 1)).join(''), 1) + sec('🎹 Nhạc cụ', SYN_INST.map(i => it(`data-bi="${i}"`, INST_COLOR[i], INST_LABEL[i], 1)).join(''), 1)
    + sec('🎙 File của tôi', files.map(f => it(`data-bf="${f.id}"`, '#4dd0e1', esc(f.name), 1)).join('') + '<button class="btn sm" data-bimp>📥 Nhập file</button>', files.length) + sec('✨ Beat mẫu', GENRE_OPTS.map(g => it(`data-bg="${g[0]}"`, '#ffb020', g[1])).join(''));
  const add = d => { if (d.bf) { AED.sel = d.bf; return aedOp('clip'); } stAddChan(d.bi); };
  b.onclick = e => { if (e.target.closest('[data-bimp]')) return $('#st-impf').click(); const i = e.target.closest('.br-i'); if (!i) return; const d = i.dataset; if (e.target.tagName === 'BUTTON') return add(d);
    if (d.bi) stPreview(mkChan(d.bi), 60 + STU.proj.key - (RANGE[d.bi] && RANGE[d.bi][1] < 70 ? 24 : 0)); else if (d.bf) { AED.sel = d.bf; AED.s = AED.e = null; AED.cur = 0; aedPlay(); } else if (d.bg && (!STU.proj.channels.some(c => c.pats.some((_, k) => patUsed(c, k))) || confirm('Thay dự án hiện tại bằng beat mẫu mới? Bạn có thể bấm ↶ để hoàn tác.'))) { STU.seed++; stGenerate(d.bg, $('#st-m').value); } };
  b.ondblclick = e => { const i = e.target.closest('.br-i'); if (i && !i.dataset.bg && e.target.tagName !== 'BUTTON') add(i.dataset); };
}
function stAddChan(inst) { const P = STU.proj; if (P.channels.length >= MAXCH) return toast(`Tối đa ${MAXCH} kênh`); P.channels.push(mkChan(inst, null, { vol: .75 })); STU.sel = P.channels.length - 1; if (DRUM_INST.includes(inst)) stRack(); else { STU.low = 'roll'; stRack(); stLow(); } stMix(); stAuto(); toast('Đã thêm kênh ' + INST_LABEL[inst]); }

/* ---- channel rack ---- */
function stRack() {
  const p = STU.proj, wrap = $('#rack'); if (!wrap) return; const x = wrap.scrollLeft;
  wrap.innerHTML = p.channels.map((ch, i) => { const arr = ch.pats[p.curPat]; let body;
    if (ch.kind === 'drum') body = `<div class="steps">${Array.from({ length: STEPS }, (_, s) => `<i class="st drum ${arr[s] ? 'on' : ''} ${(s >> 2) % 2 ? 'alt' : ''}" data-s="${s}" style="${arr[s] ? `opacity:${.45 + .55 * Math.min(1, arr[s])}` : ''}"></i>`).join('')}</div>`;
    else { const lo = Math.min(...arr.map(n => n.p), 200) - 1, hi = Math.max(...arr.map(n => n.p), 0) + 1, h = Math.max(10, hi - lo); body = `<button class="cr-roll" data-act="roll" title="Mở Piano Roll"><svg viewBox="0 0 ${STEPS} ${h}" preserveAspectRatio="none">${arr.map(n => `<rect x="${n.s}" y="${hi - n.p}" width="${n.l - .12}" height="1" fill="${ch.color}"/>`).join('')}</svg>${arr.length ? '' : '<em>Bấm để vẽ nốt</em>'}</button>`; }
    return `<div class="cr ${i === STU.sel ? 'sel' : ''}" data-i="${i}" style="--c:${ch.color}"><button class="led ${ch.mute ? '' : 'on'}" data-act="mute" title="Bật/tắt kênh"></button>${knob('pan', Math.round(ch.pan * 100), -100, 100, 'Pan ' + esc(ch.name), 0)}${knob('vol', Math.round(ch.vol * 100), 0, 100, 'Âm lượng ' + esc(ch.name), 80)}
     <button class="cr-name" data-act="sel" title="Bấm để chọn, bấm đúp để đổi tên">${esc(ch.name)}</button><button class="cr-s ${ch.solo ? 'on' : ''}" data-act="solo" title="Solo">S</button>${body}</div>`; }).join(''); wrap.scrollLeft = x;
}

/* ---- playlist ---- */
const _pk = new WeakMap();
function wavePeaks(buf) { let a = _pk.get(buf); if (a) return a; const d = buf.getChannelData(0), n = Math.min(4000, Math.ceil(buf.duration * 40)), w = d.length / n; a = new Float32Array(n); for (let i = 0; i < n; i++) { let m = 0; for (let k = Math.floor(i * w), e = Math.min(d.length, (i + 1) * w), st = Math.max(1, w >> 6); k < e; k += st) m = Math.max(m, Math.abs(d[k])); a[i] = m; } _pk.set(buf, a); return a; }
const plLen = () => Math.max(songLen(STU.proj) + 128, 512);
function stPlaylist() {
  const el = $('#plist'); if (!el) return;
  if (!$('#pl-sc')) { el.innerHTML = `<div id="pl-sc"><div id="pl-sz"><canvas id="pl-cv"></canvas><div id="pl-ph"></div></div></div>`; const sc = $('#pl-sc'); $('#pl-sz').style.cssText = `width:${PL.HW + plLen() * PL.z}px;height:${PL.RH + NTRK * PL.TH}px`; sc.scrollLeft = PL.sx; sc.scrollTop = PL.sy; sc.onscroll = () => { PL.sx = sc.scrollLeft; PL.sy = sc.scrollTop; plDraw(); };
    const c = $('#pl-cv'); c.onpointerdown = plDown; c.ondblclick = plDbl; c.oncontextmenu = e => e.preventDefault(); sc.addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); plZoom(e.deltaY < 0 ? 1.25 : .8, e.clientX); }, { passive: false }); }
  $('#pl-sz').style.width = PL.HW + plLen() * PL.z + 'px'; plDraw(); stHead(STU.playing && STU.cur ? STU.cur.gs : STU.start);
}
function plZoom(f, cx) { const sc = $('#pl-sc'), r = sc.getBoundingClientRect(), x = (cx ?? r.left + r.width / 2) - r.left - PL.HW, gs = (sc.scrollLeft + x) / PL.z; PL.z = clamp(PL.z * f, .6, 24); $('#pl-sz').style.width = PL.HW + plLen() * PL.z + 'px'; sc.scrollLeft = gs * PL.z - x; plDraw(); }
const trkName = (P, t) => { if (P.trk[t] && P.trk[t].name) return P.trk[t].name; const k = P.arr.find(k => k.tr === t); if (k) { const c = k.ch && P.channels.find(c => c.id === k.ch); return c ? c.name : 'Pattern'; } return P.clips.some(c => c.tr === t) ? 'Audio' : 'Track ' + (t + 1); };
function plDraw() {
  const sc = $('#pl-sc'), cv = $('#pl-cv'); if (!sc || !cv) return; const P = STU.proj, W = sc.clientWidth, H = sc.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2), { z, HW, RH, TH } = PL;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px'; }
  const x = cv.getContext('2d'), sx = sc.scrollLeft, sy = sc.scrollTop, X = g => HW + g * z - sx, Y = t => RH + t * TH - sy, g0 = Math.max(0, Math.floor(sx / z)), g1 = g0 + Math.ceil(W / z); x.setTransform(dpr, 0, 0, dpr, 0, 0);
  x.fillStyle = '#26323a'; x.fillRect(0, 0, W, H); for (let t = 0; t < NTRK; t++) if (t % 2) { x.fillStyle = '#2a3740'; x.fillRect(HW, Y(t), W, TH); }
  const unit = z >= 8 ? 1 : z >= 2 ? 4 : 16; for (let g = Math.floor(g0 / unit) * unit; g < g1; g += unit) { x.fillStyle = g % 16 === 0 ? '#0e1417' : g % 4 === 0 ? '#1b252b' : '#222d34'; x.fillRect(X(g), RH, 1, H); } x.fillStyle = '#1a2329'; for (let t = 0; t <= NTRK; t++) x.fillRect(HW, Y(t), W, 1);
  x.font = '600 10px system-ui'; x.textBaseline = 'middle';
  const box = (s, len, tr, col, name, body, mute) => { const a = X(s), w = len * z, y = Y(tr) + 1, h = TH - 2; if (a + w < HW || a > W || y > H || y + h < RH) return; x.save(); x.beginPath(); x.rect(a + .5, y, w - 1, h); x.clip(); if (mute) x.globalAlpha = .35;
    x.fillStyle = '#12181c'; x.fillRect(a, y, w, h); x.fillStyle = col; x.globalAlpha *= .34; x.fillRect(a, y, w, h); x.globalAlpha = mute ? .35 : 1; x.fillRect(a, y, w, 11); body(a, y + 12, w, h - 13, col); x.fillStyle = '#0b1013'; x.fillText(name, Math.max(a, HW) + 4, y + 6); x.restore(); };
  const notes = (ch, pat, a, y, w, h, off, len) => { const arr = ch.pats[pat]; if (!arr) return; if (ch.kind === 'drum') { for (let g = 0; g < len; g++) { const v = arr[(g + off) % STEPS]; if (v) x.fillRect(a + g * z, y + h * (1 - v * .85), Math.max(1, z * .6), h * v * .85); } return; }
    let lo = 200, hi = 0; for (const n of arr) { lo = Math.min(lo, n.p); hi = Math.max(hi, n.p); } const r = Math.max(6, hi - lo + 1); for (let o = -off; o < len; o += STEPS) for (const n of arr) x.fillRect(a + (o + n.s) * z, y + (hi - n.p) / r * h, Math.max(1, n.l * z - .6), Math.max(1.5, h / r)); };
  const byId = new Map(P.channels.map(c => [c.id, c]));
  for (const k of P.arr) { const ch = byId.get(k.ch); box(k.s, k.len, k.tr, ch ? ch.color : PATC[k.pat % 8], (ch ? ch.name + ' · ' : 'Pattern ') + (k.pat + 1), (a, y, w, h, col) => { x.fillStyle = ch ? col : '#ffffffb0'; if (ch) notes(ch, k.pat, a, y, w, h, k.off || 0, k.len); else { const l = P.channels.filter(c => patUsed(c, k.pat)); l.forEach((c, i) => { x.fillStyle = c.color; notes(c, k.pat, a, y + i * h / l.length, w, h / l.length, k.off || 0, k.len); }); } }, trkMute(P, k.tr)); }
  for (const k of P.clips) { const f = AUD[k.file]; if (!f || !f.buf) continue; box(k.start, clipSteps(P, k), k.tr, '#4dd0e1', '🎙 ' + f.name, (a, y, w, h, col) => { const pk = wavePeaks(f.buf); x.fillStyle = col; for (let i = Math.max(0, Math.floor(HW - a)); i < w && a + i < W; i++) { const v = pk[Math.floor(i / w * pk.length)] * h * (k.gain ?? 1); x.fillRect(a + i, y + (h - v) / 2, 1, Math.max(1, v)); } }, trkMute(P, k.tr)); }
  const end = X(songLen(P)); if (end > HW) { x.fillStyle = '#0005'; x.fillRect(end, RH, W, H); x.fillStyle = '#ffb020'; x.fillRect(end, 0, 1, H); }
  x.fillStyle = '#39474f'; x.fillRect(0, 0, W, RH); x.fillStyle = '#c9d6dc'; const bu = z * 16 < 26 ? 4 : z * 16 < 50 ? 2 : 1; for (let b = Math.floor(g0 / 16 / bu) * bu; b * 16 < g1; b += bu) { x.fillStyle = '#5b6b74'; x.fillRect(X(b * 16), 12, 1, RH); x.fillStyle = '#d5e0e5'; x.fillText(b + 1, X(b * 16) + 4, 11); }
  x.fillStyle = '#313d44'; x.fillRect(0, 0, HW, H); x.save(); x.beginPath(); x.rect(0, RH, HW, H); x.clip(); for (let t = 0; t < NTRK; t++) { const y = Y(t); x.fillStyle = t % 2 ? '#3a474f' : '#36434a'; x.fillRect(0, y, HW - 1, TH - 1); x.fillStyle = trkMute(P, t) ? '#1d262b' : '#8fe36b'; x.beginPath(); x.arc(HW - 14, y + TH / 2, 4.5, 0, 7); x.fill(); x.fillStyle = trkMute(P, t) ? '#7d8a91' : '#dfe8ec'; x.fillText(trkName(P, t).slice(0, 14), 8, y + TH / 2); } x.restore();
  x.fillStyle = '#39474f'; x.fillRect(0, 0, HW, RH); x.fillStyle = '#9fb0b8'; x.fillText(`${Math.ceil(songLen(P) / 16)} ô nhịp · ${fmt(songLen(P) * stMs())}`, 8, 11);
}
function plHit(e) {
  const P = STU.proj, c = $('#pl-cv'), r = c.getBoundingClientRect(), sc = $('#pl-sc'), px = e.clientX - r.left, py = e.clientY - r.top, g = (px - PL.HW + sc.scrollLeft) / PL.z, tr = Math.floor((py - PL.RH + sc.scrollTop) / PL.TH), o = { g, tr, zone: py < PL.RH ? 'ruler' : px < PL.HW ? 'head' : 'grid', px };
  if (o.zone === 'grid') { for (let i = P.clips.length - 1; i >= 0 && !o.a; i--) { const k = P.clips[i]; if (k.tr === tr && g >= k.start && g < k.start + clipSteps(P, k)) o.a = k; } if (!o.a) for (let i = P.arr.length - 1; i >= 0; i--) { const k = P.arr[i]; if (k.tr === tr && g >= k.s && g < k.s + k.len) { o.k = k; o.edge = (k.s + k.len - g) * PL.z < Math.min(8, k.len * PL.z / 3); break; } } } return o;
}
const snapF = v => Math.max(0, Math.floor(v / PL.snap) * PL.snap), snapR = v => Math.max(0, Math.round(v / PL.snap) * PL.snap);
function plNew(h) { const P = STU.proj, k = { tr: h.tr, s: snapF(h.g), len: Math.max(PL.snap, PL.len), pat: P.curPat }; if (PL.only) k.ch = stCh().id; if (k.s + k.len > 8192) return null; if (P.arr.some(q => q.tr === k.tr && q.s < k.s + k.len && q.s + q.len > k.s && PL.tool === 'paint')) return null; P.arr.push(k); return k; }
function plDel(h) { const P = STU.proj; if (h.k) P.arr.splice(P.arr.indexOf(h.k), 1); else if (h.a) P.clips.splice(P.clips.indexOf(h.a), 1); else return false; plDraw(); return true; }
function plDown(e) {
  const h = plHit(e), P = STU.proj, c = e.target, touch = e.pointerType === 'touch';
  if (h.tr >= NTRK || h.tr < 0 && h.zone !== 'ruler') return;
  if (h.zone === 'ruler') { const go = ev => { const q = plHit(ev), g = Math.max(0, Math.floor(q.g / 4) * 4); if (g >= songLen(P)) return; STU.start = g; if (STU.playing) STU.gs = g; else stHead(g); }; go(e); return plTrack(c, e, go, () => { }); }
  if (h.zone === 'head') { const t = P.trk[h.tr] || (P.trk[h.tr] = {}); for (let i = 0; i < h.tr; i++) P.trk[i] = P.trk[i] || {}; if (h.px > PL.HW - 30) { t.mute = !t.mute; stAuto(); plDraw(); } return; }
  if (touch) { let mv = false; const x0 = e.clientX, y0 = e.clientY; return plTrack(c, e, ev => { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > 8) mv = true; }, () => { if (!mv) { plTap(h); stAuto(); stPlaylist(); } }); } // cham: khong chan thao tac cuon
  if (e.button === 2 || PL.tool === 'erase') { if (h.a && e.button === 2) return stClipMenu(P.clips.indexOf(h.a), e.clientX, e.clientY); plDel(h); return plTrack(c, e, ev => plDel(plHit(ev)), stAuto); }
  if (PL.tool === 'slice') { plTap(h); stAuto(); return stPlaylist(); }
  if (PL.tool === 'paint' && !h.a) { if (!h.k) plNew(h); plDraw(); return plTrack(c, e, ev => { const q = plHit(ev); if (q.zone === 'grid' && !q.k && !q.a && q.tr < NTRK) { plNew(q); plDraw(); } }, () => { stAuto(); stPlaylist(); }); }
  let k = h.k || h.a, fresh = false; if (!k) { k = plNew(h); fresh = true; plDraw(); if (!k) return; } const au = k === h.a, sK = au ? 'start' : 's', s0 = k[sK], l0 = k.len, t0 = k.tr, g0 = h.g; let moved = false;
  plTrack(c, e, ev => { const q = plHit(ev), d = q.g - g0; if (!moved && Math.abs(d) * PL.z < 4 && q.tr === t0) return; moved = true; if (h.edge) { k.len = Math.max(PL.snap, snapR(k.s + l0 + d) - k.s); PL.len = k.len; } else { k[sK] = ev.altKey ? Math.max(0, Math.round(s0 + d)) : snapR(s0 + d); k.tr = clamp(q.tr, 0, NTRK - 1); } plDraw(); },
    () => { if (!moved && !fresh && !au) { PL.len = k.len; if (k.ch) STU.sel = Math.max(0, P.channels.findIndex(x => x.id === k.ch)); stSetPat(k.pat); } else stAuto(); stPlaylist(); });
}
function plTap(h) { const P = STU.proj; if (PL.tool === 'erase') return plDel(h); if (PL.tool === 'slice') { if (!h.k) return h.a && toast('Cắt file âm thanh ở tab Audio'); const k = h.k, at = snapR(h.g); if (at <= k.s || at >= k.s + k.len) return; P.arr.push({ ...k, s: at, len: k.s + k.len - at, off: ((k.off || 0) + at - k.s) % STEPS }); k.len = at - k.s; return; } if (h.k) { if (h.k.ch) STU.sel = Math.max(0, P.channels.findIndex(x => x.id === h.k.ch)); stSetPat(h.k.pat); } else if (!h.a) plNew(h); }
function plTrack(c, e, mv, done) { if (e.pointerType !== 'touch') { e.preventDefault(); c.setPointerCapture(e.pointerId); } const up = ev => { c.removeEventListener('pointermove', mv); c.removeEventListener('pointerup', up); c.removeEventListener('pointercancel', cn); done(ev); }, cn = () => { c.removeEventListener('pointermove', mv); c.removeEventListener('pointerup', up); c.removeEventListener('pointercancel', cn); }; c.addEventListener('pointermove', mv); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', cn); }
function plDbl(e) { const h = plHit(e), P = STU.proj; if (h.zone === 'head' && h.px < PL.HW - 30 && h.tr < NTRK) { const v = prompt('Tên track', trkName(P, h.tr)); if (v != null) { for (let i = 0; i <= h.tr; i++) P.trk[i] = P.trk[i] || {}; P.trk[h.tr].name = v.trim().slice(0, 18); stAuto(); plDraw(); } } else if (h.a) { AED.sel = h.a.file; STU.low = 'audio'; flShow('lo'); } else if (h.k && PL.tool === 'draw') { STU.low = 'roll'; flShow('lo'); } }
function flShow(k) { if (!FLW[k]) { FLW[k] = true; flSave(); stView(true); } else stLow(); }

/* ---- cua so duoi: piano roll / mixer / audio ---- */
function stLow() {
  const low = $('#low'); if (!low) return; $$('#st-low button').forEach(b => b.classList.toggle('on', b.dataset.w === STU.low)); const tools = $('#st-lowtools');
  if (STU.low === 'audio') { aedMount(); return; }
  if (STU.low === 'mixer') { tools.innerHTML = ''; const x = $('.mixer') ? $('.mixer').scrollLeft : 0; low.innerHTML = stMixerHTML(); $('.mixer').scrollLeft = x; return; }
  const ch = stCh();
  if (ch.kind === 'drum') { tools.innerHTML = ''; low.innerHTML = `<div class="notice" style="background:transparent;margin:12px">Kênh <b>${esc(ch.name)}</b> là kênh trống, đặt nhịp bằng các ô trong Channel Rack. Chọn một kênh nhạc cụ (Bass, Lead, Chords…) để vẽ nốt ở đây.</div>`; return; }
  tools.innerHTML = `<span class="sm"><b style="color:${ch.color}">${esc(ch.name)}</b> · Pattern ${STU.proj.curPat + 1}</span><label class="sm">Độ dài<select id="rl-len">${[1, 2, 4, 8, 16].map(n => `<option value="${n}" ${n === STU.rollLen ? 'selected' : ''}>${n}/16</option>`).join('')}</select></label><label class="sm">Đặt<select id="rl-ch">${Object.entries(CHORDS).map(([k, v]) => `<option value="${k}" ${k === RL.chord ? 'selected' : ''}>${v[0]}</option>`).join('')}</select></label><label class="sm"><input type="checkbox" id="rl-gh" ${RL.ghost ? 'checked' : ''}> Hiện nốt kênh khác</label>
   <button class="btn sm" data-rl="rand">🎲 Ngẫu nhiên</button><button class="btn sm" data-rl="hum" title="Làm lực đánh tự nhiên hơn">Humanize</button><button class="btn sm" data-rl="up">8↑</button><button class="btn sm" data-rl="down">8↓</button><button class="btn sm" data-rl="clear">Xoá</button><button class="btn sm" data-rl="z-" aria-label="Thu nhỏ">−</button><button class="btn sm" data-rl="z+" aria-label="Phóng to">＋</button>`;
  low.innerHTML = `<div class="rl-wrap" id="rl-wrap"><canvas id="rl-k" class="rl-k"></canvas><div class="rl-gw"><canvas id="rl-g" class="rl-g"></canvas><div class="rl-ph" id="rl-ph"></div></div><div class="rl-vk">Lực</div><canvas id="rl-v" class="rl-v" title="Kéo để chỉnh lực đánh"></canvas></div>`; stRoll(true);
}
function stRollGeom() { const [lo, hi] = RANGE[stCh().inst], w = $('#rl-wrap'), avail = (w ? w.clientWidth : 700) - KEYS_W; return { lo, hi, rows: hi - lo + 1, cw: Math.max(14, Math.floor(avail / STEPS)) * RL.z }; }
function stRoll(first) {
  const k = $('#rl-k'), g = $('#rl-g'), vv = $('#rl-v'); if (!k || !g) return; const ch = stCh(), p = STU.proj, { lo, hi, rows, cw } = stRollGeom(), dpr = Math.min(devicePixelRatio || 1, 2), W = cw * STEPS, H = rows * CH_H, sc = SCALES[p.scale], ns = ch.pats[p.curPat];
  for (const [cv, w, h] of [[k, KEYS_W, H], [g, W, H], [vv, W, RL.VH]]) { cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px'; cv.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0); }
  const x = g.getContext('2d'), kx = k.getContext('2d'), v = vv.getContext('2d');
  for (let r = 0; r < rows; r++) { const pitch = hi - r, pc = ((pitch - p.key) % 12 + 12) % 12, black = [1, 3, 6, 8, 10].includes(pitch % 12), ins = sc.includes(pc), y = r * CH_H;
    x.fillStyle = pc === 0 && ins ? '#3b4d57' : ins ? '#2f3d46' : '#253138'; x.fillRect(0, y, W, CH_H); x.fillStyle = '#1b252b'; x.fillRect(0, y + CH_H - 1, W, 1);
    kx.fillStyle = black ? '#1a2227' : '#dfe6ea'; kx.fillRect(0, y, KEYS_W, CH_H); kx.fillStyle = black ? '#0008' : '#0003'; kx.fillRect(0, y + CH_H - 1, KEYS_W, 1); if (pitch % 12 === 0) { kx.fillStyle = '#222'; kx.font = '10px system-ui'; kx.fillText(stNote(pitch), 6, y + 11); } }
  for (let s = 0; s <= STEPS; s++) { x.fillStyle = s % 16 === 0 ? '#0c1215' : s % 4 === 0 ? '#151e23' : '#202b31'; x.fillRect(s * cw, 0, 1, H); }
  const rr = (n, col, al, name) => { if (n.p < lo || n.p > hi) return; const a = n.s * cw + 1, y = (hi - n.p) * CH_H + 1, w = n.l * cw - 2; x.globalAlpha = al; x.fillStyle = col; x.beginPath(); x.roundRect ? x.roundRect(a, y, w, CH_H - 2, 2) : x.rect(a, y, w, CH_H - 2); x.fill(); if (name) { x.globalAlpha = .9; x.fillStyle = '#0008'; x.fillRect(a + w - 3, y, 2, CH_H - 2); if (w > 24) { x.fillStyle = '#0b1013'; x.font = '600 9px system-ui'; x.fillText(stNote(n.p), a + 4, y + 9); } } };
  if (RL.ghost) for (const o of p.channels) if (o !== ch && o.kind === 'synth') o.pats[p.curPat].forEach(n => rr(n, '#9fb4bf', .16));
  ns.forEach(n => rr(n, ch.color, .5 + .5 * (n.v || .8), true)); x.globalAlpha = 1;
  v.fillStyle = '#1e282e'; v.fillRect(0, 0, W, RL.VH); for (const n of ns) { const h = (RL.VH - 6) * n.v, a = n.s * cw + 2; v.fillStyle = ch.color; v.fillRect(a, RL.VH - h, 3, h); v.beginPath(); v.arc(a + 1.5, RL.VH - h, 3.5, 0, 7); v.fill(); }
  if (first) { const w = $('#rl-wrap'), avg = ns.length ? ns.reduce((a, n) => a + n.p, 0) / ns.length : (lo + hi) / 2; w.scrollTop = Math.max(0, (hi - avg) * CH_H - w.clientHeight / 2); }
}
function stCell(e) { const r = $('#rl-g').getBoundingClientRect(), { hi, cw, rows } = stRollGeom(), fx = (e.clientX - r.left) / cw; return { fx, s: clamp(Math.floor(fx), 0, STEPS - 1), p: hi - clamp(Math.floor((e.clientY - r.top) / CH_H), 0, rows - 1) }; }
function chordAt(p) { const P = STU.proj, c = CHORDS[RL.chord], [lo, hi] = RANGE[stCh().inst]; let off = c.slice(1); if (RL.chord === 'one') off = [0]; if (RL.chord === 'tri') { const pool = []; for (let m = p; m < p + 24; m++) if (SCALES[P.scale].includes(((m - P.key) % 12 + 12) % 12) || m === p) pool.push(m - p); off = [pool[0], pool[2], pool[4]]; } return off.map(o => p + o).filter(m => m >= lo && m <= hi); }
const stNotes = () => stCh().pats[STU.proj.curPat], rlHit = c => { const a = stNotes(); for (let i = a.length - 1; i >= 0; i--) if (a[i].p === c.p && c.fx >= a[i].s && c.fx < a[i].s + a[i].l) return a[i]; };
const rlDel = n => { const a = stNotes(); a.splice(a.indexOf(n), 1); stRoll(); };
function stRollDown(e) {
  if (e.target.id === 'rl-k') { const k = e.target.getBoundingClientRect(), { hi, rows } = stRollGeom(); return stPreview(stCh(), hi - clamp(Math.floor((e.clientY - k.top) / CH_H), 0, rows - 1)); }
  if (e.target.id === 'rl-v') { e.preventDefault(); e.target.setPointerCapture(e.pointerId); RL.drag = { m: 'vel' }; return stRollMove(e); }
  if (e.target.id !== 'rl-g') return; e.preventDefault(); e.target.setPointerCapture(e.pointerId); const c = stCell(e), n = rlHit(c), ch = stCh();
  if (e.button === 2) { if (n) rlDel(n); RL.drag = { m: 'del' }; return; }
  if (n) { const { cw } = stRollGeom(); RL.drag = { m: (n.s + n.l - c.fx) * cw < Math.min(8, n.l * cw / 3) ? 'len' : 'mv', ns: [n], c0: c, o: [{ ...n }], touch: e.pointerType === 'touch', old: n }; if (RL.drag.m === 'mv') stPreview(ch, n.p); return; }
  const add = chordAt(c.p).map(p => ({ s: c.s, l: Math.min(STU.rollLen, STEPS - c.s), p, v: .8 })); stNotes().push(...add); add.forEach(a => stPreview(ch, a.p)); RL.drag = { m: 'len', ns: add, c0: { ...c, fx: c.s + add[0].l - .01 }, o: add.map(a => ({ ...a })), fresh: true }; stRoll();
}
function stRollMove(e) {
  const d = RL.drag; if (!d) return; if (d.m === 'vel') { const r = $('#rl-v').getBoundingClientRect(), { cw } = stRollGeom(), s = Math.floor((e.clientX - r.left) / cw), v = clamp(1 - (e.clientY - r.top - 3) / (RL.VH - 6), .05, 1); stNotes().forEach(n => { if (n.s === s) n.v = Math.round(v * 100) / 100; }); return stRoll(); }
  const c = stCell(e); if (d.m === 'del') { const n = rlHit(c); if (n) rlDel(n); return; } const [lo, hi] = RANGE[stCh().inst]; let ch = false;
  d.ns.forEach((n, i) => { const o = d.o[i]; if (d.m === 'len') { const l = clamp(o.l + Math.round(c.fx - d.c0.fx), 1, STEPS - o.s); if (l !== n.l) { n.l = l; ch = true; } } else { const s = clamp(o.s + Math.round(c.fx - d.c0.fx), 0, STEPS - n.l), p = clamp(o.p + c.p - d.c0.p, lo, hi); if (p !== n.p) stPreview(stCh(), p); if (s !== n.s || p !== n.p) { n.s = s; n.p = p; ch = true; } } }); if (ch) { d.moved = true; stRoll(); }
}
function stRollUp(e) { const d = RL.drag; if (!d) return; RL.drag = null; if (d.old && !d.moved) { if (d.touch) rlDel(d.old); else { STU.rollLen = d.old.l; const s = $('#rl-len'); if (s) s.value = d.old.l; } } stRack(); plDraw(); stAuto(); }

function stMixerHTML() {
  const p = STU.proj, strip = (ch, i, nm, col) => `<div class="mx ${i === STU.sel ? 'sel' : ''}" data-i="${i}" style="--c:${col}"><div class="mx-n" title="${nm}">${nm}</div>
   <div class="mx-eq">${[['eqH', 'Cao'], ['eqM', 'Trung'], ['eqL', 'Trầm']].map(([a, t]) => `<div>${knob(a, Math.round(ch[a] || 0), -18, 18, 'EQ ' + t + ' (dB)', 0)}<small>${t}</small></div>`).join('')}</div>
   <div class="mx-eq">${[['drv', 'Drive', 'Méo tiếng', 0], ['sc', 'Duck', 'Sidechain theo Kick', 0], ['pan', 'Pan', 'Pan', -100]].map(([a, t, h, lo]) => `<div>${knob(a, Math.round((ch[a] || 0) * 100), lo, 100, h, 0)}<small>${t}</small></div>`).join('')}</div>
   <div class="mx-eq two">${[['rev', 'Reverb'], ['dly', 'Delay']].map(([a, t]) => `<div>${knob(a, Math.round((ch[a] || 0) * 100), 0, 100, t, 0)}<small>${t}</small></div>`).join('')}</div>
   <div class="mx-f"><input class="vfader" type="range" min="0" max="100" value="${Math.round(ch.vol * 100)}" data-act="vol" orient="vertical" aria-label="Âm lượng ${nm}"><div class="mx-m"><i data-mt="${i === 'a' ? 'audio' : ch.id}"></i></div></div>
   <div class="mx-b"><button class="${ch.mute ? 'on' : ''}" data-act="mute">M</button><button class="${ch.solo ? 'on' : ''}" data-act="solo">S</button>${i === 'a' ? '' : '<button data-act="del" title="Xoá kênh">🗑</button>'}</div>
   ${ch.inst === 'sample' ? `<select data-act="file" aria-label="File mẫu">${Object.values(AUD).map(f => `<option value="${f.id}" ${ch.file === f.id ? 'selected' : ''}>${esc(f.name.slice(0, 16))}</option>`).join('') || '<option>(chưa có file)</option>'}</select><label>Cao độ<input type="number" data-act="semi" min="-24" max="24" value="${Math.round(12 * Math.log2((ch.preset && ch.preset.rate) || 1))}"></label>` : ''}
   ${['bass', 'lead', 'pad', 'supersaw'].includes(ch.inst) ? `<select data-act="wave" aria-label="Dạng sóng">${['sine', 'triangle', 'square', 'sawtooth'].map(w => `<option ${ch.preset.wave === w ? 'selected' : ''}>${w}</option>`).join('')}</select>` : ''}${['bass', 'lead', 'pad', 'supersaw', 'strings', 'brass'].includes(ch.inst) ? `<label>Filter<input type="range" min="200" max="8000" value="${ch.preset.cut || 1600}" data-act="cut"></label>` : ''}</div>`;
  return `<div class="mixer">${p.channels.map((c, i) => strip(c, i, esc(c.name), c.color)).join('')}${strip(audioCh(p), 'a', 'Audio (clip)', '#4dd0e1')}</div>`;
}

/* ---- su kien ---- */
function stBind() {
  const P = STU.proj, on = (id, ev, fn) => { const e = $(id); if (e) e[ev] = fn; };
  on('#st-play', 'onclick', () => STU.playing ? stPause() : stPlay()); on('#st-stop', 'onclick', stStop);
  const setMode = m => { STU.mode = m; $$('#st-mode button').forEach(x => x.classList.toggle('on', x.dataset.m === m)); if (STU.playing) { stStop(); stPlay(); } else { STU.start = 0; stHead(0); } };
  on('#st-mode', 'onclick', e => { const b = e.target.closest('[data-m]'); if (b) setMode(b.dataset.m); });
  on('#st-rec', 'onclick', e => { STU.rec = !STU.rec; e.currentTarget.classList.toggle('on', STU.rec); if (STU.rec) { STU.keys = true; $('#st-keys').classList.add('on'); STU.metro = true; $('#st-metro').classList.add('on'); if (STU.mode !== 'pattern') setMode('pattern'); if (!STU.playing) stPlay(); toast('Đang ghi vào Pattern ' + (P.curPat + 1) + ' — đánh bằng hàng phím Z và Q, hoặc đàn MIDI'); } });
  on('#st-metro', 'onclick', e => { STU.metro = !STU.metro; e.currentTarget.classList.toggle('on', STU.metro); });
  on('#st-keys', 'onclick', e => { STU.keys = !STU.keys; e.currentTarget.classList.toggle('on', STU.keys); toast(STU.keys ? 'Bàn phím đàn: Z S X D C… là quãng thấp, Q 2 W 3 E… là quãng cao' : 'Đã tắt bàn phím đàn'); }); on('#st-midi', 'onclick', stMidi);
  on('#st-name', 'oninput', e => { P.name = e.target.value; stAuto(); });
  on('#st-bpm', 'onchange', e => { P.bpm = clamp(+e.target.value || 120, 40, 220); e.target.value = P.bpm; stMix(); stPlaylist(); stAuto(); });
  on('#st-key', 'onchange', e => { P.key = +e.target.value; stRoll(); stAuto(); }); on('#st-scale', 'onchange', e => { P.scale = e.target.value; stRoll(); stAuto(); });
  $('.fl-top').oninput = e => { const a = e.target.dataset.act; if (a === 'swing') P.swing = e.target.value / 100; else if (a === 'master') P.master = e.target.value / 100; else return; stMix(); stAuto(); };
  on('#st-pats', 'onchange', e => stSetPat(+e.target.value)); $$('[data-pp]').forEach(b => b.onclick = () => stSetPat(P.curPat + +b.dataset.pp));
  on('#st-dup', 'onclick', () => { const t = Array.from({ length: NPAT }, (_, i) => i).find(i => !P.channels.some(c => patUsed(c, i))); if (t == null) return toast('Không còn pattern trống'); P.channels.forEach(c => { c.pats[t] = JSON.parse(JSON.stringify(c.pats[P.curPat])); }); P.curPat = t; stAuto(); stView(true); toast('Đã chép sang Pattern ' + (t + 1)); });
  on('#st-new', 'onclick', () => { if (!confirm('Tạo dự án trống mới? Dự án hiện tại sẽ được thay thế (hãy bấm Lưu nếu muốn giữ).')) return; stStop(); STU.proj = blankProject(); STU.sel = 4; stAuto(); stView(true); });
  on('#st-save', 'onclick', () => stDownload(new Blob([JSON.stringify(P)], { type: 'application/json' }), stSafe(P.name) + '.swproj.json')); on('#st-open', 'onclick', () => $('#st-file').click());
  on('#st-file', 'onchange', async e => { const f = e.target.files[0]; if (!f) return; try { const j = stFix(JSON.parse(await f.text())); if (!j) throw 0; stStop(); STU.proj = j; STU.sel = 0; stAuto(); stView(true); toast('Đã mở dự án'); } catch { toast('File dự án không hợp lệ'); } e.target.value = ''; });
  on('#st-imp', 'onclick', () => $('#st-impf').click()); on('#st-impf', 'onchange', async e => { const fs = [...e.target.files]; e.target.value = ''; await stImportFiles(fs); stBrowser(); });
  on('#st-mv', 'onclick', () => { stStop(); MV.want = 'studio'; location.hash = '#/mv'; }); on('#st-export', 'onclick', stExportDialog); on('#st-addch', 'onclick', stAddDialog); on('#st-undo', 'onclick', () => stUndo(-1)); on('#st-redo', 'onclick', () => stUndo(1)); stBindBanner();
  $('.st-theme').ontoggle = e => { STU.themeOpen = e.target.open; };
  const stu = $('.stu'); stu.addEventListener('dragover', e => { if ([...(e.dataTransfer.types || [])].includes('Files')) { e.preventDefault(); stu.classList.add('dropping'); } }); stu.addEventListener('dragleave', e => { if (e.target === stu) stu.classList.remove('dropping'); }); stu.addEventListener('drop', async e => { if (!(e.dataTransfer.files || []).length) return; e.preventDefault(); stu.classList.remove('dropping'); await stImportFiles([...e.dataTransfer.files]); stBrowser(); });
  stu.addEventListener('click', e => { const t = e.target.closest('[data-tg],[data-hide]'); if (!t) return; const k = t.dataset.tg || t.dataset.hide; flTog(k); });
  on('#st-low', 'onclick', e => { const b = e.target.closest('[data-w]'); if (b) { STU.low = b.dataset.w; stLow(); } });
  /* channel rack */
  const rack = $('#rack'); if (rack) {
    const put = (el, v) => { const i = +el.closest('.cr').dataset.i, s = +el.dataset.s, a = P.channels[i].pats[P.curPat]; if (a[s] === v) return; a[s] = v; el.classList.toggle('on', !!v); el.style.opacity = v ? .45 + .55 * v : ''; if (v && !STU.playing) stPreview(P.channels[i]); stAuto(); }; let paint = null;
    rack.onpointerdown = e => { const st = e.target.closest('[data-s]'); if (!st || e.pointerType === 'touch') return; e.preventDefault(); const v = e.button === 2 ? 0 : st.classList.contains('on') && !e.shiftKey ? 0 : e.shiftKey ? .55 : 1; paint = { v, i: st.closest('.cr') }; put(st, v); const up = () => { paint = null; removeEventListener('pointerup', up); plDraw(); }; addEventListener('pointerup', up); };
    rack.onpointerover = e => { const st = paint && e.target.closest('[data-s]'); if (st && st.closest('.cr') === paint.i) put(st, paint.v); }; rack.oncontextmenu = e => { if (e.target.closest('[data-s]')) e.preventDefault(); };
    rack.onclick = e => { const row = e.target.closest('.cr'); if (!row) return; const i = +row.dataset.i, ch = P.channels[i], st = e.target.closest('[data-s]'), a = (e.target.closest('[data-act]') || { dataset: {} }).dataset.act;
      if (st) { if (e.pointerType === 'touch') { put(st, st.classList.contains('on') ? 0 : 1); plDraw(); } return; }
      if (a === 'mute') { ch.mute = !ch.mute; e.target.classList.toggle('on', !ch.mute); stMix(); stAuto(); } else if (a === 'solo') { ch.solo = !ch.solo; e.target.classList.toggle('on', ch.solo); stMix(); stAuto(); }
      else if (a === 'roll') { STU.sel = i; STU.low = 'roll'; stRack(); flShow('lo'); } else if (a === 'sel') { STU.sel = i; $$('#rack .cr').forEach(r => r.classList.toggle('sel', +r.dataset.i === i)); if (STU.low === 'roll') stLow(); if (ch.kind === 'drum') stPreview(ch); else stPreview(ch, inRange(60 + P.key, ch.inst)); } };
    rack.oninput = e => { const row = e.target.closest('.cr'), a = e.target.dataset.act; if (!row) return; const ch = P.channels[+row.dataset.i]; if (a === 'vol') ch.vol = e.target.value / 100; else if (a === 'pan') ch.pan = e.target.value / 100; stMix(); stAuto(); };
    rack.ondblclick = e => { const n = e.target.closest('.cr-name'); if (!n) return; const ch = P.channels[+n.closest('.cr').dataset.i], v = prompt('Đổi tên kênh', ch.name); if (v && v.trim()) { ch.name = v.trim().slice(0, 20); stRack(); plDraw(); stAuto(); } };
  }
  /* playlist */
  on('#pl-tools', 'onclick', e => { const b = e.target.closest('[data-tool]'); if (!b) return; PL.tool = b.dataset.tool; $$('#pl-tools button').forEach(x => x.classList.toggle('on', x === b)); stHint(b.title); }); on('#pl-snap', 'onchange', e => { PL.snap = +e.target.value; }); on('#pl-only', 'onchange', e => { PL.only = e.target.checked; });
  $$('[data-pl]').forEach(b => b.onclick = () => { const a = b.dataset.pl; if (a === '+' || a === '-') return plZoom(a === '+' ? 1.4 : 1 / 1.4); if (a === 'x') { if (!confirm('Xoá hết clip trong Playlist? Bạn có thể bấm ↶ để hoàn tác.')) return; P.arr = []; P.clips = []; } else { const keep = P.arr.filter(k => k.ch), old = P.arr.filter(k => !k.ch); if (!old.length) return toast('Không có clip pattern nào cần tách'); const used = new Set([...keep, ...P.clips].map(k => k.tr)), row = {}; let t = 0; P.channels.forEach(c => { while (used.has(t) && t < NTRK - 1) t++; row[c.id] = Math.min(t, NTRK - 1); t++; }); P.arr = keep.concat(old.flatMap(k => P.channels.filter(c => patUsed(c, k.pat)).map(c => ({ ...k, tr: row[c.id], ch: c.id })))); } stAuto(); stPlaylist(); });
  /* cua so duoi */
  const low = $('#low'); if (!low) return;
  low.oninput = e => { const mx = e.target.closest('.mx'); if (!mx) return; const ch = mx.dataset.i === 'a' ? audioCh(P) : P.channels[+mx.dataset.i], a = e.target.dataset.act, v = e.target.value;
    if (['vol', 'pan', 'rev', 'dly', 'drv', 'sc'].includes(a)) ch[a] = v / 100; else if (['eqL', 'eqM', 'eqH'].includes(a)) ch[a] = +v; else if (a === 'cut') ch.preset.cut = +v; else if (a === 'wave') ch.preset.wave = v; else if (a === 'file') ch.file = v; else if (a === 'semi') ch.preset.rate = Math.pow(2, (+v || 0) / 12); stMix(); stAuto(); };
  low.onclick = e => { const b = e.target.closest('button[data-act]'), mx = e.target.closest('.mx'); if (!b || !mx) return; const isA = mx.dataset.i === 'a', i = +mx.dataset.i, ch = isA ? audioCh(P) : P.channels[i];
    if (b.dataset.act === 'mute') ch.mute = !ch.mute; else if (b.dataset.act === 'solo') ch.solo = !ch.solo; else if (b.dataset.act === 'del' && !isA) { if (P.channels.length <= 1) return toast('Cần giữ ít nhất 1 kênh'); if (!confirm(`Xoá kênh “${ch.name}”?`)) return; P.channels.splice(i, 1); P.arr = P.arr.filter(k => k.ch !== ch.id); STU.sel = Math.min(STU.sel, P.channels.length - 1); stPlaylist(); } else return; stLow(); stMix(); stRack(); stAuto(); };
  $('#st-lowtools').onclick = e => { const b = e.target.closest('[data-rl]'); if (!b) return; const ch = stCh(), arr = ch.pats[P.curPat], [lo, hi] = RANGE[ch.inst], a = b.dataset.rl;
    if (a[0] === 'z') { RL.z = clamp(RL.z * (a === 'z+' ? 1.5 : 1 / 1.5), 1, 5); return stRoll(); } if (a === 'clear') ch.pats[P.curPat] = []; else if (a === 'rand') ch.pats[P.curPat] = randomMelody(P, ch, Math.random()); else if (a === 'hum') arr.forEach(n => { n.v = clamp(Math.round((n.v + (Math.random() - .5) * .3) * 100) / 100, .3, 1); }); else { const d = a === 'up' ? 12 : -12; arr.forEach(n => { if (n.p + d >= lo && n.p + d <= hi) n.p += d; }); } stRoll(); stRack(); plDraw(); stAuto(); };
  $('#st-lowtools').onchange = e => { if (e.target.id === 'rl-len') STU.rollLen = +e.target.value; else if (e.target.id === 'rl-ch') RL.chord = e.target.value; else if (e.target.id === 'rl-gh') { RL.ghost = e.target.checked; stRoll(); } };
  low.addEventListener('pointerdown', stRollDown); low.addEventListener('pointermove', stRollMove); low.addEventListener('pointerup', stRollUp); low.addEventListener('pointercancel', stRollUp); low.addEventListener('contextmenu', e => { if (/^rl-/.test(e.target.id)) e.preventDefault(); });
  low.addEventListener('dblclick', e => { if (e.target.id !== 'rl-g') return; const n = rlHit(stCell(e)); if (n) { rlDel(n); stRack(); plDraw(); stAuto(); } });
}
function flTog(k) { FLW[k] = !FLW[k]; flSave(); if (k === 'full') { if (FLW.full && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => { }); else if (document.fullscreenElement) document.exitFullscreen().catch(() => { }); } stView(true); }
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && FLW.full) { FLW.full = false; flSave(); if ($('.stu')) stView(true); else document.body.classList.remove('stu-full'); } });
window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#/studio')) document.body.classList.remove('stu-full'); });

/* ---- danh bang ban phim / dan MIDI ---- */
const KEYN = {}; 'KeyZ KeyS KeyX KeyD KeyC KeyV KeyG KeyB KeyH KeyN KeyJ KeyM Comma'.split(' ').forEach((k, i) => KEYN[k] = i); 'KeyQ Digit2 KeyW Digit3 KeyE KeyR Digit5 KeyT Digit6 KeyY Digit7 KeyU KeyI Digit9 KeyO Digit0 KeyP'.split(' ').forEach((k, i) => KEYN[k] = 12 + i);
const HELD = new Map();
const stPos = () => STU.cur ? STU.cur.gs + (STU.ctx.currentTime - STU.cur.t) / stMs() : 0;
function noteOn(p, v) { const ch = stCh(); if (ch.kind === 'synth') p = inRange(p, ch.inst); stPreview(ch, p); HELD.set(p, { ch, v: v || .85, at: STU.rec && STU.playing && STU.mode === 'pattern' ? stPos() : null, t: performance.now() }); return p; }
function noteOff(p) { const h = HELD.get(p); HELD.delete(p); if (!h || h.at == null) return; const a = h.ch.pats[STU.proj.curPat], s = Math.round(h.at) % STEPS; if (h.ch.kind === 'drum') a[s] = h.v; else { const l = clamp(Math.round((performance.now() - h.t) / 1000 / stMs()), 1, STEPS - s), i = a.findIndex(n => n.s === s && n.p === p); if (i >= 0) a.splice(i, 1); a.push({ s, l, p, v: h.v }); } stRack(); if (STU.low === 'roll') stRoll(); plDraw(); stAuto(); }
async function stMidi() { if (!navigator.requestMIDIAccess) return toast('Trình duyệt này chưa hỗ trợ đàn MIDI (hãy dùng Chrome hoặc Edge)'); try { const m = await navigator.requestMIDIAccess(), hook = () => { const l = [...m.inputs.values()]; l.forEach(i => { i.onmidimessage = e => { if (!$('.stu')) return; const [s, n, v] = e.data, c = s & 0xf0; if (c === 0x90 && v) noteOn(n, v / 127); else if (c === 0x80 || c === 0x90) { const ch = stCh(); noteOff(ch.kind === 'synth' ? inRange(n, ch.inst) : n); } }; }); return l.length; }; m.onstatechange = hook; const n = hook(); $('#st-midi').classList.toggle('on', n > 0); toast(n ? `Đã kết nối ${n} thiết bị MIDI` : 'Chưa thấy đàn MIDI nào, hãy cắm vào rồi thử lại'); } catch { toast('Trình duyệt chưa cho phép dùng thiết bị MIDI'); } }
const _kd = {};
addEventListener('keydown', e => {
  if (!$('.stu') || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; const eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
  if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { eat(); return stUndo(e.shiftKey ? 1 : -1); } if ((e.ctrlKey || e.metaKey) && e.code === 'KeyY') { eat(); return stUndo(1); } if (e.ctrlKey || e.metaKey || e.altKey) return;
  const w = { F6: 'rk', F8: 'pl' }[e.key]; if (w) { eat(); return flTog(w); } if (e.key === 'F7' || e.key === 'F9') { eat(); STU.low = e.key === 'F7' ? 'roll' : 'mixer'; return flShow('lo'); }
  if (STU.keys && e.code in KEYN) { eat(); if (!_kd[e.code]) _kd[e.code] = noteOn((stCh().inst === 'bass' || stCh().inst === 'sub808' ? 36 : 60) + KEYN[e.code]) + 1; }
}, true);
addEventListener('keyup', e => { if (_kd[e.code]) { noteOff(_kd[e.code] - 1); delete _kd[e.code]; } }, true);

/* ---- vong lap hinh anh ---- */
function stHead(gs, frac) {
  const P = STU.proj; if (gs == null || !P || !$('.stu')) return; const t = $('#st-time'), pos = gs + (frac || 0); if (t) t.textContent = `${String((gs >> 4) + 1).padStart(3, '0')}:${((gs >> 2) & 3) + 1}:${(gs & 3) + 1}`;
  const pp = $('#pl-ph'), sc = $('#pl-sc'); if (pp) { const x = PL.HW + pos * PL.z, show = STU.mode === 'song' && x - sc.scrollLeft >= PL.HW; pp.style.display = show ? 'block' : 'none'; pp.style.transform = `translateX(${x}px)`; if (STU.playing && STU.mode === 'song' && !PL.drag && (x - sc.scrollLeft > sc.clientWidth - 30 || x - sc.scrollLeft < PL.HW)) sc.scrollLeft = Math.max(0, x - PL.HW - 40); }
  let loc = -1; if (STU.mode === 'pattern') loc = gs; else { const k = P.arr.find(k => k.pat === P.curPat && gs >= k.s && gs < k.s + k.len); if (k) loc = (gs - k.s + (k.off || 0)) % STEPS; } if (!STU.playing) loc = -1;
  if (loc !== STU.loc) { STU.loc = loc; $$('#rack .st.now').forEach(e => e.classList.remove('now')); if (loc >= 0) $$(`#rack .st[data-s="${loc}"]`).forEach(e => e.classList.add('now')); }
  const ph = $('#rl-ph'); if (ph) { ph.style.display = loc >= 0 ? 'block' : 'none'; if (loc >= 0) ph.style.transform = `translateX(${(loc + (frac || 0)) * stRollGeom().cw}px)`; }
}
const _buf = new Uint8Array(512);
function stLoop() {
  if (!$('#st-name')) return; const c = STU.ctx;
  if (STU.playing && c) { while (STU.q.length && STU.q[0].t <= c.currentTime) STU.cur = STU.q.shift(); if (STU.cur) stHead(STU.cur.gs, clamp((c.currentTime - STU.cur.t) / stMs(), 0, 1)); }
  const sc = $('#st-scope'); if (sc) { const x = sc.getContext('2d'); x.fillStyle = '#12191d'; x.fillRect(0, 0, 130, 34); x.strokeStyle = '#8fe36b'; x.beginPath(); if (STU.g && STU.g.an) { STU.g.an.getByteTimeDomainData(_buf); for (let i = 0; i < 130; i++) x.lineTo(i, _buf[i * 3] / 255 * 34); } else { x.moveTo(0, 17); x.lineTo(130, 17); } x.stroke(); }
  if (STU.low === 'mixer' && STU.g) $$('[data-mt]').forEach(m => { const n = STU.g.chans[m.dataset.mt]; if (!n || !n.an) return; n.an.getByteTimeDomainData(_buf); let k = 0; for (let i = 0; i < 256; i++) k = Math.max(k, Math.abs(_buf[i] - 128)); m.v = Math.max(k / 128, (m.v || 0) * .9); m.style.transform = `scaleY(${Math.min(1, m.v * 1.2)})`; });
  STU.raf = requestAnimationFrame(stLoop);
}
window.addEventListener('resize', () => { if ($('#rl-g')) stRoll(); if ($('#pl-cv')) plDraw(); });

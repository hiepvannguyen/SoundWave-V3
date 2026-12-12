/* SoundWave Cover Studio - ve bia single / EP / album, visual art, xuat PNG / JPG */
const FORMATS = { sq: { n: 'Bìa vuông 1:1 — Single / EP / Album', w: 1200, h: 1200 }, wide: { n: 'Ngang 16:9 — Canvas, thumbnail MV', w: 1280, h: 720 }, story: { n: 'Dọc 9:16 — Story, Reel', w: 720, h: 1280 }, poster: { n: 'Poster 3:4', w: 960, h: 1280 } };
const KINDS = { single: 'SINGLE', ep: 'EP', album: 'ALBUM', art: '' };
const FONTS = [['Anton', 1], ['Playfair Display', 1], ['Be Vietnam Pro', 1], ['Oswald', 1], ['Pacifico', 1], ['Lobster', 1], ['Dancing Script', 1], ['Bebas Neue', 0], ['Monoton', 0], ['Orbitron', 0], ['Permanent Marker', 0], ['Impact', 1], ['Georgia', 1], ['Arial Black', 1]];
const BRUSHES = [['soft', 'Cọ mềm'], ['pen', 'Bút cứng'], ['ink', 'Bút mực'], ['neon', 'Neon'], ['pencil', 'Chì / phấn'], ['spray', 'Phun sơn']];
const ART_PAL = { pop: ['#ff7ab8', '#ffd1e8', '#9d7bff', '#5ee7ff', '#fff3b0'], hiphop: ['#111111', '#ffb300', '#ff5a1f', '#f5f5f5', '#2b2b2b'], rock: ['#120a0a', '#e11d48', '#ff6a00', '#f5e6d3', '#3a1d1d'], edm: ['#07010f', '#00e5ff', '#d946ef', '#7a5cff', '#ffffff'], rnb: ['#1a0b2e', '#a855f7', '#ec4899', '#f59e0b', '#fde7f3'], jazz: ['#1c1008', '#f59e0b', '#b45309', '#7c2d12', '#fde68a'], classical: ['#0d0b14', '#e8c76a', '#a78bfa', '#f5efe0', '#3b2f5c'], latin: ['#ff6a3d', '#ffb21e', '#ff2d75', '#12b5a6', '#fff1d6'], reggae: ['#0b3d1e', '#22c55e', '#eab308', '#ef4444', '#1a1a1a'], metal: ['#050505', '#7f1d1d', '#ef4444', '#d4d4d4', '#262626'], alt: ['#0f172a', '#7aa2d6', '#6366f1', '#e2e8f0', '#475569'], lofi: ['#0b1026', '#8ab4ff', '#c4a6ff', '#ffcf9e', '#1d2552'], kpop: ['#1a0533', '#ff5fd2', '#7c5cff', '#7ee8ff', '#ffffff'], vpop: ['#2a1432', '#ff8fb5', '#ffb86b', '#fff0f5', '#6b3a6b'], acoustic: ['#2b1a0e', '#e9b44c', '#d97706', '#fff3c4', '#6b4423'], ambient: ['#02121a', '#34d399', '#60a5fa', '#b58bff', '#e0f2fe'] };
const ART = { w: 1200, h: 1200, fmt: 'sq', layers: [], sel: 0, tool: 'brush', brush: 'soft', color: '#ff5a1f', color2: '#7c5cff', size: 40, opacity: 1, hard: .6, sym: 1, mirror: false, tol: 24, shape: 'fill', grad: 'linear', undo: [], redo: [], adj: { b: 100, c: 100, s: 100, h: 0, grain: 0, vig: 0 }, kind: 'single', title: '', artist: '', layout: 'center', gen: 'pop', seed: 1, stroke: null, drag: null, buf: null, tmp: null, cv: null, ov: null, raf: 0, dirty: true, zoom: 0, lastMeta: 0, init: false, uid: 0, started: false, startFmt: 'sq', startFit: 'cover' };
const hexRGB = h => { h = h.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; };
const hexA = (h, a) => { const [r, g, b] = hexRGB(h); return `rgba(${r},${g},${b},${a})`; };
const mixHex = (a, b, t) => { const A = hexRGB(a), B = hexRGB(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const artSafe = s => (s || 'bia').replace(/[\\/:*?"<>|]+/g, '').trim().slice(0, 60) || 'bia';
const artDirty = () => { ART.dirty = true; };
const artLayer = () => ART.layers[ART.sel];

/* ---------- lop ---------- */
function newCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function mkLayer(name, type, t) {
  const l = { id: ++ART.uid, name, type: type || 'raster', vis: true, op: 1, blend: 'source-over' };
  if (l.type === 'raster') { l.cv = newCanvas(ART.w, ART.h); l.cx = l.cv.getContext('2d', { willReadFrequently: false }); } else if (l.type === 'image') l.im = Object.assign({ x: ART.w / 2, y: ART.h / 2, s: 1, rot: 0, flip: false, b: 100, c: 100, sat: 100, hue: 0, blur: 0 }, t || {}); else l.t = Object.assign({ text: 'Văn bản', x: ART.w / 2, y: ART.h / 2, font: 'Anton', size: Math.round(ART.w * .1), color: '#ffffff', color2: '#ff5fd2', grad: false, align: 'center', bold: false, ls: 0, rot: 0, stroke: '#000000', sw: 0, shadow: 10, upper: false }, t || {});
  return l;
}
const cloneCv = c => { const n = newCanvas(c.width, c.height); n.getContext('2d').drawImage(c, 0, 0); return n; };
/* lich su: moi ham dao trang thai va tra ve chinh no (undo <-> redo) */
function rasterAction(l) { let saved = cloneCv(l.cv); const fn = () => { const cur = cloneCv(l.cv); l.cx.clearRect(0, 0, ART.w, ART.h); l.cx.drawImage(saved, 0, 0); saved = cur; artDirty(); return fn; }; return fn; }
function listAction() {
  const snap = () => ({ arr: ART.layers.slice(), sel: ART.sel, st: ART.layers.map(l => ({ t: l.t ? { ...l.t } : null, im: l.im ? { ...l.im } : null, vis: l.vis, op: l.op, blend: l.blend, name: l.name })) });
  let saved = snap();
  const fn = () => { const cur = snap(); ART.layers = saved.arr.slice(); ART.sel = Math.min(saved.sel, ART.layers.length - 1); ART.layers.forEach((l, i) => { const s = saved.st[i]; if (l.t) l.t = { ...s.t }; if (l.im) l.im = { ...s.im }; Object.assign(l, { vis: s.vis, op: s.op, blend: s.blend, name: s.name }); }); saved = cur; artDirty(); artPanels(); return fn; };
  return fn;
}
function artHist(fn) { ART.undo.push(fn); if (ART.undo.length > 14) ART.undo.shift(); ART.redo.length = 0; }
function artUndo() { const f = ART.undo.pop(); if (f) { f(); ART.redo.push(f); } }
function artRedo() { const f = ART.redo.pop(); if (f) { f(); ART.undo.push(f); } }
function touchMeta() { if (Date.now() - ART.lastMeta > 900) artHist(listAction()); ART.lastMeta = Date.now(); }

/* ---------- chu ---------- */
const fontStr = (t, sc) => `${t.bold ? '700 ' : ''}${Math.max(4, t.size * sc)}px "${t.font}", "Be Vietnam Pro", sans-serif`;
function drawText(x, t, sc) {
  x.save(); x.translate(t.x * sc, t.y * sc); x.rotate(t.rot * Math.PI / 180); x.font = fontStr(t, sc); x.textAlign = t.align; x.textBaseline = 'middle';
  if ('letterSpacing' in x) x.letterSpacing = (t.ls || 0) * sc + 'px';
  const lines = (t.upper ? t.text.toUpperCase() : t.text).split('\n'), lh = t.size * 1.15 * sc, y0 = -(lines.length - 1) * lh / 2;
  if (t.grad) { const g = x.createLinearGradient(0, y0 - lh / 2, 0, y0 + (lines.length - .5) * lh); g.addColorStop(0, t.color); g.addColorStop(1, t.color2); x.fillStyle = g; } else x.fillStyle = t.color;
  lines.forEach((ln, i) => { const y = y0 + i * lh;
    if (t.sw > 0) { x.lineJoin = 'round'; x.lineWidth = t.sw * sc * 2; x.strokeStyle = t.stroke; x.shadowColor = 'transparent'; x.strokeText(ln, 0, y); }
    if (t.shadow > 0) { x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = t.shadow * sc; x.shadowOffsetY = t.shadow * sc * .3; } x.fillText(ln, 0, y); x.shadowColor = 'transparent'; });
  x.restore();
}
function textBox(t) {
  const x = ART.cv.getContext('2d'); x.save(); x.font = fontStr(t, 1); const lines = (t.upper ? t.text.toUpperCase() : t.text).split('\n'); let w = 20;
  for (const l of lines) w = Math.max(w, x.measureText(l).width + (t.ls || 0) * l.length); x.restore(); const h = lines.length * t.size * 1.15;
  return { x: t.align === 'left' ? t.x : t.align === 'right' ? t.x - w : t.x - w / 2, y: t.y - h / 2, w, h };
}

/* ---------- ghep lop ---------- */
let _grain = null;
function grainTile() { if (_grain) return _grain; const c = newCanvas(200, 200), x = c.getContext('2d'), d = x.createImageData(200, 200); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); return _grain = c; }
function artCompose(target, sc, exp) {
  const x = target.getContext('2d'), w = ART.w * sc, h = ART.h * sc; x.clearRect(0, 0, w, h); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
  for (const l of ART.layers) { if (!l.vis) continue; x.save(); x.globalAlpha = l.op; x.globalCompositeOperation = l.blend;
    if (l.type === 'text') drawText(x, l.t, sc);
    else if (l.type === 'image') drawImageLayer(x, l, sc);
    else if (!exp && ART.stroke && ART.stroke.layer === l) {
      if (ART.stroke.erase) { const t = ART.tmp.getContext('2d'); t.clearRect(0, 0, w, h); t.globalCompositeOperation = 'source-over'; t.drawImage(l.cv, 0, 0); t.globalCompositeOperation = 'destination-out'; t.globalAlpha = ART.opacity; t.drawImage(ART.buf, 0, 0); t.globalAlpha = 1; x.drawImage(ART.tmp, 0, 0); }
      else { x.drawImage(l.cv, 0, 0); x.globalAlpha = l.op * ART.opacity; x.drawImage(ART.buf, 0, 0); }
    } else x.drawImage(l.cv, 0, 0, w, h);
    x.restore(); }
  const a = ART.adj;
  if (a.vig > 0) { const g = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .25, w / 2, h / 2, Math.max(w, h) * .75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${a.vig / 100 * .85})`); x.fillStyle = g; x.fillRect(0, 0, w, h); }
  if (a.grain > 0) { x.save(); x.globalAlpha = a.grain / 100 * .5; x.globalCompositeOperation = 'overlay'; x.fillStyle = x.createPattern(grainTile(), 'repeat'); x.fillRect(0, 0, w, h); x.restore(); }
}
const artFilter = () => { const a = ART.adj; return (a.b === 100 && a.c === 100 && a.s === 100 && a.h === 0) ? 'none' : `brightness(${a.b}%) contrast(${a.c}%) saturate(${a.s}%) hue-rotate(${a.h}deg)`; };

/* ---------- co ve ---------- */
function artPoint(e) { const r = ART.ov.getBoundingClientRect(); return { x: (e.clientX - r.left) * ART.w / r.width, y: (e.clientY - r.top) * ART.h / r.height, p: e.pointerType === 'pen' ? (e.pressure || .5) : 1 }; }
function symPts(x, y) {
  const n = ART.sym, cx = ART.w / 2, cy = ART.h / 2, out = []; const dx = x - cx, dy = y - cy;
  for (let k = 0; k < n; k++) { const a = 2 * Math.PI * k / n, c = Math.cos(a), s = Math.sin(a); out.push([cx + dx * c - dy * s, cy + dx * s + dy * c]); if (ART.mirror) out.push([cx + (-dx) * c - dy * s, cy + (-dx) * s + dy * c]); }
  return out;
}
const _sp = {};
function sprite(sz, hard, color) {
  const key = `${Math.round(sz)}|${hard}|${color}`; if (_sp[key]) return _sp[key]; const d = Math.ceil(sz) + 2, c = newCanvas(d, d), g = c.getContext('2d'), r = d / 2, gr = g.createRadialGradient(r, r, r * hard * .98, r, r, r);
  gr.addColorStop(0, hexA(color, 1)); gr.addColorStop(1, hexA(color, 0)); g.fillStyle = gr; g.fillRect(0, 0, d, d); const ks = Object.keys(_sp); if (ks.length > 40) delete _sp[ks[0]]; return _sp[key] = c;
}
function stamp(bx, x, y, sz, kind, color) {
  bx.save();
  if (kind === 'pen') { bx.fillStyle = color; bx.beginPath(); bx.arc(x, y, sz / 2, 0, 7); bx.fill(); }
  else if (kind === 'soft') { bx.globalAlpha = .5; const s = sprite(sz, ART.hard, color); bx.drawImage(s, x - s.width / 2, y - s.height / 2); }
  else if (kind === 'neon') { bx.shadowColor = color; bx.shadowBlur = sz * .9; bx.fillStyle = mixHex(color, '#ffffff', .6); bx.beginPath(); bx.arc(x, y, Math.max(1, sz * .28), 0, 7); bx.fill(); }
  else if (kind === 'pencil') { bx.fillStyle = color; for (let i = 0; i < 7; i++) { const a = Math.random() * 7, d = Math.random() * sz * .5; bx.globalAlpha = .15 + Math.random() * .4; bx.beginPath(); bx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, Math.max(.7, sz * .06 * Math.random() + .5), 0, 7); bx.fill(); } }
  bx.restore();
}
function strokeTo(pts, p) {
  const st = ART.stroke, bx = ART.buf.getContext('2d'), kind = st.erase ? (ART.brush === 'pen' ? 'pen' : 'soft') : ART.brush, color = st.erase ? '#000000' : ART.color;
  let sz = ART.size; if (kind === 'ink') { const sp = st.speed != null ? Math.max(.25, 1 - st.speed / 60) : 1; sz = Math.max(2, ART.size * (.3 + .7 * (p < 1 ? p : sp))); }
  pts.forEach((q, i) => { const a = st.last[i] || q;
    if (ART.brush === 'spray' && !st.erase) { bx.fillStyle = color; for (let k = 0; k < sz * 1.2; k++) { const ang = Math.random() * 7, d = Math.sqrt(Math.random()) * sz / 2; bx.globalAlpha = .35 + Math.random() * .4; bx.fillRect(q[0] + Math.cos(ang) * d, q[1] + Math.sin(ang) * d, 1.5, 1.5); } bx.globalAlpha = 1; }
    else { const dist = Math.hypot(q[0] - a[0], q[1] - a[1]), step = Math.max(1, sz * (kind === 'pen' || kind === 'neon' ? .08 : .12)), n = Math.max(1, Math.ceil(dist / step)); for (let k = 1; k <= n; k++) stamp(bx, a[0] + (q[0] - a[0]) * k / n, a[1] + (q[1] - a[1]) * k / n, sz, kind, color); } });
  st.last = pts;
}
function floodFill(l, sx, sy, hex, tol) {
  const w = ART.w, h = ART.h, img = l.cx.getImageData(0, 0, w, h), d = img.data; sx = Math.max(0, Math.min(w - 1, Math.floor(sx))); sy = Math.max(0, Math.min(h - 1, Math.floor(sy)));
  const i0 = (sy * w + sx) * 4, tr = d[i0], tg = d[i0 + 1], tb = d[i0 + 2], ta = d[i0 + 3], [fr, fg, fb] = hexRGB(hex), T = tol * 4;
  if (tr === fr && tg === fg && tb === fb && ta === 255) return; const seen = new Uint8Array(w * h), st = [sx, sy];
  const ok = i => Math.abs(d[i] - tr) + Math.abs(d[i + 1] - tg) + Math.abs(d[i + 2] - tb) + Math.abs(d[i + 3] - ta) <= T;
  while (st.length) { let y = st.pop(), x = st.pop(); while (x >= 0 && !seen[y * w + x] && ok((y * w + x) * 4)) x--; x++; let up = false, dn = false;
    while (x < w && !seen[y * w + x] && ok((y * w + x) * 4)) { const p = y * w + x; seen[p] = 1; d[p * 4] = fr; d[p * 4 + 1] = fg; d[p * 4 + 2] = fb; d[p * 4 + 3] = 255;
      if (y > 0) { const o = ok(((y - 1) * w + x) * 4) && !seen[(y - 1) * w + x]; if (o && !up) { st.push(x, y - 1); up = true; } else if (!o) up = false; }
      if (y < h - 1) { const o = ok(((y + 1) * w + x) * 4) && !seen[(y + 1) * w + x]; if (o && !dn) { st.push(x, y + 1); dn = true; } else if (!o) dn = false; } x++; } }
  l.cx.putImageData(img, 0, 0);
}
function drawShape(x, a, b, kind, constrain) {
  let dx = b.x - a.x, dy = b.y - a.y; if (constrain && kind !== 'line') { const m = Math.max(Math.abs(dx), Math.abs(dy)); dx = Math.sign(dx || 1) * m; dy = Math.sign(dy || 1) * m; }
  x.save(); x.fillStyle = x.strokeStyle = ART.color; x.lineWidth = Math.max(2, ART.size / 4); x.lineCap = 'round'; x.beginPath();
  if (kind === 'line') { x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.stroke(); }
  else { if (kind === 'rect') x.rect(a.x, a.y, dx, dy); else x.ellipse(a.x + dx / 2, a.y + dy / 2, Math.abs(dx / 2), Math.abs(dy / 2), 0, 0, 7); ART.shape === 'stroke' ? x.stroke() : x.fill(); }
  x.restore();
}
function gradFill(x, a, b) {
  const g = ART.grad === 'radial' ? x.createRadialGradient(a.x, a.y, 0, a.x, a.y, Math.max(8, Math.hypot(b.x - a.x, b.y - a.y))) : x.createLinearGradient(a.x, a.y, b.x, b.y);
  g.addColorStop(0, ART.color); g.addColorStop(1, ART.color2); x.save(); x.globalAlpha = ART.opacity; x.fillStyle = g; x.fillRect(0, 0, ART.w, ART.h); x.restore();
}

/* ---------- su kien ve ---------- */
function artDown(e) {
  const pt = artPoint(e), tool = ART.tool; let l = artLayer(); ART.ov.setPointerCapture(e.pointerId); e.preventDefault();
  if (e.altKey || tool === 'pick') { const t = newCanvas(ART.w, ART.h); artCompose(t, 1, true); const px = t.getContext('2d').getImageData(Math.floor(pt.x), Math.floor(pt.y), 1, 1).data; if (px[3]) { ART.color = '#' + [px[0], px[1], px[2]].map(v => v.toString(16).padStart(2, '0')).join(''); artPanels(); } return; }
  if (tool === 'text') { const hit = [...ART.layers].reverse().find(q => q.type === 'text' && q.vis && (b => pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h)(textBox(q.t)));
    if (hit) { ART.sel = ART.layers.indexOf(hit); touchMeta(); ART.drag = { kind: 'textmove', l: hit, ox: pt.x - hit.t.x, oy: pt.y - hit.t.y }; }
    else { artHist(listAction()); const nl = mkLayer('Chữ', 'text', { x: pt.x, y: pt.y, text: ART.title || 'Nhập chữ', size: Math.round(ART.w * .08) }); ART.layers.push(nl); ART.sel = ART.layers.length - 1; ART.drag = { kind: 'textmove', l: nl, ox: 0, oy: 0 }; }
    artPanels(); artDirty(); return; }
  if (l.type !== 'raster' && ['brush', 'eraser', 'fill', 'gradient', 'line', 'rect', 'ellipse'].includes(tool)) l = artPaintLayer();
  if (tool === 'brush' || tool === 'eraser') { artHist(rasterAction(l)); ART.buf.getContext('2d').clearRect(0, 0, ART.w, ART.h); ART.stroke = { layer: l, erase: tool === 'eraser', last: [], speed: 0, lp: pt }; const pts = symPts(pt.x, pt.y); strokeTo(pts, pt.p); artDirty(); }
  else if (tool === 'fill') { artHist(rasterAction(l)); floodFill(l, pt.x, pt.y, ART.color, ART.tol); artDirty(); }
  else if (tool === 'move') { const hit = e.shiftKey ? null : artPick(pt); if (hit) { ART.sel = ART.layers.indexOf(hit); l = hit; artPanels(); } if (l.type === 'image') { touchMeta(); ART.drag = { kind: 'imgmove', l, ox: pt.x - l.im.x, oy: pt.y - l.im.y }; } else if (l.type === 'text') { touchMeta(); ART.drag = { kind: 'textmove', l, ox: pt.x - l.t.x, oy: pt.y - l.t.y }; } else { artHist(rasterAction(l)); ART.drag = { kind: 'move', l, snap: cloneCv(l.cv), a: pt }; } }
  else ART.drag = { kind: tool, a: pt, b: pt, l };
}
function artMove(e) {
  const pt = artPoint(e); ART.cursor = pt;
  if (ART.stroke) { const s = ART.stroke; s.speed = Math.hypot(pt.x - s.lp.x, pt.y - s.lp.y); s.lp = pt; strokeTo(symPts(pt.x, pt.y), pt.p); artDirty(); }
  else if (ART.drag) { const d = ART.drag;
    if (d.kind === 'imgmove') { d.l.im.x = pt.x - d.ox; d.l.im.y = pt.y - d.oy; artDirty(); }
    else if (d.kind === 'textmove') { d.l.t.x = pt.x - d.ox; d.l.t.y = pt.y - d.oy; artDirty(); }
    else if (d.kind === 'move') { d.l.cx.clearRect(0, 0, ART.w, ART.h); d.l.cx.drawImage(d.snap, pt.x - d.a.x, pt.y - d.a.y); artDirty(); }
    else { d.b = pt; d.shift = e.shiftKey; } }
  artOverlay();
}
function artUp() {
  if (ART.stroke) { const s = ART.stroke, x = s.layer.cx; x.save(); x.globalAlpha = ART.opacity; if (s.erase) x.globalCompositeOperation = 'destination-out'; x.drawImage(ART.buf, 0, 0); x.restore(); ART.stroke = null; ART.buf.getContext('2d').clearRect(0, 0, ART.w, ART.h); artDirty(); }
  else if (ART.drag) { const d = ART.drag; ART.drag = null;
    if (['line', 'rect', 'ellipse'].includes(d.kind) && d.l.type === 'raster') { artHist(rasterAction(d.l)); drawShape(d.l.cx, d.a, d.b, d.kind, d.shift); }
    else if (d.kind === 'gradient' && d.l.type === 'raster') { artHist(rasterAction(d.l)); gradFill(d.l.cx, d.a, d.b); }
    else if (d.kind === 'textmove') artPanels(); artDirty(); }
  artOverlay();
}
function artOverlay() {
  const o = ART.ov.getContext('2d'); o.clearRect(0, 0, ART.w, ART.h); const d = ART.drag, c = ART.cursor;
  if (d && ['line', 'rect', 'ellipse'].includes(d.kind)) drawShape(o, d.a, d.b, d.kind, d.shift);
  else if (d && d.kind === 'gradient') { o.strokeStyle = '#fff'; o.lineWidth = 3; o.setLineDash([10, 8]); o.beginPath(); o.moveTo(d.a.x, d.a.y); o.lineTo(d.b.x, d.b.y); o.stroke(); }
  const l = artLayer(); if (l && l.type === 'image' && l.vis) imgFrame(o, l); if (l && l.type === 'text' && l.vis) { const b = textBox(l.t); o.strokeStyle = '#00e5ff'; o.lineWidth = 2; o.setLineDash([8, 6]); o.strokeRect(b.x - 6, b.y - 6, b.w + 12, b.h + 12); }
  if (c && (ART.tool === 'brush' || ART.tool === 'eraser') && !ART.drag) { o.setLineDash([]); o.lineWidth = 2; o.strokeStyle = '#fff'; symPts(c.x, c.y).forEach(q => { o.beginPath(); o.arc(q[0], q[1], ART.size / 2, 0, 7); o.stroke(); }); }
}

/* ---------- nen tu dong theo the loai ---------- */
function lin(g, W, H, stops, ang) { const a = (ang ?? 90) * Math.PI / 180, d = Math.hypot(W, H) / 2, dx = Math.cos(a) * d, dy = Math.sin(a) * d, gr = g.createLinearGradient(W / 2 - dx, H / 2 - dy, W / 2 + dx, H / 2 + dy); stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c)); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
function orb(g, x, y, r, c, a) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, hexA(c, a)); gr.addColorStop(1, hexA(c, 0)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
function star(g, x, y, r, c, a) { g.fillStyle = hexA(c, a); g.beginPath(); for (let i = 0; i < 8; i++) { const rr = i % 2 ? r * .22 : r, an = i * Math.PI / 4; g.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); } g.closePath(); g.fill(); }
function petal(g, x, y, r, rot, c, a) { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = hexA(c, a); g.beginPath(); g.ellipse(0, 0, r, r * .45, 0, 0, 7); g.fill(); g.restore(); }
function ribbon(g, W, H, y0, amp, f, ph, c, a) { g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 8) g.lineTo(x, y0 + Math.sin(x * f + ph) * amp + Math.sin(x * f * 2.3 + ph * 1.7) * amp * .4); g.lineTo(W, H); g.closePath(); const gr = g.createLinearGradient(0, y0 - amp, 0, H); gr.addColorStop(0, hexA(c, a)); gr.addColorStop(1, hexA(c, 0)); g.fillStyle = gr; g.fill(); }
const GENS = {
  pop(g, W, H, R, P) { lin(g, W, H, [P[1], P[0], P[2]], 135); for (let i = 0; i < 42; i++) orb(g, R() * W, R() * H, W * (.04 + R() * .17), P[Math.floor(R() * 5)], .55); for (let i = 0; i < 10; i++) { g.strokeStyle = hexA('#ffffff', .5); g.lineWidth = 3; g.beginPath(); g.arc(R() * W, R() * H, W * (.03 + R() * .08), 0, 7); g.stroke(); } },
  hiphop(g, W, H, R, P) { g.fillStyle = P[1]; g.fillRect(0, 0, W, H); g.fillStyle = P[2]; g.beginPath(); g.arc(W * .66, H * .46, W * .3, 0, 7); g.fill(); const st = W / 38; for (let y = 0; y < H + st; y += st) for (let x = 0; x < W * .7; x += st) { const r = st * .5 * (1 - x / (W * .7)) * (.6 + .4 * Math.sin(y * .01)); g.fillStyle = P[0]; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, 7); g.fill(); } g.save(); g.translate(W / 2, H / 2); g.rotate(-.5); g.fillStyle = P[0]; g.fillRect(-W, H * .2, W * 2, H * .09); g.fillStyle = P[3]; g.fillRect(-W, H * .31, W * 2, H * .02); g.restore(); },
  rock(g, W, H, R, P) { g.fillStyle = P[0]; g.fillRect(0, 0, W, H); orb(g, W / 2, H * .46, W * .46, P[1], .85); g.fillStyle = P[0]; g.beginPath(); g.arc(W / 2, H * .46, W * .27, 0, 7); g.fill(); for (let i = 0; i < 16; i++) { g.save(); g.translate(R() * W, R() * H); g.rotate(-.9 + R() * .3); g.fillStyle = hexA(P[2 + (i % 2)], .75); g.fillRect(-W * .4, 0, W * (.3 + R() * .6), W * (.004 + R() * .02)); g.restore(); } g.strokeStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 420; i++) { const x = R() * W, y = R() * H; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * 90, y + (R() - .5) * 90); g.stroke(); } },
  edm(g, W, H, R, P) { lin(g, W, H, [P[0], '#2a0a4a', P[2]], 90); const hy = H * .6; const gr = g.createLinearGradient(0, hy - W * .3, 0, hy); gr.addColorStop(0, P[1]); gr.addColorStop(1, P[2]); g.fillStyle = gr; g.beginPath(); g.arc(W / 2, hy, W * .3, Math.PI, 0); g.fill(); for (let i = 0; i < 9; i++) { g.fillStyle = '#12041f'; g.fillRect(0, hy - W * .02 - i * W * .028, W, W * (.004 + i * .003)); } g.fillStyle = '#0a0214'; g.fillRect(0, hy, W, H - hy); g.shadowColor = P[1]; g.shadowBlur = 12; g.strokeStyle = P[1]; g.lineWidth = 2.5; for (let i = 0; i < 12; i++) { const y = hy + Math.pow(i / 11, 2) * (H - hy); g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } for (let i = -10; i <= 10; i++) { g.beginPath(); g.moveTo(W / 2 + i * W * .02, hy); g.lineTo(W / 2 + i * W * .22, H); g.stroke(); } g.shadowBlur = 0; },
  rnb(g, W, H, R, P) { lin(g, W, H, [P[0], P[1], P[2]], 160); for (let i = 0; i < 7; i++) ribbon(g, W, H, H * (.28 + i * .09), H * (.04 + R() * .05), .004 + R() * .004, R() * 6, P[i % 4 + 1], .6); orb(g, W * .75, H * .22, W * .22, P[4], .5); },
  jazz(g, W, H, R, P) { lin(g, W, H, [P[0], P[2]], 100); for (let i = 0; i < 6; i++) { g.fillStyle = hexA(P[1 + i % 4], .78); g.beginPath(); g.arc(R() * W, R() * H, W * (.08 + R() * .2), 0, 7); g.fill(); } g.lineCap = 'round'; for (let i = 0; i < 4; i++) { g.strokeStyle = hexA(P[4], .8); g.lineWidth = W * (.012 + R() * .02); g.beginPath(); g.arc(R() * W, R() * H, W * (.1 + R() * .25), R() * 6, R() * 6 + 2); g.stroke(); } for (let i = 0; i < 3; i++) { g.fillStyle = hexA(P[3], .7); g.fillRect(R() * W * .8, R() * H * .8, W * (.1 + R() * .15), H * (.05 + R() * .15)); } },
  classical(g, W, H, R, P) { g.fillStyle = P[0]; g.fillRect(0, 0, W, H); orb(g, W / 2, H / 2, W * .55, P[4], .5); g.translate(W / 2, H / 2); g.lineWidth = 1.6; for (let i = 0; i < 72; i++) { g.save(); g.rotate(i * Math.PI / 36); g.strokeStyle = hexA(i % 2 ? P[1] : P[2], .4); g.beginPath(); g.ellipse(0, W * .13, W * .1, W * .27, 0, 0, 7); g.stroke(); g.restore(); } for (let i = 1; i < 7; i++) { g.strokeStyle = hexA(P[1], .6 - i * .06); g.beginPath(); g.arc(0, 0, W * .06 * i, 0, 7); g.stroke(); } g.setTransform(1, 0, 0, 1, 0, 0); g.strokeStyle = hexA(P[1], .7); g.lineWidth = 4; g.strokeRect(W * .04, H * .04, W * .92, H * .92); g.lineWidth = 1.5; g.strokeRect(W * .055, H * .055, W * .89, H * .89); },
  latin(g, W, H, R, P) { lin(g, W, H, [P[0], P[2]], 135); g.save(); g.translate(W / 2, H / 2); for (let i = 0; i < 28; i++) { g.rotate(Math.PI * 2 / 28); g.fillStyle = hexA(P[4], i % 2 ? .2 : .06); g.beginPath(); g.moveTo(0, 0); g.lineTo(-W * .06, -W); g.lineTo(W * .06, -W); g.fill(); } g.restore(); for (let f = 0; f < 6; f++) { const x = R() * W, y = R() * H, r = W * (.07 + R() * .08), c = P[[1, 3, 4][f % 3]]; for (let k = 0; k < 8; k++) petal(g, x + Math.cos(k * .785) * r * .8, y + Math.sin(k * .785) * r * .8, r * .8, k * .785, c, .85); orb(g, x, y, r * .35, P[0], 1); } },
  reggae(g, W, H, R, P) { for (let i = 0; i < 3; i++) { g.fillStyle = P[1 + i]; g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, H); g.lineTo(0, H); g.closePath(); } g.fillStyle = P[1]; g.fillRect(0, 0, W, H); const band = (c, y0) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 8) g.lineTo(x, y0 + Math.sin(x * .006 + y0) * H * .03); g.lineTo(W, H); g.fill(); }; band(P[2], H * .38); band(P[3], H * .66); orb(g, W / 2, H * .3, W * .35, P[4], .5); g.fillStyle = P[4]; g.beginPath(); g.arc(W / 2, H * .3, W * .14, 0, 7); g.fill(); for (let i = 0; i < 20; i++) orb(g, R() * W, R() * H, W * .06, '#ffffff', .12); },
  metal(g, W, H, R, P) { g.fillStyle = P[0]; g.fillRect(0, 0, W, H); orb(g, W / 2, H / 2, W * .6, P[1], .8); g.lineCap = 'round'; const crack = (x, y, a, len, w, d) => { if (d > 3 || len < 8) return; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); let cx = x, cy = y; const n = 8; for (let i = 0; i < n; i++) { a += (R() - .5) * .7; cx += Math.cos(a) * len / n; cy += Math.sin(a) * len / n; g.lineTo(cx, cy); if (R() < .3) crack(cx, cy, a + (R() - .5) * 1.8, len * .45, w * .6, d + 1); } g.stroke(); }; g.shadowColor = P[2]; g.shadowBlur = 16; g.strokeStyle = P[3]; for (let i = 0; i < 10; i++) crack(W / 2, H / 2, i * Math.PI / 5 + R() * .3, W * .42, 5, 0); g.shadowBlur = 0; const v = g.createRadialGradient(W / 2, H / 2, W * .3, W / 2, H / 2, W * .75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.8)'); g.fillStyle = v; g.fillRect(0, 0, W, H); },
  alt(g, W, H, R, P) { g.fillStyle = P[0]; g.fillRect(0, 0, W, H); for (let i = 0; i < 18; i++) { g.fillStyle = hexA(P[1 + i % 4], .85); g.fillRect(R() * W * .8, R() * H * .8, W * (.1 + R() * .35), H * (.06 + R() * .3)); } for (let i = 0; i < 16; i++) { const y = R() * H, h = H * (.01 + R() * .06), dx = (R() - .5) * W * .12; g.drawImage(g.canvas, 0, y, W, h, dx, y, W, h); } g.fillStyle = 'rgba(255,255,255,.05)'; for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1); },
  lofi(g, W, H, R, P) { lin(g, W, H, [P[0], P[4], '#3a2a5e'], 90); orb(g, W * .72, H * .22, W * .2, P[3], .55); g.fillStyle = hexA(P[3], .95); g.beginPath(); g.arc(W * .72, H * .22, W * .06, 0, 7); g.fill(); for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(255,255,255,' + (.3 + R() * .5) + ')'; g.fillRect(R() * W, R() * H * .5, 2, 2); } let x = 0; while (x < W) { const bw = W * (.05 + R() * .08), bh = H * (.2 + R() * .3); g.fillStyle = '#0a0f26'; g.fillRect(x, H - bh, bw, bh); for (let wy = H - bh + 14; wy < H - 14; wy += 26) for (let wx = x + 8; wx < x + bw - 12; wx += 20) if (R() < .35) { g.fillStyle = hexA(P[3], .85); g.fillRect(wx, wy, 9, 13); } x += bw + 3; } g.strokeStyle = hexA(P[1], .28); g.lineWidth = 1.5; for (let i = 0; i < 260; i++) { const rx = R() * W, ry = R() * H; g.beginPath(); g.moveTo(rx, ry); g.lineTo(rx - 10, ry + 28); g.stroke(); } },
  kpop(g, W, H, R, P) { lin(g, W, H, [P[0], P[2], P[1]], 135); for (let i = 0; i < 6; i++) orb(g, R() * W, R() * H, W * (.15 + R() * .25), P[1 + i % 3], .5); for (let i = 0; i < 6; i++) { g.fillStyle = hexA('#ffffff', .06); g.save(); g.translate(R() * W, 0); g.rotate(.5); g.fillRect(0, -H, W * .08, H * 3); g.restore(); } for (let i = 0; i < 44; i++) star(g, R() * W, R() * H, W * (.01 + R() * .035), i % 3 ? '#ffffff' : P[3], .5 + R() * .5); },
  vpop(g, W, H, R, P) { lin(g, W, H, [P[0], P[1], P[2]], 100); orb(g, W * .5, H * .38, W * .4, P[3], .6); g.fillStyle = hexA(P[3], .9); g.beginPath(); g.arc(W * .5, H * .38, W * .13, 0, 7); g.fill(); for (let i = 0; i < 70; i++) petal(g, R() * W, R() * H, W * (.02 + R() * .035), R() * 6, [P[1], P[3], P[4]][i % 3], .45 + R() * .45); },
  acoustic(g, W, H, R, P) { lin(g, W, H, [P[4], P[1], P[2]], 90); orb(g, W * .7, H * .32, W * .35, '#ffffff', .6); g.fillStyle = P[4]; g.beginPath(); g.arc(W * .7, H * .32, W * .1, 0, 7); g.fill(); for (let i = 0; i < 4; i++) { const y0 = H * (.5 + i * .12), col = mixHex(P[2], P[0], i / 3); g.fillStyle = col; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 8) g.lineTo(x, y0 + Math.sin(x * .004 + i * 1.7) * H * .05); g.lineTo(W, H); g.fill(); } },
  ambient(g, W, H, R, P) { g.fillStyle = P[0]; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) ribbon(g, W, H * .9, H * (.2 + i * .1), H * .08, .003 + R() * .003, R() * 6, P[1 + i % 3], .55); g.globalCompositeOperation = 'source-over'; for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(255,255,255,' + (.2 + R() * .6) + ')'; g.fillRect(R() * W, R() * H * .6, 2, 2); } },
  mandala(g, W, H, R, P) { g.fillStyle = P[0]; g.fillRect(0, 0, W, H); orb(g, W / 2, H / 2, W * .5, P[2], .35); const n = 12; g.translate(W / 2, H / 2); g.lineCap = 'round'; for (let s = 0; s < 14; s++) { const c = P[1 + s % 4], pts = Array.from({ length: 4 }, () => [R() * W * .45, (R() - .5) * W * .2]); for (let k = 0; k < n; k++) { g.save(); g.rotate(k * Math.PI * 2 / n); for (const m of [1, -1]) { g.save(); g.scale(1, m); g.strokeStyle = hexA(c, .55); g.lineWidth = 1.5 + R() * 3; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(pts[0][0], pts[0][1], pts[1][0], pts[1][1], pts[2][0], pts[2][1]); g.stroke(); g.restore(); } g.restore(); } } g.setTransform(1, 0, 0, 1, 0, 0); },
  flow(g, W, H, R, P) { lin(g, W, H, [P[0], mixHex(P[0], P[2], .35)], 120); const a1 = R() * 6, a2 = R() * 6, f = .004 + R() * .003; g.lineWidth = 1.4; for (let i = 0; i < 1100; i++) { let x = R() * W, y = R() * H; g.strokeStyle = hexA(P[1 + i % 4], .18 + R() * .25); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 90; k++) { const a = Math.sin(x * f + a1) * 3 + Math.cos(y * f + a2) * 3; x += Math.cos(a) * 5; y += Math.sin(a) * 5; g.lineTo(x, y); } g.stroke(); } },
};
const GEN_OPTS = [...GENRE_OPTS, ['mandala', '🎨 Tranh: Mandala'], ['flow', '🎨 Tranh: Dòng chảy']];
function artGenerate(key, newSeed) {
  const l = artLayer().type === 'raster' ? artLayer() : ART.layers.find(q => q.type === 'raster'); if (!l) return; if (newSeed) ART.seed++;
  artHist(rasterAction(l)); l.cx.save(); l.cx.clearRect(0, 0, ART.w, ART.h); const R = rng(hashStr(ART.gen + ':' + ART.seed + ':' + (ART.title || ''))), pal = ART_PAL[ART_PAL[key] ? key : (ART.pal || 'pop')];
  (GENS[key] || GENS.pop)(l.cx, ART.w, ART.h, R, pal); l.cx.restore(); if (ART_PAL[key]) ART.pal = key; ART.swatch = pal; ART.color = pal[1]; ART.color2 = pal[2]; artDirty(); artPanels();
}
/* bo cuc chu */
function artLayout(name) {
  const W = ART.w, H = ART.h, m = Math.round(W * .07), S = Math.min(W, H), title = ART.title || 'TÊN BÀI HÁT', artist = ART.artist || 'NGHỆ SĨ', badge = KINDS[ART.kind], base = { font: 'Anton', upper: true, shadow: 14, color: '#ffffff', sw: 0 };
  const L = {
    center: [{ text: title, x: W / 2, y: H * .5, size: S * .12, align: 'center' }, { text: artist, x: W / 2, y: H * .5 + S * .11, size: S * .045, ls: 8, font: 'Be Vietnam Pro', bold: true, align: 'center' }, { text: badge, x: W / 2, y: H * .08, size: S * .035, ls: 12, font: 'Be Vietnam Pro', bold: true, align: 'center' }],
    left: [{ text: title, x: m, y: H * .78, size: S * .13, align: 'left' }, { text: artist, x: m, y: H * .78 + S * .1, size: S * .045, ls: 6, font: 'Be Vietnam Pro', bold: true, align: 'left' }, { text: badge, x: m, y: m + S * .02, size: S * .035, ls: 10, font: 'Be Vietnam Pro', bold: true, align: 'left' }],
    top: [{ text: title, x: W / 2, y: H * .15, size: S * .11, align: 'center' }, { text: artist, x: W / 2, y: H * .93, size: S * .05, ls: 10, font: 'Be Vietnam Pro', bold: true, align: 'center' }, { text: badge, x: W - m, y: H * .07 + S * .02, size: S * .035, ls: 8, font: 'Be Vietnam Pro', bold: true, align: 'right' }],
    poster: [{ text: title.replace(/ /g, '\n'), x: W / 2, y: H * .46, size: S * .2, align: 'center', rot: -6, stroke: '#000000', sw: Math.round(S * .004) }, { text: artist, x: W / 2, y: H * .9, size: S * .05, ls: 10, font: 'Be Vietnam Pro', bold: true, align: 'center' }, { text: badge, x: W / 2, y: H * .07, size: S * .04, ls: 12, font: 'Be Vietnam Pro', bold: true, align: 'center' }],
  }[name] || [];
  artHist(listAction()); ['Tiêu đề', 'Nghệ sĩ', 'Loại'].forEach((nm, i) => { const spec = L[i]; let l = ART.layers.find(q => q.type === 'text' && q.name === nm); if (!spec.text) { if (l) ART.layers.splice(ART.layers.indexOf(l), 1); return; }
    if (!l) { l = mkLayer(nm, 'text'); ART.layers.push(l); } Object.assign(l.t, base, { rot: 0, ls: 0, bold: false, sw: 0 }, spec, { size: Math.round(spec.size) }); });
  ART.sel = ART.layers.length - 1; artDirty(); artPanels();
}

/* ---------- giao dien ---------- */
function artHTML() {
  return `<div class="art"><div class="art-top">
   <label class="st-f">Khổ<select id="a-fmt">${ART.fmt === 'orig' ? '<option value="orig" selected>Theo ảnh gốc</option>' : ''}${Object.entries(FORMATS).map(([k, f]) => `<option value="${k}" ${k === ART.fmt ? 'selected' : ''}>${f.n}</option>`).join('')}</select></label>
   <label class="st-f">Loại<select id="a-kind">${[['single', 'Single'], ['ep', 'EP'], ['album', 'Album'], ['art', 'Tranh nghệ thuật']].map(k => `<option value="${k[0]}" ${k[0] === ART.kind ? 'selected' : ''}>${k[1]}</option>`).join('')}</select></label>
   <label class="st-f">Tên bài / EP / album<input id="a-title" value="${esc(ART.title)}" maxlength="60"></label><label class="st-f">Nghệ sĩ<input id="a-artist" value="${esc(ART.artist)}" maxlength="40"></label>
   <label class="st-f">Bố cục chữ<select id="a-layout">${[['center', 'Giữa'], ['left', 'Góc trái dưới'], ['top', 'Tiêu đề trên'], ['poster', 'Poster lớn']].map(k => `<option value="${k[0]}" ${k[0] === ART.layout ? 'selected' : ''}>${k[1]}</option>`).join('')}</select></label>
   <button class="btn sm" id="a-lay">Áp dụng chữ</button><button class="btn sm" id="a-addimg">🖼 Thêm ảnh</button><span class="st-files"><button class="btn sm" id="a-new">＋ Ảnh khác</button><button class="btn sm" id="a-undo" title="Ctrl+Z">↶</button><button class="btn sm" id="a-redo" title="Ctrl+Y">↷</button><button class="btn pri sm" id="a-export">⬇ Xuất ảnh</button></span></div>
   <details class="st-theme" id="a-gen"><summary><b>🎨 Nền tự động theo thể loại (tuỳ chọn — không bắt buộc)</b></summary><div class="st-ti"><span id="a-ginfo"></span></div><div class="st-trow"><select id="a-g">${GEN_OPTS.map(g => `<option value="${g[0]}" ${g[0] === ART.gen ? 'selected' : ''}>${g[1]}</option>`).join('')}</select><button class="btn pri sm" id="a-make">✨ Tạo nền</button><button class="btn sm" id="a-again">🎲 Tạo lại</button></div></details>
   <div class="art-main"><div class="art-tools" id="a-tools">${[['brush', '🖌', 'Cọ'], ['eraser', '🧽', 'Tẩy'], ['fill', '🪣', 'Đổ màu'], ['gradient', '🌈', 'Gradient'], ['line', '／', 'Đường thẳng'], ['rect', '▭', 'Chữ nhật'], ['ellipse', '◯', 'Elip'], ['text', 'T', 'Chữ'], ['pick', '💧', 'Chọn màu (hoặc giữ Alt)'], ['move', '✥', 'Di chuyển lớp']].map(t => `<button data-t="${t[0]}" title="${t[2]}" class="${t[0] === ART.tool ? 'on' : ''}">${t[1]}</button>`).join('')}</div>
   <div class="art-stage" id="a-stage"><div class="art-cvw" id="a-cvw"><canvas id="a-cv"></canvas><canvas id="a-ov"></canvas></div><div class="art-zoom"><span class="sm">Thu phóng</span><input type="range" id="a-zoom" min="20" max="160" value="100"><button class="btn sm" id="a-fit">Vừa khung</button><canvas id="a-p1" class="a-pv" width="96" height="96"></canvas><canvas id="a-p2" class="a-pv" width="40" height="40"></canvas></div></div>
   <div class="art-side" id="a-side"></div></div></div>`;
}
function artPanels() {
  const side = $('#a-side'); if (!side) return; const l = artLayer(), isT = l && l.type === 'text', paint = ['brush', 'eraser'].includes(ART.tool);
  const sw = (ART.swatch || ART_PAL[ART.pal || 'pop']).concat(['#ffffff', '#000000']);
  let h = `<div class="ap"><h4>Màu & nét</h4><div class="ap-r"><label>Màu 1<input type="color" id="a-c1" value="${ART.color}"></label><label>Màu 2<input type="color" id="a-c2" value="${ART.color2}"></label></div><div class="sw">${sw.map(c => `<i data-sw="${c}" style="background:${c}" title="${c}"></i>`).join('')}</div>
   <label class="ar">Cỡ <b>${ART.size}</b><input type="range" id="a-size" min="1" max="300" value="${ART.size}"></label><label class="ar">Độ đậm <b>${Math.round(ART.opacity * 100)}%</b><input type="range" id="a-op" min="5" max="100" value="${Math.round(ART.opacity * 100)}"></label>`;
  if (paint) h += `<div class="chips sm-chips">${BRUSHES.map(b => `<span class="chip ${b[0] === ART.brush ? 'on' : ''}" data-b="${b[0]}">${b[1]}</span>`).join('')}</div><label class="ar">Độ mềm <b>${Math.round((1 - ART.hard) * 100)}%</b><input type="range" id="a-hard" min="0" max="95" value="${Math.round((1 - ART.hard) * 100)}"></label>
   <label class="ar">Đối xứng (mandala)<select id="a-sym">${[1, 2, 3, 4, 6, 8, 12].map(n => `<option value="${n}" ${n === ART.sym ? 'selected' : ''}>${n === 1 ? 'Tắt' : n + ' cánh'}</option>`).join('')}</select></label><label class="ar chk"><input type="checkbox" id="a-mir" ${ART.mirror ? 'checked' : ''}>Phản chiếu gương</label>`;
  if (ART.tool === 'fill') h += `<label class="ar">Dung sai <b>${ART.tol}</b><input type="range" id="a-tol" min="0" max="120" value="${ART.tol}"></label>`;
  if (['rect', 'ellipse'].includes(ART.tool)) h += `<label class="ar">Kiểu<select id="a-shape"><option value="fill" ${ART.shape === 'fill' ? 'selected' : ''}>Tô đặc</option><option value="stroke" ${ART.shape === 'stroke' ? 'selected' : ''}>Chỉ viền</option></select></label>`;
  if (ART.tool === 'gradient') h += `<label class="ar">Kiểu<select id="a-gk"><option value="linear" ${ART.grad === 'linear' ? 'selected' : ''}>Thẳng</option><option value="radial" ${ART.grad === 'radial' ? 'selected' : ''}>Tròn</option></select></label><p class="sm">Kéo chuột trên tranh để chọn hướng.</p>`;
  h += `</div>`;
  if (isT) { const t = l.t; h += `<div class="ap"><h4>Chữ</h4><textarea id="t-text" rows="2">${esc(t.text)}</textarea><label class="ar">Font<select id="t-font">${FONTS.map(f => `<option value="${f[0]}" ${t.font === f[0] ? 'selected' : ''} style="font-family:'${f[0]}'">${f[0]}${f[1] ? '' : ' (không dấu)'}</option>`).join('')}</select></label>
    <label class="ar">Cỡ chữ <b>${t.size}</b><input type="range" data-t="size" min="12" max="${Math.round(ART.w * .5)}" value="${t.size}"></label><div class="ap-r"><label>Màu<input type="color" data-t="color" value="${t.color}"></label><label>Màu 2<input type="color" data-t="color2" value="${t.color2}"></label></div>
    <label class="ar chk"><input type="checkbox" data-t="grad" ${t.grad ? 'checked' : ''}>Chữ chuyển màu</label><label class="ar chk"><input type="checkbox" data-t="bold" ${t.bold ? 'checked' : ''}>In đậm</label><label class="ar chk"><input type="checkbox" data-t="upper" ${t.upper ? 'checked' : ''}>IN HOA</label>
    <label class="ar">Căn lề<select data-t="align">${[['left', 'Trái'], ['center', 'Giữa'], ['right', 'Phải']].map(a => `<option value="${a[0]}" ${t.align === a[0] ? 'selected' : ''}>${a[1]}</option>`).join('')}</select></label>
    <label class="ar">Giãn chữ <b>${t.ls}</b><input type="range" data-t="ls" min="-5" max="60" value="${t.ls}"></label><label class="ar">Xoay <b>${t.rot}°</b><input type="range" data-t="rot" min="-90" max="90" value="${t.rot}"></label>
    <div class="ap-r"><label>Viền<input type="color" data-t="stroke" value="${t.stroke}"></label><label>Độ dày viền<input type="range" data-t="sw" min="0" max="30" value="${t.sw}"></label></div><label class="ar">Bóng đổ <b>${t.shadow}</b><input type="range" data-t="shadow" min="0" max="60" value="${t.shadow}"></label><p class="sm">Chọn công cụ Chữ rồi bấm lên tranh để thêm chữ; kéo để di chuyển.</p></div>`; }
  if (l.type === 'image') h += artImagePanel(l);
  h += `<div class="ap"><h4>Lớp <span><button data-ly="addr" title="Thêm lớp vẽ">＋Vẽ</button><button data-ly="addt" title="Thêm lớp chữ">＋Chữ</button><button data-ly="img" title="Chèn ảnh của bạn">🖼</button></span></h4><div class="lys">${[...ART.layers].map((q, i) => i).reverse().map(i => { const q = ART.layers[i]; return `<div class="ly ${i === ART.sel ? 'on' : ''}" data-i="${i}"><button data-ly="eye" class="${q.vis ? 'on' : ''}">${q.vis ? '👁' : '—'}</button><span class="ly-n">${q.type === 'text' ? 'T · ' : q.type === 'image' ? '🖼 ' : ''}${esc(q.name)}</span></div>`; }).join('')}</div>
   <div class="ly-b"><button data-ly="up">↑</button><button data-ly="down">↓</button><button data-ly="dup">Nhân đôi</button><button data-ly="del">Xoá</button></div><label class="ar">Độ trong suốt lớp <b>${Math.round(l.op * 100)}%</b><input type="range" id="l-op" min="0" max="100" value="${Math.round(l.op * 100)}"></label>
   <label class="ar">Chế độ hoà trộn<select id="l-bl">${[['source-over', 'Thường'], ['multiply', 'Nhân (tối)'], ['screen', 'Màn hình (sáng)'], ['overlay', 'Chồng'], ['soft-light', 'Ánh sáng nhẹ'], ['lighter', 'Cộng sáng']].map(b => `<option value="${b[0]}" ${l.blend === b[0] ? 'selected' : ''}>${b[1]}</option>`).join('')}</select></label></div>`;
  const a = ART.adj; h += `<div class="ap"><h4>Chỉnh màu toàn ảnh <button data-adj="reset">Đặt lại</button></h4>${[['b', 'Độ sáng', 20, 200], ['c', 'Tương phản', 20, 200], ['s', 'Bão hoà', 0, 250], ['h', 'Sắc độ', -180, 180], ['grain', 'Hạt nhiễu (film)', 0, 100], ['vig', 'Tối viền', 0, 100]].map(r => `<label class="ar">${r[1]} <b>${a[r[0]]}</b><input type="range" data-adj="${r[0]}" min="${r[2]}" max="${r[3]}" value="${a[r[0]]}"></label>`).join('')}</div>`;
  const hasEl = document.activeElement && side.contains(document.activeElement), keep = hasEl ? { id: document.activeElement.id, s: document.activeElement.selectionStart } : null, top = side.scrollTop; side.innerHTML = h; side.scrollTop = top;
  if (keep && keep.id) { const e = document.getElementById(keep.id); if (e) { e.focus(); if (keep.s != null && e.setSelectionRange) try { e.setSelectionRange(keep.s, keep.s); } catch { } } }
}
function artFit() { const st = $('#a-stage'); if (!st) return; ART.zoom = Math.min(1, (st.clientWidth - 24) / ART.w, (innerHeight * .72) / ART.h); artZoom(); const z = $('#a-zoom'); if (z) z.value = Math.round(ART.zoom * 100); }
function artZoom() { const w = Math.round(ART.w * ART.zoom), h = Math.round(ART.h * ART.zoom); [ART.cv, ART.ov].forEach(c => { c.style.width = w + 'px'; c.style.height = h + 'px'; }); const wr = $('#a-cvw'); if (wr) { wr.style.width = w + 'px'; wr.style.height = h + 'px'; } }
function artSetup(fmt, w, h) {
  const f = FORMATS[fmt] || { w, h }; ART.fmt = fmt; ART.w = w || f.w; ART.h = h || f.h; ART.layers = []; ART.undo = []; ART.redo = []; ART.sel = 0; ART.buf = newCanvas(ART.w, ART.h); ART.tmp = newCanvas(ART.w, ART.h);
  const bg = mkLayer('Nền', 'raster'); ART.layers.push(bg, mkLayer('Vẽ', 'raster')); ART.sel = 1;
}
function artView() {
  const ctx = window.ARTCTX; window.ARTCTX = null;
  if (ctx) { ART.title = ctx.title || ART.title; ART.artist = ctx.artist || ART.artist; if (ctx.bucket) ART.gen = ctx.bucket; ART.ctxNote = ctx.title ? `Đang làm bìa cho “${ctx.title}”` : ''; }
  else if (!ART.init && S.cur) { ART.title = S.cur.title || ''; ART.artist = S.cur.artist || ''; if (S.ins) ART.gen = S.ins.genre; }
  ART.init = true; if (!ART.started) return artStartView();
  view.innerHTML = artHTML(); ART.cv = $('#a-cv'); ART.ov = $('#a-ov'); [ART.cv, ART.ov].forEach(c => { c.width = ART.w; c.height = ART.h; }); artFit(); artBind(); artPanels();
  $('#a-ginfo').textContent = S.cur ? `Gợi ý theo bài đang nghe: “${S.cur.title}”` : 'Chọn thể loại hoặc phong cách tranh rồi bấm Tạo nền (vẽ vào lớp được chọn)';
  document.fonts && FONTS.forEach(f => document.fonts.load(`700 40px "${f[0]}"`).then(artDirty).catch(() => { })); cancelAnimationFrame(ART.raf); ART.raf = requestAnimationFrame(artLoop); artDirty();
}
function artBind() {
  const $v = s => $(s); const on = (id, ev, fn) => { const e = $v(id); if (e) e['on' + ev] = fn; };
  ART.ov.addEventListener('wheel', e => { const l = artLayer(); if (!l || l.type !== 'image' || ART.tool !== 'move') return; e.preventDefault(); touchMeta(); l.im.s = Math.max(.05, Math.min(5, l.im.s * (e.deltaY < 0 ? 1.06 : 1 / 1.06))); artPanels(); artDirty(); }, { passive: false });
  const stg = $v('#a-stage'); stg.ondragover = e => { if ([...(e.dataTransfer.types || [])].includes('Files')) { e.preventDefault(); stg.classList.add('dropping'); } }; stg.ondragleave = () => stg.classList.remove('dropping'); stg.ondrop = e => { e.preventDefault(); stg.classList.remove('dropping'); artDropFiles(e.dataTransfer.files); };
  on('#a-addimg', 'click', artImport); on('#a-new', 'click', () => { if (ART.undo.length && !confirm('Bắt đầu tranh mới? Tranh hiện tại sẽ đóng lại (hãy xuất ảnh trước nếu muốn giữ).')) return; ART.started = false; artView(); });
  ART.ov.addEventListener('pointerdown', artDown); ART.ov.addEventListener('pointermove', artMove); ART.ov.addEventListener('pointerup', artUp); ART.ov.addEventListener('pointercancel', artUp); ART.ov.addEventListener('pointerleave', () => { ART.cursor = null; artOverlay(); });
  on('#a-fmt', 'change', e => artResize(e.target.value));
  on('#a-kind', 'change', e => { ART.kind = e.target.value; artLayout(ART.layout); }); on('#a-title', 'input', e => { ART.title = e.target.value; }); on('#a-artist', 'input', e => { ART.artist = e.target.value; });
  on('#a-layout', 'change', e => { ART.layout = e.target.value; }); on('#a-lay', 'click', () => artLayout(ART.layout));
  on('#a-g', 'change', e => { ART.gen = e.target.value; }); on('#a-make', 'click', () => artGenerate(ART.gen, false)); on('#a-again', 'click', () => artGenerate(ART.gen, true));
  on('#a-undo', 'click', artUndo); on('#a-redo', 'click', artRedo); on('#a-export', 'click', artExportDialog);
  on('#a-zoom', 'input', e => { ART.zoom = e.target.value / 100; artZoom(); }); on('#a-fit', 'click', artFit);
  on('#a-tools', 'click', e => { const b = e.target.closest('[data-t]'); if (!b) return; ART.tool = b.dataset.t; $$('#a-tools button').forEach(x => x.classList.toggle('on', x === b)); ART.ov.style.cursor = ART.tool === 'move' ? 'move' : ART.tool === 'text' ? 'text' : 'crosshair'; artPanels(); artOverlay(); });
  const side = $v('#a-side'), set = (k, v) => { ART[k] = v; };
  side.oninput = e => { const t = e.target, id = t.id, l = artLayer();
    if (id === 'a-c1') ART.color = t.value; else if (id === 'a-c2') ART.color2 = t.value; else if (id === 'a-size') { ART.size = +t.value; t.previousElementSibling.textContent = t.value; } else if (id === 'a-op') { ART.opacity = t.value / 100; t.previousElementSibling.textContent = t.value + '%'; }
    else if (id === 'a-hard') { ART.hard = 1 - t.value / 100; t.previousElementSibling.textContent = t.value + '%'; } else if (id === 'a-tol') { ART.tol = +t.value; t.previousElementSibling.textContent = t.value; }
    else if (id === 'l-op') { touchMeta(); l.op = t.value / 100; t.previousElementSibling.textContent = t.value + '%'; artDirty(); }
    else if (id === 't-text' && l.t) { touchMeta(); l.t.text = t.value; if (l.name === 'Chữ') l.name = t.value.split('\n')[0].slice(0, 18) || 'Chữ'; artDirty(); }
    else if (t.dataset.im && l.im) { touchMeta(); const k = t.dataset.im; l.im[k] = k === 's' ? t.value / 100 : +t.value; if (t.previousElementSibling && t.previousElementSibling.tagName === 'B') t.previousElementSibling.textContent = k === 's' ? t.value + '%' : t.value; artDirty(); }
    else if (t.dataset.t && l.t) { touchMeta(); const k = t.dataset.t; l.t[k] = t.type === 'checkbox' ? t.checked : t.type === 'range' ? +t.value : t.value; if (t.type === 'range' && t.previousElementSibling && t.previousElementSibling.tagName === 'B') t.previousElementSibling.textContent = t.value + (k === 'rot' ? '°' : ''); artDirty(); }
    else if (t.dataset.adj && t.dataset.adj !== 'reset') { ART.adj[t.dataset.adj] = +t.value; t.previousElementSibling.textContent = t.value; artDirty(); } };
  side.onchange = e => { const t = e.target, id = t.id, l = artLayer();
    if (id === 'a-sym') ART.sym = +t.value; else if (id === 'a-mir') ART.mirror = t.checked; else if (id === 'a-shape') ART.shape = t.value; else if (id === 'a-gk') ART.grad = t.value;
    else if (id === 'l-bl') { touchMeta(); l.blend = t.value; artDirty(); } else if (id === 't-font' && l.t) { touchMeta(); l.t.font = t.value; document.fonts && document.fonts.load(`700 40px "${t.value}"`).then(artDirty); artDirty(); }
    else if (t.dataset.t && l.t && (t.tagName === 'SELECT' || t.type === 'checkbox')) { touchMeta(); l.t[t.dataset.t] = t.type === 'checkbox' ? t.checked : t.value; artDirty(); } };
  side.onclick = e => { const ib = e.target.closest('[data-imb]'); if (ib) { artImgAction(ib.dataset.imb); return; } const b = e.target.closest('[data-b]'), s = e.target.closest('[data-sw]'), ly = e.target.closest('[data-ly]'), row = e.target.closest('.ly'), ad = e.target.closest('[data-adj="reset"]');
    if (b) { ART.brush = b.dataset.b; artPanels(); } else if (s) { ART.color = s.dataset.sw; artPanels(); } else if (ad) { ART.adj = { b: 100, c: 100, s: 100, h: 0, grain: 0, vig: 0 }; artPanels(); artDirty(); }
    else if (ly) { const a = ly.dataset.ly, i = row ? +row.dataset.i : ART.sel, L = ART.layers;
      if (a === 'eye') { artHist(listAction()); L[i].vis = !L[i].vis; } else if (a === 'addr') { if (L.length >= 10) return toast('Tối đa 10 lớp'); artHist(listAction()); L.push(mkLayer('Lớp vẽ ' + (L.length + 1))); ART.sel = L.length - 1; }
      else if (a === 'addt') { artHist(listAction()); L.push(mkLayer('Chữ', 'text', { text: ART.title || 'Nhập chữ' })); ART.sel = L.length - 1; ART.tool = 'text'; $$('#a-tools button').forEach(x => x.classList.toggle('on', x.dataset.t === 'text')); }
      else if (a === 'up' && ART.sel < L.length - 1) { artHist(listAction()); [L[ART.sel], L[ART.sel + 1]] = [L[ART.sel + 1], L[ART.sel]]; ART.sel++; } else if (a === 'down' && ART.sel > 0) { artHist(listAction()); [L[ART.sel], L[ART.sel - 1]] = [L[ART.sel - 1], L[ART.sel]]; ART.sel--; }
      else if (a === 'dup') { if (L.length >= 10) return toast('Tối đa 10 lớp'); artHist(listAction()); const s = L[ART.sel], n = mkLayer(s.name + ' (bản sao)', s.type, s.t ? { ...s.t } : null); if (s.cv) n.cx.drawImage(s.cv, 0, 0); n.op = s.op; n.blend = s.blend; L.splice(ART.sel + 1, 0, n); ART.sel++; }
      else if (a === 'del') { if (L.length <= 1) return toast('Cần giữ ít nhất 1 lớp'); artHist(listAction()); L.splice(ART.sel, 1); ART.sel = Math.min(ART.sel, L.length - 1); }
      else if (a === 'img') { artImport(); return; } artDirty(); artPanels(); }
    else if (row) { ART.sel = +row.dataset.i; artPanels(); artOverlay(); } };
  side.ondblclick = e => { const n = e.target.closest('.ly-n'); if (!n) return; const l = ART.layers[+n.closest('.ly').dataset.i], v = prompt('Tên lớp', l.name); if (v && v.trim()) { touchMeta(); l.name = v.trim().slice(0, 24); artPanels(); } };
}
function artImport() { const f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*'; f.multiple = true; f.onchange = async () => { for (const file of artFile(f.files)) await artAddImage(file); }; f.click(); }
function artExportDialog() {
  const m = $('#modal'); m.classList.remove('hidden'); const f = ART.fmt === 'sq', ok = 'filter' in CanvasRenderingContext2D.prototype;
  m.innerHTML = `<div class="mbox"><h2>⬇ Xuất ảnh</h2><p class="sub">${ART.w}×${ART.h} px là kích thước vẽ gốc. Chữ và hình khối được vẽ lại nét căn ở kích thước lớn.</p>
   <label class="xl">Tên file<input id="ax-n" value="${esc(artSafe((ART.title || 'bia') + (ART.artist ? ' - ' + ART.artist : '')))}"></label>
   <div class="xl">Kích thước<div class="chips"><span class="chip on" data-sz="1">${ART.w}×${ART.h}</span><span class="chip" data-sz="2">${ART.w * 2}×${ART.h * 2}</span>${f ? '<span class="chip" data-sz="3000">3000×3000 (chuẩn bìa nhạc)</span>' : ''}</div></div>
   <div class="xl">Định dạng<div class="chips"><span class="chip on" data-ft="png">PNG (nét, nên dùng)</span><span class="chip" data-ft="jpg">JPG (nhẹ)</span></div></div>
   ${ok ? '' : '<p class="sm">Trình duyệt này không hỗ trợ bộ lọc màu khi xuất — phần “Chỉnh màu toàn ảnh” (sáng/tương phản/bão hoà) sẽ không áp dụng vào file.</p>'}<p class="sm" id="ax-s"></p><button class="btn pri" style="width:100%" id="ax-go">Xuất & tải về</button><button class="btn" style="width:100%;margin-top:8px" id="ax-x">Đóng</button></div>`;
  let sz = '1', ft = 'png'; const mark = (a, v) => $$(`[data-${a}]`).forEach(c => c.classList.toggle('on', c.dataset[a] === v));
  m.onclick = e => { const a = e.target.closest('[data-sz]'), b = e.target.closest('[data-ft]'); if (a) { sz = a.dataset.sz; mark('sz', sz); } else if (b) { ft = b.dataset.ft; mark('ft', ft); } else if (e.target === m || e.target.id === 'ax-x') m.classList.add('hidden'); };
  $('#ax-go').onclick = () => { const sc = sz === '3000' ? 3000 / ART.w : +sz, st = $('#ax-s'); st.textContent = 'Đang xuất…';
    setTimeout(() => { try { const t = newCanvas(Math.round(ART.w * sc), Math.round(ART.h * sc)); artCompose(t, sc, true); const out = newCanvas(t.width, t.height), x = out.getContext('2d'); if (ft === 'jpg') { x.fillStyle = '#000'; x.fillRect(0, 0, out.width, out.height); } const flt = artFilter(); if (flt !== 'none' && ok) x.filter = flt; x.drawImage(t, 0, 0);
      out.toBlob(b => { if (!b) { st.textContent = 'Không xuất được (ảnh quá lớn cho thiết bị). Thử kích thước nhỏ hơn.'; return; } stDownload(b, artSafe($('#ax-n').value) + (ft === 'jpg' ? '.jpg' : '.png')); st.textContent = 'Đã tải ảnh ✓'; }, ft === 'jpg' ? 'image/jpeg' : 'image/png', .95); } catch (er) { st.textContent = 'Lỗi: ' + (er.message || er); } }, 30); };
}
function artLoop() {
  if (!$('#a-cv')) return;
  if (ART.dirty) { ART.dirty = false; artCompose(ART.cv, 1, false); ART.cv.style.filter = artFilter(); artOverlay();
    for (const [id, s] of [['#a-p1', 96], ['#a-p2', 40]]) { const p = $(id); if (p) { const x = p.getContext('2d'); x.clearRect(0, 0, s, s); const k = Math.min(s / ART.w, s / ART.h); x.drawImage(ART.cv, (s - ART.w * k) / 2, (s - ART.h * k) / 2, ART.w * k, ART.h * k); p.style.filter = ART.cv.style.filter; } } }
  ART.raf = requestAnimationFrame(artLoop);
}
window.addEventListener('keydown', e => { if (!location.hash.startsWith('#/cover') || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? artRedo() : artUndo(); } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); artRedo(); }
  else if (e.key === '[') { ART.size = Math.max(1, ART.size - 4); artPanels(); } else if (e.key === ']') { ART.size = Math.min(300, ART.size + 4); artPanels(); }
  else if (e.code === 'Space') { e.stopPropagation(); } }, true);
window.addEventListener('resize', () => { if ($('#a-stage')) artFit(); });

/* ===== che do "bat dau tu anh cua ban": lop anh co the keo / phong to / xoay, ve len tren ===== */
const artFile = files => [...(files || [])].filter(f => /^image\//.test(f.type) || /\.(png|jpe?g|webp|gif|bmp|avif)$/i.test(f.name));
async function artLoadBitmap(file) {
  let b; try { b = await createImageBitmap(file); } catch { b = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = URL.createObjectURL(file); }); }
  const m = Math.max(b.width, b.height); if (m > 4096 && b.close) { const k = 4096 / m, nb = await createImageBitmap(b, { resizeWidth: Math.round(b.width * k), resizeHeight: Math.round(b.height * k), resizeQuality: 'high' }); b.close(); b = nb; } return b;
}
const fitScale = (bw, bh, W, H, mode) => mode === 'contain' ? Math.min(W / bw, H / bh) : Math.max(W / bw, H / bh);
function imgFilter(m, sc) { const f = []; if (m.b !== 100) f.push(`brightness(${m.b}%)`); if (m.c !== 100) f.push(`contrast(${m.c}%)`); if (m.sat !== 100) f.push(`saturate(${m.sat}%)`); if (m.hue) f.push(`hue-rotate(${m.hue}deg)`); if (m.blur > 0) f.push(`blur(${m.blur * sc}px)`); return f.length ? f.join(' ') : 'none'; }
function drawImageLayer(x, l, sc) {
  const m = l.im, b = l.bmp; if (!b) return; x.save(); const fl = imgFilter(m, sc); if (fl !== 'none' && 'filter' in x) x.filter = fl;
  x.translate(m.x * sc, m.y * sc); x.rotate(m.rot * Math.PI / 180); x.scale((m.flip ? -1 : 1) * m.s * sc, m.s * sc); x.drawImage(b, -b.width / 2, -b.height / 2); x.restore();
}
function imgHit(l, pt) { const m = l.im, b = l.bmp; if (!b) return false; const dx = pt.x - m.x, dy = pt.y - m.y, a = -m.rot * Math.PI / 180, lx = (dx * Math.cos(a) - dy * Math.sin(a)) / m.s, ly = (dx * Math.sin(a) + dy * Math.cos(a)) / m.s; return Math.abs(lx) <= b.width / 2 && Math.abs(ly) <= b.height / 2; }
function artPick(pt) { return [...ART.layers].reverse().find(q => q.vis && ((q.type === 'image' && imgHit(q, pt)) || (q.type === 'text' && (b => pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h)(textBox(q.t))))) || null; }
function artPaintLayer() {
  for (let i = ART.sel + 1; i < ART.layers.length; i++) if (ART.layers[i].type === 'raster') { ART.sel = i; artPanels(); return ART.layers[i]; }
  artHist(listAction()); const n = mkLayer('Vẽ', 'raster'); ART.layers.splice(ART.sel + 1, 0, n); ART.sel++; artPanels(); return n;
}
function imgFrame(o, l) { const m = l.im, b = l.bmp; if (!b) return; o.save(); o.translate(m.x, m.y); o.rotate(m.rot * Math.PI / 180); const w = b.width * m.s, h = b.height * m.s; o.setLineDash([10, 7]); o.lineWidth = 2.5; o.strokeStyle = '#00e5ff'; o.strokeRect(-w / 2, -h / 2, w, h); o.setLineDash([]); o.fillStyle = '#00e5ff'; for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) o.fillRect(sx * w / 2 - 6, sy * h / 2 - 6, 12, 12); o.restore(); }
function artImagePanel(l) {
  const m = l.im; return `<div class="ap"><h4>Ảnh</h4><label class="ar">Kích thước <b>${Math.round(m.s * 100)}%</b><input type="range" data-im="s" min="5" max="500" value="${Math.round(m.s * 100)}"></label><label class="ar">Xoay <b>${m.rot}</b><input type="range" data-im="rot" min="-180" max="180" value="${m.rot}"></label>
   <div class="ly-b"><button data-imb="cover">Phủ kín khung</button><button data-imb="contain">Vừa khung</button><button data-imb="center">Về giữa</button><button data-imb="flip">Lật ngang</button><button data-imb="ras">Chuyển thành lớp vẽ</button></div>
   ${[['b', 'Độ sáng', 20, 200], ['c', 'Tương phản', 20, 200], ['sat', 'Bão hoà', 0, 250], ['hue', 'Sắc độ', -180, 180], ['blur', 'Làm mờ', 0, 40]].map(r => `<label class="ar">${r[1]} <b>${m[r[0]]}</b><input type="range" data-im="${r[0]}" min="${r[2]}" max="${r[3]}" value="${m[r[0]]}"></label>`).join('')}
   <p class="sm">Dùng công cụ Di chuyển (✥): kéo để dời ảnh, cuộn chuột để phóng to / thu nhỏ. Cọ, chữ… sẽ vẽ lên lớp “Vẽ” nằm trên ảnh. Giữ Shift khi kéo để di chuyển lớp vẽ.</p></div>`;
}
function artImgAction(a) {
  const l = artLayer(); if (!l || l.type !== 'image') return; touchMeta(); const m = l.im, b = l.bmp;
  if (a === 'cover' || a === 'contain') { m.s = fitScale(b.width, b.height, ART.w, ART.h, a); m.x = ART.w / 2; m.y = ART.h / 2; m.rot = 0; } else if (a === 'center') { m.x = ART.w / 2; m.y = ART.h / 2; } else if (a === 'flip') m.flip = !m.flip;
  else if (a === 'ras') { artHist(listAction()); const n = mkLayer(l.name, 'raster'); drawImageLayer(n.cx, l, 1); ART.layers[ART.layers.indexOf(l)] = n; toast('Đã chuyển thành lớp vẽ (không còn kéo / phóng to được)'); }
  artPanels(); artDirty();
}
async function artAddImage(file, silent) {
  let bmp; try { bmp = await artLoadBitmap(file); } catch { toast('Không đọc được ảnh'); return; } if (ART.layers.length >= 10) { toast('Tối đa 10 lớp'); return; }
  if (!silent) artHist(listAction()); const l = mkLayer(file.name.replace(/\.[^.]+$/, '').slice(0, 20) || 'Ảnh', 'image'); l.bmp = bmp; l.im.s = Math.min(ART.w * .6 / bmp.width, ART.h * .6 / bmp.height);
  const at = Math.min(ART.layers.length, ART.sel + 1); ART.layers.splice(at, 0, l); ART.sel = at; artPanels(); artDirty();
}
async function artStartFrom(files) {
  const imgs = artFile(files); if (!imgs.length) return toast('Hãy chọn file ảnh (png, jpg, webp…)'); let bmp; try { bmp = await artLoadBitmap(imgs[0]); } catch { return toast('Không đọc được ảnh'); }
  let W, H, fmt = ART.startFmt || 'sq'; if (fmt === 'orig') { const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)); W = Math.max(300, Math.round(bmp.width * k)); H = Math.max(300, Math.round(bmp.height * k)); } else { W = FORMATS[fmt].w; H = FORMATS[fmt].h; }
  artSetup(fmt, W, H); ART.layers = [mkLayer('Nền', 'raster')]; const l = mkLayer(imgs[0].name.replace(/\.[^.]+$/, '').slice(0, 20) || 'Ảnh', 'image'); l.bmp = bmp; l.im.s = fitScale(bmp.width, bmp.height, W, H, ART.startFit || 'cover'); ART.layers.push(l, mkLayer('Vẽ', 'raster'));
  ART.sel = 2; ART.started = true; ART.undo = []; ART.redo = []; ART.tool = 'brush'; for (const f of imgs.slice(1)) await artAddImage(f, true); ART.sel = ART.layers.findIndex(q => q.name === 'Vẽ'); artView(); toast('Đã mở ảnh — dùng cọ để vẽ lên ảnh; chọn ✥ Di chuyển để kéo / phóng to ảnh');
}
function artStartBlank(gen) {
  const f = ART.startFmt === 'orig' ? 'sq' : (ART.startFmt || 'sq'); artSetup(f); const x = ART.layers[0].cx; x.fillStyle = '#121212'; x.fillRect(0, 0, ART.w, ART.h); ART.started = true; ART.sel = 1; ART.undo = []; ART.redo = []; artView();
  if (gen) { ART.sel = 0; artGenerate(ART.gen, false); ART.sel = 1; ART.undo = []; artPanels(); }
}
function artDropFiles(files) { const imgs = artFile(files); if (!imgs.length) return toast('Chỉ nhận file ảnh (png, jpg, webp…)'); if (!ART.started) artStartFrom(imgs); else imgs.forEach(f => artAddImage(f)); }
function artResize(fmt) {
  const f = FORMATS[fmt]; if (!f || (f.w === ART.w && f.h === ART.h)) return; const ow = ART.w, oh = ART.h, nw = f.w, nh = f.h, kmin = Math.min(nw / ow, nh / oh), kmax = Math.max(nw / ow, nh / oh);
  for (const l of ART.layers) {
    if (l.type === 'raster') { const c = newCanvas(nw, nh); c.getContext('2d').drawImage(l.cv, (nw - ow) / 2, (nh - oh) / 2); l.cv = c; l.cx = c.getContext('2d'); }
    else if (l.type === 'image') { const covered = l.bmp && l.bmp.width * l.im.s >= ow - 2 && l.bmp.height * l.im.s >= oh - 2; l.im.x = l.im.x / ow * nw; l.im.y = l.im.y / oh * nh; l.im.s *= covered ? kmax : kmin; }
    else { l.t.x = l.t.x / ow * nw; l.t.y = l.t.y / oh * nh; l.t.size = Math.round(l.t.size * kmin); }
  }
  ART.fmt = fmt; ART.w = nw; ART.h = nh; ART.buf = newCanvas(nw, nh); ART.tmp = newCanvas(nw, nh); [ART.cv, ART.ov].forEach(c => { c.width = nw; c.height = nh; }); ART.undo = []; ART.redo = []; artFit(); artPanels(); artDirty(); toast('Đã đổi khổ ảnh');
}
function artStartView() {
  view.innerHTML = `<div class="art-start"><div class="as-drop" id="as-drop"><div class="as-ic">🖼</div><h2>Bắt đầu từ ảnh của bạn</h2><p>Thả ảnh vào đây, bấm chọn file hoặc dán ảnh (Ctrl+V). Sau đó vẽ, thêm chữ và hiệu ứng ngay trên ảnh đó rồi xuất PNG / JPG.</p>${ART.ctxNote ? `<p class="as-note">${esc(ART.ctxNote)}</p>` : ''}<button class="btn pri" id="as-pick">Chọn ảnh từ máy</button><input type="file" id="as-file" accept="image/*" multiple hidden></div>
   <div class="as-opts"><div><h4>Khổ ảnh</h4><div class="chips" id="as-fmt">${[['sq', 'Vuông 1:1 — bìa nhạc'], ['orig', 'Theo ảnh gốc'], ['wide', 'Ngang 16:9'], ['story', 'Dọc 9:16'], ['poster', 'Poster 3:4']].map(f => `<span class="chip ${f[0] === (ART.startFmt || 'sq') ? 'on' : ''}" data-sf="${f[0]}">${f[1]}</span>`).join('')}</div></div>
   <div><h4>Cách đặt ảnh vào khung</h4><div class="chips" id="as-fit"><span class="chip ${(ART.startFit || 'cover') === 'cover' ? 'on' : ''}" data-fit="cover">Phủ kín (cắt phần thừa)</span><span class="chip ${ART.startFit === 'contain' ? 'on' : ''}" data-fit="contain">Vừa khung (giữ nguyên ảnh)</span></div></div></div>
   <div class="as-or"><span class="sm">Chưa có ảnh?</span><button class="btn" id="as-blank">Bắt đầu với khung trống</button><button class="btn" id="as-gen">✨ Tạo nền tự động theo thể loại</button></div></div>`;
  const drop = $('#as-drop'); drop.ondragover = e => { e.preventDefault(); drop.classList.add('on'); }; drop.ondragleave = () => drop.classList.remove('on'); drop.ondrop = e => { e.preventDefault(); drop.classList.remove('on'); artDropFiles(e.dataTransfer.files); };
  $('#as-pick').onclick = () => $('#as-file').click(); $('#as-file').onchange = e => artDropFiles(e.target.files);
  $('#as-fmt').onclick = e => { const c = e.target.closest('[data-sf]'); if (!c) return; ART.startFmt = c.dataset.sf; $$('#as-fmt .chip').forEach(x => x.classList.toggle('on', x === c)); };
  $('#as-fit').onclick = e => { const c = e.target.closest('[data-fit]'); if (!c) return; ART.startFit = c.dataset.fit; $$('#as-fit .chip').forEach(x => x.classList.toggle('on', x === c)); };
  $('#as-blank').onclick = () => artStartBlank(false); $('#as-gen').onclick = () => artStartBlank(true);
}
window.addEventListener('paste', e => { if (!location.hash.startsWith('#/cover')) return; const fs = artFile(e.clipboardData && e.clipboardData.files); if (fs.length) { e.preventDefault(); artDropFiles(fs); } });
window.addEventListener('beforeunload', e => { if (ART.started && ART.undo.length) { e.preventDefault(); e.returnValue = ''; } });

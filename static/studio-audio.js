/* SoundWave Studio - nhap file am thanh / MIDI, trinh chinh sua (cat, fade, tempo, cao do, bo loc), clip tren Playlist */
const AED = { sel: null, s: null, e: null, cur: 0, zoom: 1, off: 0, src: null, t0: 0, from: 0, to: 0, drag: null, W: 0, raf: 0 };
const fmtT = s => { s = Math.max(0, s); const m = Math.floor(s / 60); return `${m}:${(s - m * 60).toFixed(1).padStart(4, '0')}`; };
/* ---- IndexedDB: giu file da nhap qua cac lan mo trinh duyet ---- */
const IDB = {
  db: null,
  open() { return this.db ? Promise.resolve(this.db) : new Promise((res, rej) => { const r = indexedDB.open('sw_studio', 1); r.onupgradeneeded = () => r.result.createObjectStore('audio', { keyPath: 'id' }); r.onsuccess = () => res(this.db = r.result); r.onerror = () => rej(r.error); }); },
  async tx(mode, fn) { const db = await this.open(); return new Promise((res, rej) => { const t = db.transaction('audio', mode), rq = fn(t.objectStore('audio')); t.oncomplete = () => res(rq && rq.result); t.onerror = () => rej(t.error); }); },
  put(rec) { return this.tx('readwrite', s => s.put(rec)); }, all() { return this.tx('readonly', s => s.getAll()); }, del(id) { return this.tx('readwrite', s => s.delete(id)); },
};
const aFromBuf = b => ({ sr: b.sampleRate, ch: Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i).slice()) });
function makeBuf(a) { const b = stEnsure().createBuffer(a.ch.length, aLen(a), a.sr); a.ch.forEach((x, i) => b.copyToChannel(x, i)); return b; }
const _pt = {};
function audPersist(f) { clearTimeout(_pt[f.id]); _pt[f.id] = setTimeout(async () => { try { await IDB.put({ id: f.id, name: f.name, wav: await wavBlob(f.buf, true).arrayBuffer() }); } catch { } }, 800); }
let _loaded = false;
async function audLoadAll() {
  if (_loaded) return; _loaded = true;
  try { const recs = await IDB.all(), c = stEnsure(); for (const r of recs) { if (AUD[r.id]) continue; try { const buf = await c.decodeAudioData(r.wav.slice(0)); AUD[r.id] = { id: r.id, name: r.name, a: aFromBuf(buf), buf, hist: [] }; } catch { } } } catch { }
  if ($('#pl-lane')) stPlaylist(); if (STU.low === 'audio' && $('#ae-list')) { aedList(); aedMain(); } if (STU.low === 'mixer') stLow();
}
async function stImportFiles(files) {
  let last = null, midi = null;
  for (const f of files) {
    const n = f.name.toLowerCase();
    try {
      if (/\.(mid|midi)$/.test(n)) {
        const P = STU.proj, m = parseMidi(await f.arrayBuffer()), empty = !P.channels.some(c => c.pats.some(a => a.some(v => v && (v.p || v > 0))));
        const info = midiToProject(m, P); if (!info.added) { toast('File MIDI không có nốt nào'); continue; }
        if (empty) { P.playlist = Array.from({ length: Math.max(8, Math.min(16, info.blocks)) }, (_, i) => i < info.blocks ? i + 1 : 0); P.bpm = Math.max(40, Math.min(220, info.bpm)); P.name = f.name.replace(/\.[^.]+$/, '').slice(0, 40); }
        else if (confirm(`Dùng BPM ${info.bpm} của file MIDI cho dự án? (hiện tại ${P.bpm})`)) P.bpm = Math.max(40, Math.min(220, info.bpm));
        P.curPat = 0; STU.sel = P.channels.length - info.added; midi = info; stAuto();
      } else if (/\.(json|swproj)$/.test(n)) { const j = stFix(JSON.parse(await f.text())); if (!j) throw new Error('File dự án không hợp lệ'); stStop(); STU.proj = j; STU.sel = 0; stAuto(); stView(true); toast('Đã mở dự án'); return; }
      else {
        if (f.size > 150e6) { toast(`“${f.name}” quá lớn (>150 MB)`); continue; }
        toast('Đang đọc ' + f.name + '…'); const c = stEnsure(), buf = await c.decodeAudioData((await f.arrayBuffer()).slice(0));
        if (buf.duration > 1500) { toast(`“${f.name}” dài quá 25 phút, hãy cắt ngắn trước`); continue; }
        const id = 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); AUD[id] = { id, name: f.name.replace(/\.[^.]+$/, '').slice(0, 40), a: aFromBuf(buf), buf, hist: [] }; audPersist(AUD[id]); last = id;
      }
    } catch (e) { toast(`Không nhập được “${f.name}”: ${e.message || 'định dạng không hỗ trợ'}`); }
  }
  if (midi) { stView(true); toast(`Đã nhập ${midi.added} kênh từ MIDI (${midi.blocks} khối)${midi.cut ? ' — chỉ lấy ' + NPAT * 2 + ' ô nhịp đầu' : ''}${midi.skipped ? ' — bỏ ' + midi.skipped + ' kênh vì đủ 14 kênh' : ''}`); }
  if (last) { AED.sel = last; AED.s = AED.e = null; AED.zoom = 1; AED.off = 0; STU.low = 'audio'; stLow(); stPlaylist(); toast('Đã nhập file — chỉnh sửa ở tab Audio'); }
}

/* ---- giao dien trinh chinh sua ---- */
function aedMount() {
  $('#st-lowtools').innerHTML = ''; $('#low').innerHTML = `<div class="ae"><div class="ae-list" id="ae-list"></div><div class="ae-main" id="ae-main"></div></div>`; aedList(); aedMain(); audLoadAll();
  const root = $('.ae');
  root.addEventListener('click', e => {
    if (e.target.closest('#ae-imp')) return $('#st-impf').click();
    const x = e.target.closest('[data-fx]'); if (x) { e.stopPropagation(); const id = x.dataset.fx; if (!confirm(`Xoá file “${AUD[id].name}”? Các clip dùng file này sẽ bị gỡ.`)) return; aedStop(); delete AUD[id]; IDB.del(id).catch(() => { }); STU.proj.clips = (STU.proj.clips || []).filter(k => k.file !== id); STU.proj.channels.forEach(c => { if (c.file === id) c.file = null; }); if (AED.sel === id) AED.sel = null; stAuto(); stPlaylist(); aedList(); aedMain(); return; }
    const f = e.target.closest('[data-f]'); if (f) { aedStop(); AED.sel = f.dataset.f; AED.s = AED.e = null; AED.zoom = 1; AED.off = 0; AED.cur = 0; aedList(); aedMain(); return; }
    const z = e.target.closest('[data-z]'); if (z) { const d = z.dataset.z; AED.zoom = d === '0' ? 1 : Math.max(1, Math.min(64, AED.zoom * (d === '+' ? 2 : .5))); aedDraw(); return; }
    const o = e.target.closest('[data-op]'); if (o) aedOp(o.dataset.op);
  });
}
function aedList() {
  const l = $('#ae-list'); if (!l) return; const files = Object.values(AUD);
  l.innerHTML = `<button class="btn pri sm" id="ae-imp">📥 Nhập file</button>` + (files.length ? files.map(f => `<div class="ae-f ${f.id === AED.sel ? 'on' : ''}" data-f="${f.id}"><div><b>${esc(f.name)}</b><span>${fmtT(f.buf.duration)} · ${f.buf.numberOfChannels === 2 ? 'stereo' : 'mono'}</span></div><button data-fx="${f.id}" title="Xoá file">✕</button></div>`).join('') : '<p class="sm">Chưa có file. Nhập mp3 / wav / m4a / ogg hoặc kéo thả file vào Studio. File MIDI (.mid) sẽ được chuyển thành nốt trong Channel Rack & Piano Roll.</p>');
}
function aedMain() {
  const m = $('#ae-main'); if (!m) return; const f = AUD[AED.sel];
  if (!f) { m.innerHTML = '<div class="notice" style="margin:14px;background:var(--bg3)">Chọn một file ở bên trái để chỉnh sửa: cắt, xoá, fade, chuẩn hoá, đổi tempo / cao độ, bộ lọc, dò BPM, rồi thêm vào Playlist hoặc xuất file.</div>'; return; }
  const g = (t, body) => `<div class="ae-g"><b>${t}</b><div>${body}</div></div>`, B = (op, t, c) => `<button class="btn sm ${c || ''}" data-op="${op}">${t}</button>`;
  m.innerHTML = `<div class="ae-bar"><button class="btn sm pri" data-op="play">▶ Nghe</button><button class="btn sm" data-op="stop">■</button><span class="sm" id="ae-time">0:00.0 / ${fmtT(f.buf.duration)}</span><span class="sm" id="ae-sel">Kéo trên sóng để chọn vùng</span><span class="ae-z"><button data-z="-">−</button><button data-z="+">＋</button><button data-z="0">Vừa</button></span></div>
   <div class="ae-wave"><canvas id="ae-cv"></canvas><div id="ae-ph"></div></div>
   <div class="ae-ops">${g('Cắt ghép', B('trim', '✂ Giữ vùng chọn') + B('del', '🗑 Xoá vùng chọn') + B('sil', '🔇 Im lặng') + B('rep', '⟳ Nhân bản') + B('rev', '⇄ Đảo ngược'))}
   ${g('Âm lượng', B('fin', 'Fade in') + B('fout', 'Fade out') + B('norm', 'Chuẩn hoá') + `<label>±<input id="ae-db" type="number" value="3" min="-24" max="24"> dB</label>` + B('gain', 'Áp dụng'))}
   ${g('Tempo & cao độ', `<label>Tempo <input id="ae-tempo" type="number" value="100" min="50" max="200">%</label>${B('tempo', 'Đổi tempo (giữ cao độ)')}<label>Cao độ <input id="ae-semi" type="number" value="0" min="-12" max="12"> bán cung</label>${B('pitch', 'Đổi cao độ (giữ tempo)')}<label>Tốc độ băng <input id="ae-spd" type="number" value="100" min="50" max="200">%</label>${B('speed', 'Áp dụng')}`)}
   ${g('BPM', `<span class="ae-bpm" id="ae-bpm">—</span>${B('bpm', 'Dò BPM')}<label>BPM gốc <input id="ae-ob" type="number" min="40" max="220" placeholder="vd 100"></label>${B('match', 'Khớp BPM dự án (' + STU.proj.bpm + ')')}`)}
   ${g('Bộ lọc', B('bass', 'Tăng bass') + B('treble', 'Tăng treble') + B('hpf', 'Lọc ồn thấp') + B('lpf', 'Làm ấm / mờ'))}
   ${g('Khác', B('undo', '↶ Hoàn tác') + B('rename', 'Đổi tên'))}
   ${g('Dùng trong dự án', B('clip', '＋ Thêm vào Playlist', 'pri') + B('smp', '＋ Kênh Sample') + B('exp-wav', '⬇ WAV') + B('exp-mp3', '⬇ MP3'))}</div>
   <p class="sm" style="padding:0 12px 10px">Các thao tác áp dụng cho vùng đang chọn; nếu không chọn vùng thì áp dụng cho cả file. Tempo / cao độ dùng thuật toán WSOLA nên âm thanh có thể hơi “lạ” khi đổi quá nhiều.</p>`;
  const cv = $('#ae-cv'); cv.addEventListener('pointerdown', aedDown); cv.addEventListener('pointermove', aedMove); cv.addEventListener('pointerup', aedUp); cv.addEventListener('pointercancel', aedUp);
  cv.addEventListener('wheel', e => { e.preventDefault(); const dur = aLen(f.a) / f.a.sr; if (e.ctrlKey || e.metaKey) { AED.zoom = Math.max(1, Math.min(64, AED.zoom * (e.deltaY < 0 ? 1.4 : 1 / 1.4))); } else AED.off += e.deltaY / AED.W * (dur / AED.zoom); aedDraw(); }, { passive: false });
  aedDraw(); cancelAnimationFrame(AED.raf); AED.raf = requestAnimationFrame(aedLoop);
}
const aedDur = () => { const f = AUD[AED.sel]; return f ? aLen(f.a) / f.a.sr : 0; };
function aedDraw() {
  const cv = $('#ae-cv'), f = AUD[AED.sel]; if (!cv || !f) return; const a = f.a, dpr = Math.min(devicePixelRatio || 1, 2), W = Math.max(300, cv.parentElement.clientWidth), H = 150;
  if (cv.width !== W * dpr) { cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; } AED.W = W;
  const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.fillStyle = '#0c0c12'; x.fillRect(0, 0, W, H);
  const dur = aLen(a) / a.sr, span = dur / AED.zoom; AED.off = Math.max(0, Math.min(AED.off, Math.max(0, dur - span)));
  x.fillStyle = '#ffffff14'; x.fillRect(0, H / 2, W, 1);
  const tick = [.1, .2, .5, 1, 2, 5, 10, 15, 30, 60, 120].find(t => t / span * W > 60) || 120; x.fillStyle = '#ffffff10'; x.font = '10px system-ui'; for (let t = Math.ceil(AED.off / tick) * tick; t < AED.off + span; t += tick) { const px = (t - AED.off) / span * W; x.fillRect(px, 0, 1, H); x.fillStyle = '#ffffff66'; x.fillText(fmtT(t), px + 3, 11); x.fillStyle = '#ffffff10'; }
  if (AED.s != null) { const x1 = (AED.s - AED.off) / span * W, x2 = (AED.e - AED.off) / span * W; x.fillStyle = '#4dd0e133'; x.fillRect(x1, 0, x2 - x1, H); x.fillStyle = '#4dd0e1'; x.fillRect(x1, 0, 2, H); x.fillRect(x2 - 2, 0, 2, H); }
  const spp = span * a.sr / W, step = Math.max(1, Math.floor(spp / 160)); x.fillStyle = '#4dd0e1';
  for (let px = 0; px < W; px++) { const i0 = Math.floor(AED.off * a.sr + px * spp), i1 = Math.min(aLen(a), Math.floor(i0 + spp)); let mn = 0, mx = 0; for (const c of a.ch) for (let i = i0; i < i1; i += step) { const v = c[i]; if (v < mn) mn = v; if (v > mx) mx = v; } x.fillRect(px, H / 2 - mx * H / 2 * .95, 1, Math.max(1, (mx - mn) * H / 2 * .95)); }
  const sl = $('#ae-sel'); if (sl) sl.textContent = AED.s != null ? `Vùng chọn: ${fmtT(AED.s)} → ${fmtT(AED.e)} (${(AED.e - AED.s).toFixed(2)} s)` : 'Kéo trên sóng để chọn vùng';
}
function aedLoop() {
  if (!$('#ae-cv')) return; const f = AUD[AED.sel], ph = $('#ae-ph'), tm = $('#ae-time');
  if (f && ph) { const dur = aedDur(), span = dur / AED.zoom; let pos = AED.cur; if (AED.src && STU.ctx) pos = Math.min(AED.to, AED.from + STU.ctx.currentTime - AED.t0); ph.style.left = ((pos - AED.off) / span * AED.W) + 'px'; ph.style.display = pos >= AED.off && pos <= AED.off + span ? 'block' : 'none'; if (tm) tm.textContent = `${fmtT(pos)} / ${fmtT(dur)}`; }
  AED.raf = requestAnimationFrame(aedLoop);
}
const aedT = e => { const cv = $('#ae-cv'), r = cv.getBoundingClientRect(), span = aedDur() / AED.zoom; return Math.max(0, Math.min(aedDur(), AED.off + (e.clientX - r.left) / r.width * span)); };
function aedDown(e) {
  e.target.setPointerCapture(e.pointerId); const t = aedT(e), tol = 7 / AED.W * (aedDur() / AED.zoom);
  if (AED.s != null && Math.abs(t - AED.s) < tol) AED.drag = 'l'; else if (AED.s != null && Math.abs(t - AED.e) < tol) AED.drag = 'r'; else { AED.drag = 'n'; AED.a0 = t; AED.s = AED.e = t; }
}
function aedMove(e) { if (!AED.drag) return; const t = aedT(e); if (AED.drag === 'n') { AED.s = Math.min(AED.a0, t); AED.e = Math.max(AED.a0, t); } else if (AED.drag === 'l') AED.s = Math.min(t, AED.e); else AED.e = Math.max(t, AED.s); aedDraw(); }
function aedUp(e) { if (!AED.drag) return; if (AED.drag === 'n' && AED.e - AED.s < .02) { AED.cur = AED.s; AED.s = AED.e = null; } AED.drag = null; aedDraw(); }
function aedStop() { if (AED.src) { try { AED.src.stop(); } catch { } AED.src = null; } }
function aedPlay() {
  const f = AUD[AED.sel]; if (!f) return; aedStop(); if (STU.playing) stStop(); if (typeof SWX !== 'undefined' && S.cur && !SWX.paused()) SWX.pause();
  const c = stEnsure(); if (c.state === 'suspended') c.resume(); const from = AED.s != null ? AED.s : AED.cur || 0, to = AED.s != null ? AED.e : f.buf.duration, src = c.createBufferSource(); src.buffer = f.buf; src.connect(c.destination); src.start(0, from, Math.max(.05, to - from));
  AED.src = src; AED.t0 = c.currentTime; AED.from = from; AED.to = to; src.onended = () => { if (AED.src === src) AED.src = null; };
}
async function aFilterRegion(a, s, e, type, freq, gain) {
  const seg = aSlice(a, s, e), n = aLen(seg), oc = new OfflineAudioContext(seg.ch.length, n, seg.sr), b = oc.createBuffer(seg.ch.length, n, seg.sr); seg.ch.forEach((c, i) => b.copyToChannel(c, i));
  const src = oc.createBufferSource(), fl = oc.createBiquadFilter(); src.buffer = b; fl.type = type; fl.frequency.value = freq; fl.gain.value = gain || 0; fl.Q.value = .7; src.connect(fl); fl.connect(oc.destination); src.start(); const out = await oc.startRendering();
  const r = aClone(a); r.ch.forEach((c, i) => c.set(out.getChannelData(i), s)); return r;
}
const aApply = (a, s, e, fn) => aConcat(aSlice(a, 0, s), fn(aSlice(a, s, e)), aSlice(a, e, aLen(a)));
async function aedOp(op) {
  const f = AUD[AED.sel]; if (!f) return; const a = f.a, n = aLen(a), has = AED.s != null && AED.e - AED.s > .01, s = has ? Math.max(0, Math.round(AED.s * a.sr)) : 0, e = has ? Math.min(n, Math.round(AED.e * a.sr)) : n, num = id => +$('#' + id).value;
  if (op === 'play') return aedPlay(); if (op === 'stop') { aedStop(); return; }
  if (op === 'bpm') { toast('Đang dò BPM…'); await new Promise(r => setTimeout(r, 20)); const b = detectBPM(a); $('#ae-bpm').textContent = b + ' BPM'; $('#ae-ob').value = Math.round(b * 10) / 10; return; }
  if (op === 'undo') { if (!f.hist.length) return toast('Không còn gì để hoàn tác'); f.a = f.hist.pop(); f.buf = makeBuf(f.a); AED.s = AED.e = null; return aedAfter(f); }
  if (op === 'rename') { const v = prompt('Tên file', f.name); if (v && v.trim()) { f.name = v.trim().slice(0, 40); audPersist(f); aedList(); stPlaylist(); } return; }
  if (op === 'clip') { const P = STU.proj; P.clips = P.clips || []; P.clips.push({ id: 'k' + Date.now().toString(36), file: f.id, start: 0, gain: 1, fi: 0, fo: 0 }); stAuto(); stPlaylist(); return toast('Đã thêm vào Playlist (làn Audio) — kéo để đặt vị trí'); }
  if (op === 'smp') { if (STU.proj.channels.length >= 14) return toast('Tối đa 14 kênh'); const c = mkChan('sample', f.name.slice(0, 14), { vol: .8 }); c.file = f.id; STU.proj.channels.push(c); STU.sel = STU.proj.channels.length - 1; stAuto(); stRack(); return toast('Đã tạo kênh Sample — bấm các ô trong Channel Rack để chạy file theo nhịp'); }
  if (op === 'exp-wav' || op === 'exp-mp3') { const seg = makeBuf(aSlice(a, s, e)); try { if (op === 'exp-mp3') { toast('Đang mã hoá MP3…'); stDownload(await mp3Blob(seg), stSafe(f.name) + '.mp3'); } else stDownload(wavBlob(seg), stSafe(f.name) + '.wav'); } catch (er) { stDownload(wavBlob(seg), stSafe(f.name) + '.wav'); toast((er.message || 'Lỗi MP3') + ' — đã xuất WAV'); } return; }
  const needSel = ['trim', 'del', 'sil']; if (needSel.includes(op) && !has) return toast('Hãy kéo chọn một vùng trên sóng nhạc trước');
  toast('Đang xử lý…'); await new Promise(r => setTimeout(r, 20)); let next = null;
  try {
    if (op === 'trim') next = aSlice(a, s, e); else if (op === 'del') next = aDelete(a, s, e); else if (op === 'sil') next = aSilence(a, s, e);
    else if (op === 'rep') { const k = Math.max(1, Math.min(16, +prompt('Nhân bản thêm mấy lần?', '2') || 0)); if (!k) return; next = aRepeat(a, s, e, k); }
    else if (op === 'rev') next = aReverse(a, s, e); else if (op === 'fin') next = aFade(a, s, e, 'in'); else if (op === 'fout') next = aFade(a, s, e, 'out'); else if (op === 'norm') next = aNormalize(a, s, e);
    else if (op === 'gain') next = aGain(a, s, e, Math.pow(10, num('ae-db') / 20));
    else if (op === 'tempo') { const p = num('ae-tempo'); if (p < 50 || p > 200 || p === 100) return toast('Nhập tempo từ 50% đến 200% (khác 100)'); next = aApply(a, s, e, x => aStretch(x, 100 / p)); }
    else if (op === 'pitch') { const k = Math.round(num('ae-semi')); if (!k) return toast('Nhập số bán cung khác 0'); next = aApply(a, s, e, x => aPitch(x, k)); }
    else if (op === 'speed') { const p = num('ae-spd'); if (p < 50 || p > 200 || p === 100) return toast('Nhập tốc độ từ 50% đến 200% (khác 100)'); next = aApply(a, s, e, x => aResample(x, p / 100)); }
    else if (op === 'match') { const ob = num('ae-ob'); if (!ob) return toast('Nhập BPM gốc hoặc bấm “Dò BPM” trước'); const k = ob / STU.proj.bpm; if (Math.abs(k - 1) < .005) return toast('BPM đã khớp'); if (k < .5 || k > 2) return toast('Chênh lệch BPM quá lớn (>2 lần)'); next = aApply(a, s, e, x => aStretch(x, k)); }
    else if (op === 'bass') next = await aFilterRegion(a, s, e, 'lowshelf', 120, 6); else if (op === 'treble') next = await aFilterRegion(a, s, e, 'highshelf', 6000, 5);
    else if (op === 'hpf') next = await aFilterRegion(a, s, e, 'highpass', 80, 0); else if (op === 'lpf') next = await aFilterRegion(a, s, e, 'lowpass', 4500, 0);
  } catch (er) { return toast('Lỗi xử lý: ' + (er.message || er)); }
  if (!next) return; f.hist.push(f.a); if (f.hist.length > 12) f.hist.shift(); f.a = next; f.buf = makeBuf(next); if (['trim', 'del', 'rep', 'tempo', 'pitch', 'speed', 'match'].includes(op)) { AED.s = AED.e = null; AED.cur = 0; } aedAfter(f);
}
function aedAfter(f) { audPersist(f); aedList(); AED.zoom = Math.max(1, AED.zoom); aedDraw(); stPlaylist(); const t = $('#ae-time'); if (t) t.textContent = `0:00.0 / ${fmtT(f.buf.duration)}`; toast('Đã áp dụng'); }

/* ---- clip tren Playlist ---- */
function stClipDown(e) {
  const k = e.target.closest('.pl-clip'); if (!k || e.button === 2) return; const P = STU.proj, cl = P.clips[+k.dataset.k], lane = $('#pl-lane'), total = P.playlist.length * STEPS, W = lane.clientWidth, x0 = e.clientX, s0 = cl.start;
  k.setPointerCapture(e.pointerId); const mv = ev => { const s = Math.max(0, Math.round((s0 + (ev.clientX - x0) / W * total) / (ev.shiftKey ? 1 : 4)) * (ev.shiftKey ? 1 : 4)); cl.start = s; k.style.left = s / total * 100 + '%'; };
  const up = () => { k.removeEventListener('pointermove', mv); k.removeEventListener('pointerup', up); stAuto(); }; k.addEventListener('pointermove', mv); k.addEventListener('pointerup', up);
}
function stClipMenu(i, x, y) {
  const P = STU.proj, cl = P.clips[i], num = (q, v, lo, hi) => { const r = prompt(q, v); if (r == null) return null; const n = parseFloat(r); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : null; };
  popMenu(x, y, [{ ic: '🔊', t: `Âm lượng clip (${Math.round(cl.gain * 100)}%)…`, fn: () => { const v = num('Âm lượng (%)', Math.round(cl.gain * 100), 0, 200); if (v != null) { cl.gain = v / 100; stAuto(); } } },
    { ic: '↗', t: `Fade in (${cl.fi || 0}s)…`, fn: () => { const v = num('Fade in (giây)', cl.fi || 0, 0, 30); if (v != null) { cl.fi = v; stAuto(); } } },
    { ic: '↘', t: `Fade out (${cl.fo || 0}s)…`, fn: () => { const v = num('Fade out (giây)', cl.fo || 0, 0, 30); if (v != null) { cl.fo = v; stAuto(); } } },
    { ic: '✂', t: 'Mở trong trình chỉnh sửa', fn: () => { AED.sel = cl.file; STU.low = 'audio'; stLow(); } }, '-',
    { ic: '🗑', t: 'Xoá clip', danger: true, fn: () => { P.clips.splice(i, 1); stAuto(); stPlaylist(); } }]);
}

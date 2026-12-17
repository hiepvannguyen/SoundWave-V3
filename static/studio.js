/* SoundWave Studio - phat nhac, luu / mo, tao beat theo chu de, xuat file (giao dien nam o studio-fl.js) */
const STU = { proj: null, ctx: null, g: null, playing: false, mode: 'song', gs: 0, start: 0, nextT: 0, hist: [], hi: -1, metro: false, rec: false, keys: false, timer: 0, q: [], cur: null, sel: 0, low: 'roll', rollLen: 2, raf: 0, saveT: 0, seed: 0, drag: null };
const SK = 'sw_studio_v1', CH_H = 14, KEYS_W = 52;
const stCh = () => STU.proj.channels[STU.sel] || STU.proj.channels[0];
const stNote = p => NOTE_NAMES[p % 12] + (Math.floor(p / 12) - 1);
const stMs = () => 60 / STU.proj.bpm / 4;
function stDownload(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
const stSafe = s => (s || 'soundwave').replace(/[\\/:*?"<>|]+/g, '').trim().slice(0, 60) || 'soundwave';

/* ---- luu / mo ---- */
function stLoad() { try { const j = JSON.parse(localStorage.getItem(SK) || 'null'); return stFix(j); } catch { return null; } }
function stFix(j) {
  if (!j || !Array.isArray(j.channels) || !j.channels.length) return null;
  j.bpm = Math.max(40, Math.min(220, +j.bpm || 120)); j.swing = +j.swing || 0; j.master = j.master ?? .85; j.key = j.key | 0; j.scale = SCALES[j.scale] ? j.scale : 'minor'; j.curPat = Math.max(0, Math.min(NPAT - 1, j.curPat | 0));
  j.clips = Array.isArray(j.clips) ? j.clips.filter(k => k && k.file).map(k => ({ id: k.id || 'k' + Math.random().toString(36).slice(2, 8), file: k.file, tr: Math.max(0, Math.min(NTRK - 1, k.tr ?? -1)), old: k.tr == null, start: Math.max(0, +k.start || 0), gain: k.gain ?? 1, fi: +k.fi || 0, fo: +k.fo || 0 })) : [];
  j.audio = Object.assign({ vol: .9, pan: 0, rev: 0, dly: 0, mute: false, solo: false }, j.audio || {});
  j.channels = j.channels.slice(0, MAXCH).filter(c => c && (DRUM_INST.includes(c.inst) || SYN_INST.includes(c.inst))).map(c => {
    const f = mkChan(c.inst, c.name, c); Object.assign(f, { id: c.id || f.id, mute: !!c.mute, solo: !!c.solo, color: c.color || f.color, preset: Object.assign(f.preset, c.preset || {}), file: c.file });
    if (Array.isArray(c.pats)) c.pats.slice(0, NPAT).forEach((a, i) => { f.pats[i] = f.kind === 'drum' ? Array.from({ length: STEPS }, (_, k) => +a[k] || 0) : (Array.isArray(a) ? a.filter(n => n && n.p >= 0 && n.p < 128 && n.s >= 0 && n.s < STEPS).map(n => ({ s: n.s | 0, l: Math.max(1, Math.min(STEPS - (n.s | 0), n.l | 0 || 1)), p: n.p | 0, v: n.v || .8 })) : []); });
    return f;
  });
  if (!j.channels.length) return null;
  if (!Array.isArray(j.arr)) j.arr = arrFrom(j, (Array.isArray(j.playlist) ? j.playlist : [1]).slice(0, 16).map(x => Math.max(0, Math.min(8, x | 0))), true); // du an cu: moi o 2 nhip -> clip tung kenh
  else { const ids = new Set(j.channels.map(c => c.id)); j.arr = j.arr.filter(k => k && k.pat >= 0 && k.pat < NPAT && k.s >= 0 && k.len > 0 && (!k.ch || ids.has(k.ch))).map(k => { const o = { tr: Math.max(0, Math.min(NTRK - 1, k.tr | 0)), s: k.s | 0, len: k.len | 0, pat: k.pat | 0 }; if (k.ch) o.ch = k.ch; if (k.off) o.off = (k.off | 0) % STEPS; return o; }); }
  delete j.playlist; j.trk = Array.isArray(j.trk) ? j.trk : []; const free = Math.min(NTRK - 1, Math.max(-1, ...j.arr.map(k => k.tr)) + 1); j.clips.forEach(k => { if (k.old) k.tr = free; delete k.old; });
  return j;
}
function stAuto() { clearTimeout(STU.saveT); STU.saveT = setTimeout(() => { try { localStorage.setItem(SK, JSON.stringify(STU.proj)); } catch { } stSnap(); }, 400); }
function stSnap() { const s = JSON.stringify(STU.proj); if (STU.hist[STU.hi] === s) return; STU.hist = STU.hist.slice(Math.max(0, STU.hi - 58), STU.hi + 1); STU.hist.push(s); STU.hi = STU.hist.length - 1; stUndoUI(); }
function stUndo(d) { stSnap(); const s = STU.hist[STU.hi + d]; if (!s) return toast(d < 0 ? 'Không còn gì để hoàn tác' : 'Không còn gì để làm lại'); clearTimeout(STU.saveT); STU.hi += d; STU.proj = stFix(JSON.parse(s)); STU.hist[STU.hi] = JSON.stringify(STU.proj); try { localStorage.setItem(SK, STU.hist[STU.hi]); } catch { } stMix(); stView(true); }

/* ---- am thanh ---- */
function stEnsure() {
  if (!STU.ctx) { const AC = window.AudioContext || window.webkitAudioContext; STU.ctx = new AC(); STU.g = buildGraph(STU.ctx, STU.proj, true); }
  applyMix(STU.ctx, STU.g, STU.proj); if (STU.ctx.state === 'suspended') STU.ctx.resume(); return STU.ctx;
}
const stMix = () => { if (STU.ctx) applyMix(STU.ctx, STU.g, STU.proj); };
function stPreview(ch, p) { const c = stEnsure(), out = chanNode(c, STU.g, ch).in; if (ch.kind === 'drum') DR[ch.inst](c, out, c.currentTime + .005, 1); else SYN[ch.inst](c, out, c.currentTime + .005, .35, p, .8, ch.preset); }
function stSched() {
  const c = STU.ctx, p = STU.proj, sd = stMs();
  while (STU.nextT < c.currentTime + .14) {
    const len = STU.mode === 'pattern' ? STEPS : songLen(p), gs = STU.gs % len;
    if (STU.mode === 'pattern') fireStep(c, STU.g, p, p.curPat, gs, STU.nextT); else { fireArr(c, STU.g, p, gs, STU.nextT); fireClips(c, STU.g, p, gs, STU.nextT, sd); }
    if (STU.metro && gs % 4 === 0) { const o = c.createOscillator(); o.frequency.value = gs % 16 ? 1000 : 1600; nodeChain(o, decay(c, c.destination, STU.nextT, .22, .05)); o.start(STU.nextT); o.stop(STU.nextT + .06); }
    STU.q.push({ t: STU.nextT, gs }); STU.gs = gs + 1; STU.nextT += sd;
  }
}
function stPlay() {
  if (STU.mode === 'song' && !STU.proj.arr.length && !STU.proj.clips.length) { toast('Playlist đang trống — bấm vào lưới Playlist để đặt clip, hoặc chuyển sang chế độ PAT'); return; }
  if (typeof SWX !== 'undefined' && S.cur && !SWX.paused()) SWX.pause();
  const c = stEnsure(); STU.playing = true; STU.gs = STU.start % (STU.mode === 'pattern' ? STEPS : songLen(STU.proj)); STU.q = []; STU.cur = null; STU.nextT = c.currentTime + .06;
  clearInterval(STU.timer); STU.timer = setInterval(stSched, 25); stSched(); stTransportUI();
}
function stPause() { const at = STU.cur ? STU.cur.gs : 0; stStop(); STU.start = at; stHead(at); }
function stStop() {
  clearInterval(STU.timer); const was = STU.playing; STU.start = 0; STU.playing = false; STU.q = []; STU.cur = null;
  if (STU.ctx && was) { const old = STU.g, c = STU.ctx; old.master.gain.cancelScheduledValues(0); old.master.gain.setTargetAtTime(0, c.currentTime, .015); setTimeout(() => { try { old.master.disconnect(); } catch { } }, 400); STU.g = buildGraph(c, STU.proj, true); applyMix(c, STU.g, STU.proj); }
  stTransportUI(); stHead(0);
}
function stTransportUI() { const b = $('#st-play'); if (b) { b.textContent = STU.playing ? '⏸' : '▶'; b.classList.toggle('on', STU.playing); } }

/* ---- tao beat theo chu de ---- */
function stThemeSeed() { return (S.cur ? S.cur.key : 'manual') + '#' + STU.seed; }
function stGenerate(bucket, mood, regen) {
  stStop(); const name = S.cur && !regen ? `Beat theo “${S.cur.title}”` : (STU.proj && STU.proj.theme ? STU.proj.name : 'Beat mới');
  const keepName = regen && STU.proj ? STU.proj.name : name; STU.proj = genProject(bucket, mood, stThemeSeed(), keepName); STU.sel = Math.max(0, STU.proj.channels.findIndex(c => c.inst === 'lead')); STU.low = 'roll'; stAuto(); stView(true);
  toast(`Đã tạo beat ${GENRE_OPTS.find(g => g[0] === bucket)[1]} · ${STU.proj.bpm} BPM`);
}
function stBannerHTML() {
  const t = S.cur, ins = S.ins, th = STU.proj.theme, gv = (th && th.bucket) || (ins && ins.genre) || 'pop', mv = (th && th.mood) || (ins && ins.mood) || 'chill';
  const info = t ? `Đang nghe <b>“${esc(t.title)}”</b> — ${esc(t.artist)}${ins ? ` · thể loại <b>${esc(ins.genre_label)}</b> · tâm trạng <b>${esc((MOOD_OPTS.find(m => m[0] === ins.mood) || [0, ins.mood])[1])}</b>` : ''}` : 'Chưa nghe bài nào — chọn thể loại và tâm trạng để tạo beat khởi đầu.';
  return `<div class="st-ti"><b>🎵 Làm nhạc theo chủ đề</b><span>${info}</span><small>Beat được tạo mới theo thể loại & tâm trạng, không sao chép bài gốc.</small></div>
   <div class="st-trow"><select id="st-g">${GENRE_OPTS.map(g => `<option value="${g[0]}" ${g[0] === gv ? 'selected' : ''}>${g[1]}</option>`).join('')}</select>
   <select id="st-m">${MOOD_OPTS.map(m => `<option value="${m[0]}" ${m[0] === mv ? 'selected' : ''}>${m[1]}</option>`).join('')}</select>
   <button class="btn pri sm" id="st-gen">✨ Tạo beat theo chủ đề</button><button class="btn sm" id="st-regen" title="Cùng chủ đề, giai điệu & nhịp khác">🎲 Biến tấu</button><button class="btn sm" id="st-cover">🎨 Làm bìa cho bài này</button></div>`;
}

/* ---- su kien ---- */
function stBindBanner() {
  $('#st-gen').onclick = () => { if (STU.proj.channels.some(c => c.pats.some(a => a.some(v => v && (v.p || v > 0)))) && !confirm('Thay dự án hiện tại bằng beat mới theo chủ đề?')) return; STU.seed = 0; stGenerate($('#st-g').value, $('#st-m').value); };
  $('#st-regen').onclick = () => { STU.seed++; stGenerate($('#st-g').value, $('#st-m').value, true); };
  $('#st-cover').onclick = () => { window.ARTCTX = { title: STU.proj.name, artist: (S.user && S.user.name) || '', bucket: (STU.proj.theme && STU.proj.theme.bucket) || (S.ins && S.ins.genre) || 'pop', mood: (STU.proj.theme && STU.proj.theme.mood) || (S.ins && S.ins.mood) || 'chill' }; location.hash = '#/cover'; };
}
/* ---- them kenh / xuat file ---- */
function stAddDialog() {
  const m = $('#modal'); m.classList.remove('hidden');
  m.innerHTML = `<div class="mbox"><h2>Thêm kênh</h2><p class="sub">Chọn nhạc cụ</p><div class="chips">${[...DRUM_INST, ...SYN_INST].map(i => `<span class="chip" data-add="${i}">${INST_LABEL[i]}</span>`).join('')}</div><button class="btn" style="width:100%;margin-top:14px" id="ad-x">Đóng</button></div>`;
  m.onclick = e => { const a = e.target.closest('[data-add]'); if (a) { if (STU.proj.channels.length >= MAXCH) return toast(`Tối đa ${MAXCH} kênh`); const nc = mkChan(a.dataset.add, null, { vol: .75 }); if (nc.inst === 'sample') { nc.file = (AED && AED.sel) || Object.keys(AUD)[0]; if (!nc.file) toast('Hãy nhập file âm thanh (📥 Nhập file) rồi chọn file cho kênh Sample ở tab Mixer'); } STU.proj.channels.push(nc); STU.sel = STU.proj.channels.length - 1; m.classList.add('hidden'); stRack(); stLow(); stMix(); stAuto(); } else if (e.target === m || e.target.id === 'ad-x') m.classList.add('hidden'); };
}
function stExportDialog() {
  const m = $('#modal'), P = STU.proj; m.classList.remove('hidden');
  m.innerHTML = `<div class="mbox"><h2>⬇ Xuất file nhạc</h2><p class="sub">Dùng cho bài của bạn, không dính bản quyền bài gốc.</p>
   <label class="xl">Tên file<input id="ex-n" value="${esc(stSafe(P.name))}"></label>
   <div class="xl">Phạm vi<div class="chips"><span class="chip on" data-sc="song">Cả bài (Playlist)</span><span class="chip" data-sc="pattern">Pattern ${P.curPat + 1} × 4 lần</span></div></div>
   <div class="xl">Định dạng<div class="chips"><span class="chip on" data-fm="wav">WAV (chất lượng cao)</span><span class="chip" data-fm="mp3">MP3 192k</span><span class="chip" data-fm="mid">MIDI (mở bằng FL Studio…)</span></div></div>
   <label class="sm" style="display:flex;gap:8px;margin:8px 0"><input type="checkbox" id="ex-off"> Lưu thêm một bản MP3 vào thư viện Nghe offline</label>
   <p class="sm" id="ex-s"></p><button class="btn pri" style="width:100%" id="ex-go">Xuất & tải về</button><button class="btn" style="width:100%;margin-top:8px" id="ex-x">Đóng</button></div>`;
  let sc = 'song', fm = 'wav'; const sel = (a, v) => $$(`[data-${a}]`, m).forEach(c => c.classList.toggle('on', c.dataset[a] === v));
  m.onclick = e => { const a = e.target.closest('[data-sc]'), b = e.target.closest('[data-fm]'); if (a) { sc = a.dataset.sc; sel('sc', sc); } else if (b) { fm = b.dataset.fm; sel('fm', fm); } else if (e.target === m || e.target.id === 'ex-x') m.classList.add('hidden'); };
  $('#ex-go').onclick = async () => {
    const st = $('#ex-s'), go = $('#ex-go'), name = stSafe($('#ex-n').value);
    if (sc === 'song' && !P.arr.length && !P.clips.length) { st.textContent = 'Playlist đang trống — đặt clip vào Playlist hoặc chọn “Pattern × 4”.'; return; }
    go.disabled = true; stStop();
    try {
      if (fm === 'mid') { stDownload(midiBlob(P, sc, 4), name + '.mid'); st.textContent = 'Đã tải file MIDI ✓'; }
      else { st.textContent = 'Đang render âm thanh…'; await new Promise(r => setTimeout(r, 30)); const buf = await renderProject(P, sc, 4, 2.5);
        if ($('#ex-off').checked) { let b; try { b = await mp3Blob(buf); } catch { b = wavBlob(buf); } await offAddBlob(b, P.name, (S.user && S.user.name) || 'Tôi', buf.duration); toast('Đã thêm vào Nghe offline'); }
        if (fm === 'mp3') { st.textContent = 'Đang mã hoá MP3…'; try { stDownload(await mp3Blob(buf), name + '.mp3'); st.textContent = 'Đã tải file MP3 ✓'; } catch (er) { stDownload(wavBlob(buf), name + '.wav'); st.textContent = er.message + ' — đã xuất WAV thay thế ✓'; } }
        else { stDownload(wavBlob(buf), name + '.wav'); st.textContent = 'Đã tải file WAV ✓'; } }
    } catch (er) { st.textContent = 'Lỗi xuất file: ' + (er.message || er); }
    go.disabled = false;
  };
}

window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#/studio') && STU.playing) stStop(); });
window.addEventListener('keydown', e => { if (!location.hash.startsWith('#/studio') || e.code !== 'Space' || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; e.preventDefault(); e.stopPropagation(); STU.playing ? stPause() : stPlay(); }, true);

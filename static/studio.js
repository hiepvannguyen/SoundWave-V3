/* SoundWave Studio - giao dien kieu FL Studio: Channel Rack, Piano Roll, Playlist, Mixer, xuat file */
const STU = { proj: null, ctx: null, g: null, playing: false, mode: 'song', gs: 0, nextT: 0, timer: 0, q: [], cur: null, sel: 0, low: 'roll', rollLen: 2, raf: 0, saveT: 0, seed: 0, drag: null };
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
  j.playlist = Array.isArray(j.playlist) && j.playlist.length ? j.playlist.slice(0, 16).map(x => Math.max(0, Math.min(NPAT, x | 0))) : [1, 0, 0, 0, 0, 0, 0, 0];
  j.clips = Array.isArray(j.clips) ? j.clips.filter(k => k && k.file).map(k => ({ id: k.id || 'k' + Math.random().toString(36).slice(2, 8), file: k.file, start: Math.max(0, +k.start || 0), gain: k.gain ?? 1, fi: +k.fi || 0, fo: +k.fo || 0 })) : [];
  j.audio = Object.assign({ vol: .9, pan: 0, rev: 0, dly: 0, mute: false, solo: false }, j.audio || {});
  j.channels = j.channels.slice(0, 14).filter(c => c && (DRUM_INST.includes(c.inst) || SYN_INST.includes(c.inst))).map(c => {
    const f = mkChan(c.inst, c.name, c); Object.assign(f, { id: c.id || f.id, mute: !!c.mute, solo: !!c.solo, color: c.color || f.color, preset: Object.assign(f.preset, c.preset || {}), file: c.file });
    if (Array.isArray(c.pats)) c.pats.slice(0, NPAT).forEach((a, i) => { f.pats[i] = f.kind === 'drum' ? Array.from({ length: STEPS }, (_, k) => +a[k] || 0) : (Array.isArray(a) ? a.filter(n => n && n.p >= 0 && n.p < 128 && n.s >= 0 && n.s < STEPS).map(n => ({ s: n.s | 0, l: Math.max(1, Math.min(STEPS - (n.s | 0), n.l | 0 || 1)), p: n.p | 0, v: n.v || .8 })) : []); });
    return f;
  });
  return j.channels.length ? j : null;
}
function stAuto() { clearTimeout(STU.saveT); STU.saveT = setTimeout(() => { try { localStorage.setItem(SK, JSON.stringify(STU.proj)); } catch { } }, 500); }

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
    const gs = STU.gs, st = gs % STEPS; let pat;
    if (STU.mode === 'pattern') pat = p.curPat; else pat = p.playlist[Math.floor(gs / STEPS) % p.playlist.length] - 1;
    if (pat >= 0) fireStep(c, STU.g, p, pat, st, STU.nextT);
    if (STU.mode === 'song' && p.clips && p.clips.length) fireClips(c, STU.g, p, gs % (p.playlist.length * STEPS), STU.nextT, sd);
    STU.q.push({ t: STU.nextT, gs, pat }); STU.gs++; STU.nextT += sd;
  }
}
function stPlay() {
  if (STU.mode === 'song' && STU.proj.playlist.every(x => !x) && !(STU.proj.clips || []).length) { toast('Playlist đang trống — bấm vào các ô để xếp pattern, hoặc chuyển sang chế độ PAT'); return; }
  if (typeof SWX !== 'undefined' && S.cur && !SWX.paused()) SWX.pause();
  const c = stEnsure(); STU.playing = true; STU.gs = 0; STU.q = []; STU.cur = null; STU.nextT = c.currentTime + .06;
  clearInterval(STU.timer); STU.timer = setInterval(stSched, 25); stSched(); stTransportUI();
}
function stStop() {
  clearInterval(STU.timer); const was = STU.playing; STU.playing = false; STU.q = []; STU.cur = null;
  if (STU.ctx && was) { const old = STU.g, c = STU.ctx; old.master.gain.cancelScheduledValues(0); old.master.gain.setTargetAtTime(0, c.currentTime, .015); setTimeout(() => { try { old.master.disconnect(); } catch { } }, 400); STU.g = buildGraph(c, STU.proj, true); applyMix(c, STU.g, STU.proj); }
  stTransportUI(); stHead(null);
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

/* ---- giao dien ---- */
function stHTML() {
  const p = STU.proj;
  return `<div class="stu"><div class="st-bar">
   <input id="st-name" class="st-name" value="${esc(p.name)}" maxlength="60" title="Tên bài">
   <div class="st-tr"><button id="st-play" class="st-play" title="Phát / tạm dừng (Space)">▶</button><button id="st-stop" title="Dừng">■</button></div>
   <div class="seg" id="st-mode"><button data-m="pattern" class="${STU.mode === 'pattern' ? 'on' : ''}">PAT</button><button data-m="song" class="${STU.mode === 'song' ? 'on' : ''}">SONG</button></div>
   <label class="st-f">BPM<input id="st-bpm" type="number" min="40" max="220" value="${p.bpm}"></label>
   <label class="st-f">Swing<input id="st-swing" type="range" min="0" max="30" value="${Math.round(p.swing * 100)}"></label>
   <label class="st-f">Giọng<select id="st-key">${NOTE_NAMES.map((n, i) => `<option value="${i}" ${i === p.key ? 'selected' : ''}>${n}</option>`).join('')}</select><select id="st-scale">${Object.keys(SCALES).map(k => `<option value="${k}" ${k === p.scale ? 'selected' : ''}>${SCALE_LABEL[k]}</option>`).join('')}</select></label>
   <div class="st-pats" id="st-pats">${Array.from({ length: NPAT }, (_, i) => `<button data-p="${i}" class="${i === p.curPat ? 'on' : ''}">${i + 1}</button>`).join('')}</div>
   <label class="st-f">Master<input id="st-master" type="range" min="0" max="100" value="${Math.round(p.master * 100)}"></label><div class="st-meter"><i id="st-meter"></i></div>
   <div class="st-files"><button class="btn sm" id="st-new">Mới</button><button class="btn sm" id="st-save">💾 Lưu</button><button class="btn sm" id="st-open">📂 Mở dự án</button><button class="btn sm" id="st-imp" title="Nhập file âm thanh (mp3, wav, m4a…) để chỉnh sửa, hoặc file MIDI">📥 Nhập file</button><button class="btn pri sm" id="st-export">⬇ Xuất file</button><input type="file" id="st-file" accept=".json,application/json" hidden><input type="file" id="st-impf" multiple accept="audio/*,.mid,.midi,.json" hidden></div></div>
   <div class="st-theme" id="st-banner">${stBannerHTML()}</div>
   <p class="sm st-hint">Gợi ý: Studio dùng tốt nhất trên màn hình lớn. Bấm ô vuông trong Channel Rack để đặt nhịp, chọn kênh Bass/Lead/Chords để vẽ nốt trong Piano Roll.</p>
   <div class="st-grid"><section class="win"><header><b>Channel Rack</b><span><button class="btn sm" id="st-addch">＋ Thêm kênh</button></span></header><div id="rack" class="rack"></div></section>
   <section class="win"><header><b>Playlist</b><span class="sm">Mỗi ô = 2 ô nhịp · bấm để chọn pattern</span></header><div id="plist" class="plist"></div></section>
   <section class="win wide"><header><div class="tabs" id="st-low"><button data-w="roll" class="${STU.low === 'roll' ? 'on' : ''}">🎹 Piano Roll</button><button data-w="mixer" class="${STU.low === 'mixer' ? 'on' : ''}">🎚 Mixer</button><button data-w="audio" class="${STU.low === 'audio' ? 'on' : ''}">🎙 Audio</button></div><span id="st-lowtools"></span></header><div id="low"></div></section></div></div>`;
}
function stView(keep) {
  if (!STU.proj) STU.proj = stLoad() || (S.cur && S.ins ? genProject(S.ins.genre, S.ins.mood, S.cur.key, `Beat theo “${S.cur.title}”`) : blankProject());
  STU.sel = Math.max(0, Math.min(STU.sel, STU.proj.channels.length - 1)); view.innerHTML = stHTML(); stBind(); stRack(); stPlaylist(); stLow(); if (typeof audLoadAll === 'function') audLoadAll();
  cancelAnimationFrame(STU.raf); STU.raf = requestAnimationFrame(stLoop); stTransportUI();
  if (!keep && S.cur && !S.ins && typeof getInsight === 'function') getInsight(S.cur).then(i => { S.ins = i; const b = $('#st-banner'); if (b) { b.innerHTML = stBannerHTML(); stBindBanner(); } }).catch(() => { });
}
function stRack() {
  const p = STU.proj, wrap = $('#rack'); if (!wrap) return;
  wrap.innerHTML = p.channels.map((ch, i) => { const arr = ch.pats[p.curPat], on = new Map(); if (ch.kind === 'synth') arr.forEach(n => { on.set(n.s, 1); for (let k = 1; k < n.l; k++) if (!on.has(n.s + k)) on.set(n.s + k, .45); });
    return `<div class="cr ${i === STU.sel ? 'sel' : ''}" data-i="${i}" style="--c:${ch.color}"><button class="led ${ch.mute ? '' : 'on'}" data-act="mute" title="Bật/tắt kênh"></button>
     <button class="cr-name" data-act="sel" title="Chọn kênh">${esc(ch.name)}</button><button class="cr-s ${ch.solo ? 'on' : ''}" data-act="solo" title="Solo">S</button>
     <input class="mini" type="range" min="0" max="100" value="${Math.round(ch.vol * 100)}" data-act="vol" title="Âm lượng"><input class="mini" type="range" min="-100" max="100" value="${Math.round(ch.pan * 100)}" data-act="pan" title="Pan trái/phải">
     <div class="steps">${Array.from({ length: STEPS }, (_, s) => { const v = ch.kind === 'drum' ? arr[s] : (on.get(s) || 0); return `<i class="st ${v ? 'on' : ''} ${(s >> 2) % 2 ? 'alt' : ''} ${ch.kind}" data-s="${s}" style="${v ? `opacity:${.45 + .55 * Math.min(1, v)}` : ''}"></i>`; }).join('')}</div></div>`; }).join('');
}
function stPlaylist() {
  const p = STU.proj, el = $('#plist'); if (!el) return;
  el.innerHTML = `<div class="pl-row">${p.playlist.map((v, i) => `<div class="pl-s ${v ? 'p' + v : ''}" data-i="${i}"><small>Ô ${i * 2 + 1}–${i * 2 + 2}</small><b>${v ? 'Pattern ' + v : '—'}</b></div>`).join('')}<div class="pl-ph" id="pl-ph"></div></div>
   <div class="pl-lane" id="pl-lane">${stClipsHTML()}</div><p class="sm" style="margin-top:6px">Audio: kéo clip để di chuyển · chuột phải: âm lượng / fade / xoá · bấm đúp: chỉnh sửa. Nhập file ở nút “📥 Nhập file”.</p>
   <div class="pl-ctl"><button class="btn sm" data-pl="-">− Bớt ô</button><button class="btn sm" data-pl="+">＋ Thêm ô</button><button class="btn sm" data-pl="x">Xoá playlist</button></div>`;
}
function stLow() {
  const low = $('#low'); if (!low) return; $$('#st-low button').forEach(b => b.classList.toggle('on', b.dataset.w === STU.low));
  if (STU.low === 'audio') { aedMount(); return; }
  if (STU.low === 'mixer') { $('#st-lowtools').innerHTML = ''; low.innerHTML = stMixerHTML(); return; }
  const ch = stCh(), tools = $('#st-lowtools');
  if (ch.kind === 'drum') { tools.innerHTML = ''; low.innerHTML = `<div class="notice" style="background:var(--bg3);margin:12px">Kênh <b>${esc(ch.name)}</b> là kênh trống — đặt nhịp bằng các ô trong Channel Rack. Chọn kênh <b>Bass / Lead / Chords</b> để vẽ nốt nhạc ở đây.</div>`; return; }
  tools.innerHTML = `<span class="sm">Kênh: <b style="color:${ch.color}">${esc(ch.name)}</b></span><label class="sm">Độ dài<select id="rl-len">${[1, 2, 4, 8].map(n => `<option value="${n}" ${n === STU.rollLen ? 'selected' : ''}>${n}/16</option>`).join('')}</select></label>
   <button class="btn sm" data-rl="rand">🎲 Ngẫu nhiên</button><button class="btn sm" data-rl="up">8↑</button><button class="btn sm" data-rl="down">8↓</button><button class="btn sm" data-rl="clear">Xoá</button>`;
  low.innerHTML = `<div class="rl-wrap" id="rl-wrap"><canvas id="rl-k" class="rl-k"></canvas><div class="rl-gw"><canvas id="rl-g" class="rl-g"></canvas><div class="rl-ph" id="rl-ph"></div></div></div>`; stRoll(true);
}
function stRollGeom() { const ch = stCh(), [lo, hi] = RANGE[ch.inst], wrap = $('#rl-wrap'), avail = (wrap ? wrap.clientWidth : 700) - KEYS_W; return { lo, hi, rows: hi - lo + 1, cw: Math.max(18, Math.floor(avail / STEPS)) }; }
function stRoll(first) {
  const k = $('#rl-k'), g = $('#rl-g'); if (!k || !g) return; const ch = stCh(), p = STU.proj, { lo, hi, rows, cw } = stRollGeom(), dpr = Math.min(devicePixelRatio || 1, 2);
  const W = cw * STEPS, H = rows * CH_H, sc = SCALES[p.scale];
  for (const [cv, w] of [[k, KEYS_W], [g, W]]) { cv.width = w * dpr; cv.height = H * dpr; cv.style.width = w + 'px'; cv.style.height = H + 'px'; cv.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0); }
  const x = g.getContext('2d'), kx = k.getContext('2d'); x.clearRect(0, 0, W, H);
  for (let r = 0; r < rows; r++) { const pitch = hi - r, pc = ((pitch - p.key) % 12 + 12) % 12, black = [1, 3, 6, 8, 10].includes(pitch % 12), ins = sc.includes(pc), y = r * CH_H;
    x.fillStyle = pc === 0 && ins ? '#2f2a3d' : ins ? (black ? '#202030' : '#262638') : (black ? '#12121a' : '#171722'); x.fillRect(0, y, W, CH_H);
    x.fillStyle = '#0006'; x.fillRect(0, y + CH_H - 1, W, 1);
    kx.fillStyle = black ? '#15151d' : '#e8e8f0'; kx.fillRect(0, y, KEYS_W, CH_H); kx.fillStyle = black ? '#0008' : '#0003'; kx.fillRect(0, y + CH_H - 1, KEYS_W, 1);
    if (pitch % 12 === 0) { kx.fillStyle = '#222'; kx.font = '10px system-ui'; kx.fillText(stNote(pitch), 6, y + 11); } }
  for (let s = 0; s <= STEPS; s++) { x.fillStyle = s % 16 === 0 ? '#ffffff40' : s % 4 === 0 ? '#ffffff22' : '#ffffff0d'; x.fillRect(s * cw, 0, 1, H); }
  x.fillStyle = ch.color; for (const n of ch.pats[p.curPat]) { const nx = n.s * cw + 1, ny = (hi - n.p) * CH_H + 1; x.globalAlpha = .55 + .45 * (n.v || .8); x.beginPath(); x.roundRect ? x.roundRect(nx, ny, n.l * cw - 2, CH_H - 2, 3) : x.rect(nx, ny, n.l * cw - 2, CH_H - 2); x.fill(); }
  x.globalAlpha = 1;
  if (first) { const wrap = $('#rl-wrap'), ns = ch.pats[p.curPat]; const avg = ns.length ? ns.reduce((a, n) => a + n.p, 0) / ns.length : (lo + hi) / 2; wrap.scrollTop = Math.max(0, (hi - avg) * CH_H - wrap.clientHeight / 2); }
}
function stClipsHTML() {
  const p = STU.proj, total = p.playlist.length * STEPS, sd = stMs();
  return (p.clips || []).map((k, i) => { const f = AUD[k.file]; if (!f || !f.buf) return ''; const w = Math.min(100 - k.start / total * 100, f.buf.duration / sd / total * 100); return `<div class="pl-clip" data-k="${i}" style="left:${k.start / total * 100}%;width:${Math.max(1.5, w)}%" title="${esc(f.name)}"><span>${esc(f.name)}</span></div>`; }).join('');
}
function stMixerHTML() {
  const p = STU.proj, strip = (ch, i) => `<div class="mx" data-i="${i}" style="--c:${ch.color}"><div class="mx-n">${esc(ch.name)}</div><div class="mx-b"><button class="${ch.mute ? 'on' : ''}" data-act="mute">M</button><button class="${ch.solo ? 'on' : ''}" data-act="solo">S</button></div>
   <input class="vfader" type="range" min="0" max="100" value="${Math.round(ch.vol * 100)}" data-act="vol" orient="vertical">
   <label>Pan<input type="range" min="-100" max="100" value="${Math.round(ch.pan * 100)}" data-act="pan"></label><label>Reverb<input type="range" min="0" max="100" value="${Math.round(ch.rev * 100)}" data-act="rev"></label><label>Delay<input type="range" min="0" max="100" value="${Math.round(ch.dly * 100)}" data-act="dly"></label>
   ${ch.inst === 'sample' ? `<select data-act="file">${Object.values(AUD).map(f => `<option value="${f.id}" ${ch.file === f.id ? 'selected' : ''}>${esc(f.name.slice(0, 16))}</option>`).join('') || '<option>(chưa có file)</option>'}</select><label>Cao độ (bán cung)<input type="number" data-act="semi" min="-24" max="24" value="${Math.round(12 * Math.log2((ch.preset && ch.preset.rate) || 1))}" style="width:100%"></label>` : ''}
   ${ch.kind === 'synth' ? `<select data-act="wave">${['sine', 'triangle', 'square', 'sawtooth'].map(w => `<option ${ch.preset.wave === w ? 'selected' : ''}>${w}</option>`).join('')}</select><label>Filter<input type="range" min="200" max="8000" value="${ch.preset.cut || 1600}" data-act="cut"></label>` : ''}
   <button class="mx-del" data-act="del" title="Xoá kênh">🗑</button></div>`;
  const au = audioCh(p), aStrip = `<div class="mx" data-i="a" style="--c:#4dd0e1"><div class="mx-n">Audio (clip)</div><div class="mx-b"><button class="${au.mute ? 'on' : ''}" data-act="mute">M</button><button class="${au.solo ? 'on' : ''}" data-act="solo">S</button></div>
   <input class="vfader" type="range" min="0" max="100" value="${Math.round(au.vol * 100)}" data-act="vol" orient="vertical"><label>Pan<input type="range" min="-100" max="100" value="${Math.round(au.pan * 100)}" data-act="pan"></label><label>Reverb<input type="range" min="0" max="100" value="${Math.round(au.rev * 100)}" data-act="rev"></label><label>Delay<input type="range" min="0" max="100" value="${Math.round(au.dly * 100)}" data-act="dly"></label></div>`;
  return `<div class="mixer">${p.channels.map(strip).join('')}${aStrip}</div>`;
}

/* ---- su kien ---- */
function stBindBanner() {
  $('#st-gen').onclick = () => { if (STU.proj.channels.some(c => c.pats.some(a => a.some(v => v && (v.p || v > 0)))) && !confirm('Thay dự án hiện tại bằng beat mới theo chủ đề?')) return; STU.seed = 0; stGenerate($('#st-g').value, $('#st-m').value); };
  $('#st-regen').onclick = () => { STU.seed++; stGenerate($('#st-g').value, $('#st-m').value, true); };
  $('#st-cover').onclick = () => { window.ARTCTX = { title: STU.proj.name, artist: (S.user && S.user.name) || '', bucket: (STU.proj.theme && STU.proj.theme.bucket) || (S.ins && S.ins.genre) || 'pop', mood: (STU.proj.theme && STU.proj.theme.mood) || (S.ins && S.ins.mood) || 'chill' }; location.hash = '#/cover'; };
}
function stBind() {
  const P = STU.proj, $v = id => $(id);
  $v('#st-play').onclick = () => STU.playing ? stStop() : stPlay(); $v('#st-stop').onclick = stStop;
  $v('#st-mode').onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; STU.mode = b.dataset.m; $$('#st-mode button').forEach(x => x.classList.toggle('on', x === b)); if (STU.playing) { stStop(); stPlay(); } };
  $v('#st-name').oninput = e => { P.name = e.target.value; stAuto(); };
  $v('#st-bpm').onchange = e => { P.bpm = Math.max(40, Math.min(220, +e.target.value || 120)); e.target.value = P.bpm; stMix(); stAuto(); };
  $v('#st-swing').oninput = e => { P.swing = e.target.value / 100; stAuto(); };
  $v('#st-key').onchange = e => { P.key = +e.target.value; stRoll(); stAuto(); }; $v('#st-scale').onchange = e => { P.scale = e.target.value; stRoll(); stAuto(); };
  $v('#st-master').oninput = e => { P.master = e.target.value / 100; stMix(); stAuto(); };
  $v('#st-pats').onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; P.curPat = +b.dataset.p; $$('#st-pats button').forEach(x => x.classList.toggle('on', x === b)); stRack(); stLow(); stAuto(); };
  $v('#st-new').onclick = () => { if (!confirm('Tạo dự án trống mới? Dự án hiện tại sẽ được thay thế (hãy bấm Lưu nếu muốn giữ).')) return; stStop(); STU.proj = blankProject(); STU.sel = 4; stAuto(); stView(true); };
  $v('#st-save').onclick = () => stDownload(new Blob([JSON.stringify(P)], { type: 'application/json' }), stSafe(P.name) + '.swproj.json');
  $v('#st-open').onclick = () => $v('#st-file').click();
  $v('#st-file').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const j = stFix(JSON.parse(await f.text())); if (!j) throw 0; stStop(); STU.proj = j; STU.sel = 0; stAuto(); stView(true); toast('Đã mở dự án'); } catch { toast('File dự án không hợp lệ'); } e.target.value = ''; };
  $v('#st-imp').onclick = () => $v('#st-impf').click(); $v('#st-impf').onchange = async e => { await stImportFiles([...e.target.files]); e.target.value = ''; };
  const stu = $('.stu'); stu.addEventListener('dragover', e => { if ([...(e.dataTransfer.types || [])].includes('Files')) { e.preventDefault(); stu.classList.add('dropping'); } }); stu.addEventListener('dragleave', e => { if (e.target === stu) stu.classList.remove('dropping'); }); stu.addEventListener('drop', async e => { if (!(e.dataTransfer.files || []).length) return; e.preventDefault(); stu.classList.remove('dropping'); await stImportFiles([...e.dataTransfer.files]); });
  $v('#st-export').onclick = stExportDialog; $v('#st-addch').onclick = stAddDialog; stBindBanner();
  $v('#st-low').onclick = e => { const b = e.target.closest('[data-w]'); if (!b) return; STU.low = b.dataset.w; stLow(); };
  /* channel rack */
  const rack = $v('#rack');
  rack.onclick = e => { const row = e.target.closest('.cr'); if (!row) return; const i = +row.dataset.i, ch = P.channels[i], st = e.target.closest('[data-s]'), act = e.target.closest('[data-act]');
    if (st) { const s = +st.dataset.s; if (ch.kind === 'drum') { const a = ch.pats[P.curPat]; a[s] = (a[s] && !e.shiftKey) ? 0 : (e.shiftKey ? .55 : 1); if (a[s]) stPreview(ch); stAuto(); st.className = 'st ' + (a[s] ? 'on ' : '') + ((s >> 2) % 2 ? 'alt ' : '') + 'drum'; st.style.opacity = a[s] ? .45 + .55 * a[s] : ''; } else { STU.sel = i; STU.low = 'roll'; stRack(); stLow(); } return; }
    if (!act) return; const a = act.dataset.act;
    if (a === 'mute') { ch.mute = !ch.mute; act.classList.toggle('on', !ch.mute); stMix(); stAuto(); } else if (a === 'solo') { ch.solo = !ch.solo; act.classList.toggle('on', ch.solo); stMix(); stAuto(); }
    else if (a === 'sel') { STU.sel = i; $$('#rack .cr').forEach(r => r.classList.toggle('sel', +r.dataset.i === i)); if (STU.low === 'roll') stLow(); if (ch.kind === 'drum') stPreview(ch); else stPreview(ch, 60 + P.key); }
  };
  rack.oninput = e => { const row = e.target.closest('.cr'), a = e.target.dataset.act; if (!row || !a) return; const ch = P.channels[+row.dataset.i]; if (a === 'vol') ch.vol = e.target.value / 100; else if (a === 'pan') ch.pan = e.target.value / 100; stMix(); stAuto(); };
  rack.ondblclick = e => { const n = e.target.closest('.cr-name'); if (!n) return; const ch = P.channels[+n.closest('.cr').dataset.i], v = prompt('Đổi tên kênh', ch.name); if (v && v.trim()) { ch.name = v.trim().slice(0, 20); stRack(); stAuto(); } };
  /* playlist */
  $v('#plist').onclick = e => { const s = e.target.closest('.pl-s'), c = e.target.closest('[data-pl]');
    if (s) { const i = +s.dataset.i; P.playlist[i] = (P.playlist[i] + 1) % (NPAT + 1); stPlaylist(); stAuto(); }
    else if (c) { const a = c.dataset.pl; if (a === '+' && P.playlist.length < 16) P.playlist.push(0); else if (a === '-' && P.playlist.length > 2) P.playlist.pop(); else if (a === 'x') P.playlist.fill(0); stPlaylist(); stAuto(); } };
  $v('#plist').addEventListener('pointerdown', stClipDown); $v('#plist').addEventListener('dblclick', e => { const k = e.target.closest('.pl-clip'); if (!k) return; AED.sel = P.clips[+k.dataset.k].file; STU.low = 'audio'; stLow(); });
  $v('#plist').addEventListener('contextmenu', e => { const k = e.target.closest('.pl-clip'); if (!k) return; e.preventDefault(); stClipMenu(+k.dataset.k, e.clientX, e.clientY); });
  $v('#plist').oncontextmenu = e => { const s = e.target.closest('.pl-s'); if (!s) return; e.preventDefault(); P.playlist[+s.dataset.i] = 0; stPlaylist(); stAuto(); };
  /* low window: mixer + roll */
  const low = $v('#low');
  low.oninput = e => { const mx = e.target.closest('.mx'); if (!mx) return; const ch = mx.dataset.i === 'a' ? audioCh(P) : P.channels[+mx.dataset.i], a = e.target.dataset.act, v = e.target.value;
    if (a === 'vol') ch.vol = v / 100; else if (a === 'pan') ch.pan = v / 100; else if (a === 'rev') ch.rev = v / 100; else if (a === 'dly') ch.dly = v / 100; else if (a === 'cut') ch.preset.cut = +v; else if (a === 'wave') ch.preset.wave = v; else if (a === 'file') ch.file = v; else if (a === 'semi') ch.preset.rate = Math.pow(2, (+v || 0) / 12); stMix(); stAuto(); };
  low.onclick = e => { const b = e.target.closest('[data-act]'), mx = e.target.closest('.mx'); if (!b || !mx) return; const isA = mx.dataset.i === 'a', i = +mx.dataset.i, ch = isA ? audioCh(P) : P.channels[i];
    if (b.dataset.act === 'mute') ch.mute = !ch.mute; else if (b.dataset.act === 'solo') ch.solo = !ch.solo;
    else if (b.dataset.act === 'del' && !isA) { if (P.channels.length <= 1) return toast('Cần giữ ít nhất 1 kênh'); if (!confirm(`Xoá kênh “${ch.name}”?`)) return; P.channels.splice(i, 1); STU.sel = Math.min(STU.sel, P.channels.length - 1); stRack(); }
    else return; low.innerHTML = stMixerHTML(); stMix(); stRack(); stAuto(); };
  $v('#st-lowtools').onclick = e => { const b = e.target.closest('[data-rl]'); if (!b) return; const ch = stCh(), arr = ch.pats[P.curPat], [lo, hi] = RANGE[ch.inst], a = b.dataset.rl;
    if (a === 'clear') ch.pats[P.curPat] = []; else if (a === 'rand') ch.pats[P.curPat] = randomMelody(P, ch, Math.random()); else { const d = a === 'up' ? 12 : -12; arr.forEach(n => { if (n.p + d >= lo && n.p + d <= hi) n.p += d; }); }
    stRoll(); stRack(); stAuto(); };
  $v('#st-lowtools').onchange = e => { if (e.target.id === 'rl-len') STU.rollLen = +e.target.value; };
  low.addEventListener('pointerdown', stRollDown); low.addEventListener('pointermove', stRollMove); low.addEventListener('pointerup', stRollUp); low.addEventListener('pointercancel', stRollUp); low.addEventListener('contextmenu', e => { if (e.target.id === 'rl-g') e.preventDefault(); });
}
function stCell(e) { const g = $('#rl-g'), r = g.getBoundingClientRect(), { hi, cw, rows } = stRollGeom(); return { s: Math.max(0, Math.min(STEPS - 1, Math.floor((e.clientX - r.left) / cw))), p: hi - Math.max(0, Math.min(rows - 1, Math.floor((e.clientY - r.top) / CH_H))) }; }
function stRollDown(e) {
  if (e.target.id === 'rl-k') { const k = e.target.getBoundingClientRect(), { hi, rows } = stRollGeom(); stPreview(stCh(), hi - Math.max(0, Math.min(rows - 1, Math.floor((e.clientY - k.top) / CH_H)))); return; }
  if (e.target.id !== 'rl-g') return; e.preventDefault(); e.target.setPointerCapture(e.pointerId);
  const { s, p } = stCell(e), ch = stCh(), arr = ch.pats[STU.proj.curPat], hit = arr.find(n => n.p === p && s >= n.s && s < n.s + n.l);
  if (hit || e.button === 2) { if (hit) arr.splice(arr.indexOf(hit), 1); stRoll(); stRack(); stAuto(); return; }
  const n = { s, l: Math.min(STU.rollLen, STEPS - s), p, v: .8 }; arr.push(n); stPreview(ch, p); STU.drag = { n, s0: s }; stRoll(); stRack();
}
function stRollMove(e) { const d = STU.drag; if (!d) return; const { s } = stCell(e), l = Math.max(1, Math.min(STEPS - d.n.s, s - d.s0 + 1)); if (l !== d.n.l && (s !== d.s0 || d.moved)) { d.n.l = l; d.moved = true; stRoll(); } }
function stRollUp() { if (!STU.drag) return; STU.drag = null; stRack(); stAuto(); }

/* ---- them kenh / xuat file ---- */
function stAddDialog() {
  const m = $('#modal'); m.classList.remove('hidden');
  m.innerHTML = `<div class="mbox"><h2>Thêm kênh</h2><p class="sub">Chọn nhạc cụ</p><div class="chips">${[...DRUM_INST, ...SYN_INST].map(i => `<span class="chip" data-add="${i}">${INST_LABEL[i]}</span>`).join('')}</div><button class="btn" style="width:100%;margin-top:14px" id="ad-x">Đóng</button></div>`;
  m.onclick = e => { const a = e.target.closest('[data-add]'); if (a) { if (STU.proj.channels.length >= 14) return toast('Tối đa 14 kênh'); const nc = mkChan(a.dataset.add, null, { vol: .75 }); if (nc.inst === 'sample') { nc.file = (AED && AED.sel) || Object.keys(AUD)[0]; if (!nc.file) toast('Hãy nhập file âm thanh (📥 Nhập file) rồi chọn file cho kênh Sample ở tab Mixer'); } STU.proj.channels.push(nc); STU.sel = STU.proj.channels.length - 1; m.classList.add('hidden'); stRack(); stLow(); stMix(); stAuto(); } else if (e.target === m || e.target.id === 'ad-x') m.classList.add('hidden'); };
}
function stExportDialog() {
  const m = $('#modal'), P = STU.proj; m.classList.remove('hidden');
  m.innerHTML = `<div class="mbox"><h2>⬇ Xuất file nhạc</h2><p class="sub">Dùng cho bài của bạn, không dính bản quyền bài gốc.</p>
   <label class="xl">Tên file<input id="ex-n" value="${esc(stSafe(P.name))}"></label>
   <div class="xl">Phạm vi<div class="chips"><span class="chip on" data-sc="song">Cả bài (Playlist)</span><span class="chip" data-sc="pattern">Pattern ${P.curPat + 1} × 4 lần</span></div></div>
   <div class="xl">Định dạng<div class="chips"><span class="chip on" data-fm="wav">WAV (chất lượng cao)</span><span class="chip" data-fm="mp3">MP3 192k</span><span class="chip" data-fm="mid">MIDI (mở bằng FL Studio…)</span></div></div>
   <p class="sm" id="ex-s"></p><button class="btn pri" style="width:100%" id="ex-go">Xuất & tải về</button><button class="btn" style="width:100%;margin-top:8px" id="ex-x">Đóng</button></div>`;
  let sc = 'song', fm = 'wav'; const sel = (a, v) => $$(`[data-${a}]`, m).forEach(c => c.classList.toggle('on', c.dataset[a] === v));
  m.onclick = e => { const a = e.target.closest('[data-sc]'), b = e.target.closest('[data-fm]'); if (a) { sc = a.dataset.sc; sel('sc', sc); } else if (b) { fm = b.dataset.fm; sel('fm', fm); } else if (e.target === m || e.target.id === 'ex-x') m.classList.add('hidden'); };
  $('#ex-go').onclick = async () => {
    const st = $('#ex-s'), go = $('#ex-go'), name = stSafe($('#ex-n').value);
    if (sc === 'song' && P.playlist.every(x => !x) && !(P.clips || []).length) { st.textContent = 'Playlist đang trống — xếp pattern vào Playlist hoặc chọn “Pattern × 4”.'; return; }
    go.disabled = true; stStop();
    try {
      if (fm === 'mid') { stDownload(midiBlob(P, sc, 4), name + '.mid'); st.textContent = 'Đã tải file MIDI ✓'; }
      else { st.textContent = 'Đang render âm thanh…'; await new Promise(r => setTimeout(r, 30)); const buf = await renderProject(P, sc, 4, 2.5);
        if (fm === 'mp3') { st.textContent = 'Đang mã hoá MP3…'; try { stDownload(await mp3Blob(buf), name + '.mp3'); st.textContent = 'Đã tải file MP3 ✓'; } catch (er) { stDownload(wavBlob(buf), name + '.wav'); st.textContent = er.message + ' — đã xuất WAV thay thế ✓'; } }
        else { stDownload(wavBlob(buf), name + '.wav'); st.textContent = 'Đã tải file WAV ✓'; } }
    } catch (er) { st.textContent = 'Lỗi xuất file: ' + (er.message || er); }
    go.disabled = false;
  };
}

/* ---- vong lap hinh anh ---- */
function stHead(gs) {
  $$('.st.now').forEach(e => e.classList.remove('now')); const ph = $('#rl-ph'), pp = $('#pl-ph'); if (ph) ph.style.display = 'none'; if (pp) pp.style.display = 'none'; if (gs == null) return;
}
function stLoop() {
  if (!$('#st-name')) return; const c = STU.ctx, P = STU.proj;
  if (STU.playing && c) {
    while (STU.q.length && STU.q[0].t <= c.currentTime) STU.cur = STU.q.shift();
    const cur = STU.cur;
    if (cur) { const st = cur.gs % STEPS, same = cur.pat === P.curPat; $$('.st.now').forEach(e => e.classList.remove('now'));
      if (same) $$(`#rack .st[data-s="${st}"]`).forEach(e => e.classList.add('now'));
      const ph = $('#rl-ph'); if (ph) { if (same) { const { cw } = stRollGeom(); ph.style.display = 'block'; ph.style.transform = `translateX(${st * cw}px)`; ph.style.width = cw + 'px'; } else ph.style.display = 'none'; }
      const pp = $('#pl-ph'), row = pp && pp.parentElement; if (pp && STU.mode === 'song' && row) { const L = P.playlist.length, slot = Math.floor(cur.gs / STEPS) % L, el = row.children[slot]; if (el) { pp.style.display = 'block'; pp.style.left = (el.offsetLeft + el.offsetWidth * st / STEPS) + 'px'; pp.style.height = row.clientHeight + 'px'; } } }
    if (STU.g && STU.g.an) { const a = new Uint8Array(STU.g.an.fftSize); STU.g.an.getByteTimeDomainData(a); let m = 0; for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i] - 128)); const mt = $('#st-meter'); if (mt) mt.style.height = Math.min(100, m / 128 * 130) + '%'; }
  }
  STU.raf = requestAnimationFrame(stLoop);
}
window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#/studio') && STU.playing) stStop(); });
window.addEventListener('keydown', e => { if (!location.hash.startsWith('#/studio') || e.code !== 'Space' || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; e.preventDefault(); e.stopPropagation(); STU.playing ? stStop() : stPlay(); }, true);
window.addEventListener('resize', () => { if ($('#rl-g') && STU.low === 'roll') stRoll(); });

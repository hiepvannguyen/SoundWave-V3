/* SoundWave Studio - loi: am thanh (Web Audio), tao beat theo chu de, xuat WAV / MP3 / MIDI */
const STEPS = 32, NPAT = 16, MAXCH = 24, NTRK = 24;
const AUD = {};   // file am thanh da nhap: {id,name,a:{sr,ch:[Float32Array]},buf,hist}
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const SCALES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10], minpent: [0, 3, 5, 7, 10] };
const SCALE_LABEL = { major: 'Trưởng', minor: 'Thứ', dorian: 'Dorian', phrygian: 'Phrygian', minpent: 'Pentatonic thứ' };
const DRUM_INST = ['kick', 'snare', 'clap', 'hat', 'ohat', 'tom', 'rim', 'crash', 'shaker', 'cowbell', 'conga', 'sample'], SYN_INST = ['bass', 'sub808', 'lead', 'supersaw', 'pad', 'strings', 'brass', 'piano', 'epiano', 'organ', 'guitar', 'pluck', 'bell'];
const INST_LABEL = { kick: 'Kick', snare: 'Snare', clap: 'Clap', hat: 'Hi-hat', ohat: 'Open hat', tom: 'Tom', rim: 'Rim', crash: 'Crash', shaker: 'Shaker', cowbell: 'Cowbell', conga: 'Conga', sample: 'Sample (từ file)', sub808: '808 Sub', supersaw: 'Supersaw', strings: 'Dàn dây', brass: 'Kèn brass', piano: 'Piano', epiano: 'Piano điện', organ: 'Organ', guitar: 'Guitar', bass: 'Bass', lead: 'Lead', pad: 'Pad / Chords', pluck: 'Pluck', bell: 'Bell' };
const INST_COLOR = { kick: '#ff5a5a', snare: '#ffb020', clap: '#ff7ac8', hat: '#5ee7ff', ohat: '#7aa2ff', tom: '#ff9d5a', rim: '#c0c0d0', crash: '#e8d36a', shaker: '#a7d8a0', cowbell: '#e0a46a', conga: '#d98863', sub808: '#4fd08a', supersaw: '#5aa8ff', strings: '#d58ae0', brass: '#f0b84a', piano: '#8fc7ff', epiano: '#7fe0c8', organ: '#e58f8f', guitar: '#d9a066', sample: '#4dd0e1', bass: '#7cf29a', lead: '#ff8a5a', pad: '#c58bff', pluck: '#ffd966', bell: '#9ef0ff' };
const RANGE = { sub808: [24, 60], supersaw: [48, 91], strings: [43, 91], brass: [43, 84], piano: [33, 96], epiano: [40, 91], organ: [40, 91], guitar: [40, 84], bass: [28, 64], lead: [55, 91], pad: [48, 84], pluck: [48, 84], bell: [60, 96] };
const MOOD_OPTS = [['vui', 'Vui vẻ'], ['buon', 'Buồn'], ['chill', 'Thư giãn'], ['nangluong', 'Tràn năng lượng'], ['langman', 'Lãng mạn'], ['hoainiem', 'Hoài niệm'], ['suytu', 'Suy tư'], ['noiloan', 'Nổi loạn']];
const GENRE_OPTS = [['pop', 'Pop'], ['hiphop', 'Hip-hop / Rap'], ['rock', 'Rock'], ['edm', 'EDM'], ['rnb', 'R&B / Soul'], ['jazz', 'Jazz'], ['classical', 'Cổ điển'], ['latin', 'Latin'], ['reggae', 'Reggae'], ['metal', 'Metal'], ['alt', 'Alternative / Indie'], ['lofi', 'Lo-fi'], ['kpop', 'K-Pop'], ['vpop', 'V-Pop / Ballad'], ['acoustic', 'Acoustic'], ['ambient', 'Ambient']];
const hz = m => 440 * Math.pow(2, (m - 69) / 12);

/* ---------------- tong hop am thanh ---------------- */
const _noise = new WeakMap();
function noiseSrc(c, t, dur) {
  let b = _noise.get(c);
  if (!b) { b = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; _noise.set(c, b); }
  const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.start(t, Math.random() * .5); s.stop(t + dur); return s;
}
function nodeChain(...n) { for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]); return n[n.length - 1]; }
function decay(c, o, t, peak, dur) { const g = c.createGain(); g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); g.connect(o); return g; }
function noiseHit(c, o, t, v, type, freq, dur, q) {
  const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; if (q) f.Q.value = q;
  nodeChain(noiseSrc(c, t, dur + .05), f, decay(c, o, t, v, dur));
}
const DR = {
  kick(c, o, t, v) { const os = c.createOscillator(); os.frequency.setValueAtTime(165, t); os.frequency.exponentialRampToValueAtTime(44, t + .14); nodeChain(os, decay(c, o, t, v, .45)); os.start(t); os.stop(t + .5); },
  snare(c, o, t, v) { noiseHit(c, o, t, v * .7, 'highpass', 1400, .2); const os = c.createOscillator(); os.type = 'triangle'; os.frequency.setValueAtTime(200, t); os.frequency.exponentialRampToValueAtTime(120, t + .1); nodeChain(os, decay(c, o, t, v * .6, .12)); os.start(t); os.stop(t + .15); },
  clap(c, o, t, v) { [0, .012, .026].forEach(d => noiseHit(c, o, t + d, v * .5, 'bandpass', 1500, .03, 1.2)); noiseHit(c, o, t + .03, v * .55, 'bandpass', 1500, .16, 1.2); },
  hat(c, o, t, v) { noiseHit(c, o, t, v * .45, 'highpass', 7000, .05); },
  ohat(c, o, t, v) { noiseHit(c, o, t, v * .4, 'highpass', 6500, .28); },
  tom(c, o, t, v) { const os = c.createOscillator(); os.frequency.setValueAtTime(210, t); os.frequency.exponentialRampToValueAtTime(90, t + .25); nodeChain(os, decay(c, o, t, v * .8, .3)); os.start(t); os.stop(t + .35); },
  sample(c, o, t, v, ch) {
    const f = AUD[ch.file]; if (!f || !f.buf) return; const s = c.createBufferSource(), r = (ch.preset && ch.preset.rate) || 1; s.buffer = f.buf; s.playbackRate.value = r;
    const g = c.createGain(); g.gain.value = v; s.connect(g); g.connect(o); s.start(t); s.stop(t + Math.min(f.buf.duration / r, 12) + .05);
  },
  crash(c, o, t, v) { noiseHit(c, o, t, v * .42, 'highpass', 4200, 1.5); noiseHit(c, o, t, v * .2, 'bandpass', 8200, .7, 2); },
  shaker(c, o, t, v) { noiseHit(c, o, t, v * .16, 'bandpass', 6200, .04, 1); noiseHit(c, o, t + .02, v * .3, 'bandpass', 6800, .07, 1); },
  cowbell(c, o, t, v) { const g = decay(c, o, t, v * .22, .28); oscs(c, g, t, t + .3, 1, [['square', 0, 562, .8], ['square', 0, 845, .8]]); },
  conga(c, o, t, v) { const os = c.createOscillator(); os.frequency.setValueAtTime(330, t); os.frequency.exponentialRampToValueAtTime(215, t + .05); nodeChain(os, decay(c, o, t, v * .7, .24)); os.start(t); os.stop(t + .28); },
  rim(c, o, t, v) { const os = c.createOscillator(); os.type = 'square'; os.frequency.value = 420; nodeChain(os, decay(c, o, t, v * .3, .04)); os.start(t); os.stop(t + .06); },
};
function adsr(c, o, t, d, peak, a, rel) {
  const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(peak, t + a);
  g.gain.setValueAtTime(peak, t + Math.max(a, d)); g.gain.exponentialRampToValueAtTime(.0001, t + Math.max(a, d) + rel); g.connect(o); return g;
}
function oscs(c, dest, t, stop, f, specs) {
  return specs.map(([type, det, mul, gain]) => { const os = c.createOscillator(); os.type = type; os.frequency.value = f * (mul || 1); os.detune.value = det || 0; const g = c.createGain(); g.gain.value = gain ?? 1; nodeChain(os, g, dest); os.start(t); os.stop(stop); return os; });
}
const SYN = {
  bass(c, o, t, d, m, v, p) {
    const f = hz(m), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.2; const cut = p.cut || 900;
    lp.frequency.setValueAtTime(cut, t); lp.frequency.exponentialRampToValueAtTime(Math.max(120, cut * .35), t + Math.min(d, .4));
    nodeChain(lp, adsr(c, o, t, d, v * .55, .008, .08)); oscs(c, lp, t, t + d + .12, f, [[p.wave || 'sawtooth', 0, 1, .7], ['sine', 0, 1, .9]]);
  },
  lead(c, o, t, d, m, v, p) {
    const f = hz(m), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2; const cut = p.cut || 3000;
    lp.frequency.setValueAtTime(cut * 1.6, t); lp.frequency.exponentialRampToValueAtTime(cut, t + .15); nodeChain(lp, adsr(c, o, t, d, v * .3, .01, .12));
    const w = p.wave || 'sawtooth', os = oscs(c, lp, t, t + d + .2, f, [[w, -6], [w, 6]]);
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 5.5; lg.gain.value = 7; lfo.connect(lg); os.forEach(x => lg.connect(x.detune)); lfo.start(t); lfo.stop(t + d + .2);
  },
  pad(c, o, t, d, m, v, p) {
    const f = hz(m), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = p.cut || 1600;
    nodeChain(lp, adsr(c, o, t, d, v * .14, .22, .5)); const w = p.wave || 'sawtooth'; oscs(c, lp, t, t + d + .6, f, [[w, -9], [w, 0], [w, 9]]);
  },
  pluck(c, o, t, d, m, v, p) {
    const f = hz(m), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(4200, t); lp.frequency.exponentialRampToValueAtTime(500, t + .3);
    const len = Math.min(d + .15, .7); nodeChain(lp, decay(c, o, t, v * .32, len)); oscs(c, lp, t, t + len + .05, f, [['triangle', 0, 1, .8], ['sawtooth', 4, 1, .3]]);
  },
  bell(c, o, t, d, m, v) {
    const f = hz(m), g = decay(c, o, t, v * .3, 1.4); oscs(c, g, t, t + 1.5, f, [['sine', 0, 1, 1], ['sine', 0, 3.5, .35], ['sine', 0, 2, .2]]);
  },
  sub808(c, o, t, d, m, v) {
    const f = hz(m), g = adsr(c, o, t, Math.max(d, .18), v * .8, .004, .25), sh = c.createWaveShaper(); sh.curve = driveCurve(.25); sh.connect(g);
    const os = c.createOscillator(); os.frequency.setValueAtTime(f * 2.6, t); os.frequency.exponentialRampToValueAtTime(f, t + .06); os.connect(sh); os.start(t); os.stop(t + Math.max(d, .18) + .3);
  },
  supersaw(c, o, t, d, m, v, p) {
    const lp = c.createBiquadFilter(), w = p.wave || 'sawtooth'; lp.type = 'lowpass'; lp.Q.value = .8; lp.frequency.value = Math.max(1200, (p.cut || 3200) * 2);
    nodeChain(lp, adsr(c, o, t, d, v * .12, .012, .2)); oscs(c, lp, t, t + d + .25, hz(m), [[w, -22], [w, -13], [w, -5], [w, 0], [w, 6], [w, 14], [w, 23], [w, 0, .5, .5]]);
  },
  strings(c, o, t, d, m, v, p) {
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, t); lp.frequency.linearRampToValueAtTime(p.cut || 2400, t + .3);
    nodeChain(lp, adsr(c, o, t, d, v * .13, .14, .35)); const os = oscs(c, lp, t, t + d + .45, hz(m), [['sawtooth', -7], ['sawtooth', 5], ['triangle', 0, 2, .25]]);
    const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 5; lg.gain.value = 6; l.connect(lg); os.forEach(x => lg.connect(x.detune)); l.start(t); l.stop(t + d + .45);
  },
  brass(c, o, t, d, m, v, p) {
    const lp = c.createBiquadFilter(), cut = p.cut || 2600; lp.type = 'lowpass'; lp.Q.value = 1.5; lp.frequency.setValueAtTime(400, t); lp.frequency.linearRampToValueAtTime(cut, t + .07); lp.frequency.setTargetAtTime(cut * .55, t + .09, .2);
    nodeChain(lp, adsr(c, o, t, d, v * .24, .03, .1)); oscs(c, lp, t, t + d + .15, hz(m), [['sawtooth', -5], ['sawtooth', 6]]);
  },
  piano(c, o, t, d, m, v) {
    const f = hz(m), len = Math.min(Math.max(d + .25, .4), 3.2), g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(1, t + .003); g.gain.setValueAtTime(1, t + Math.max(.01, Math.min(d, len - .2))); g.gain.exponentialRampToValueAtTime(.001, t + len); g.connect(o);
    [[1, .34, 2.6], [2.001, .16, 1.7], [3.003, .08, 1.1], [4.01, .045, .7], [5.02, .025, .45]].forEach(([k, a, dc]) => { const e = decay(c, g, t, a * v, Math.max(.2, dc * 60 / (m + 8))); oscs(c, e, t, t + len + .02, f, [['sine', 0, k]]); }); noiseHit(c, g, t, v * .04, 'bandpass', 2600, .025, 1);
  },
  epiano(c, o, t, d, m, v) {
    const f = hz(m), len = Math.min(d + .4, 3), g = adsr(c, o, t, Math.min(d, 2.6), v * .3, .004, .4), car = c.createOscillator(), mod = c.createOscillator(), mg = c.createGain(); car.frequency.value = f; mod.frequency.value = f * 14; mg.gain.setValueAtTime(f * 1.1 * v, t); mg.gain.exponentialRampToValueAtTime(.01, t + .25); nodeChain(mod, mg); mg.connect(car.frequency);
    car.connect(g); oscs(c, g, t, t + len + .1, f, [['sine', 3, 1, .5]]); [car, mod].forEach(x => { x.start(t); x.stop(t + len + .1); });
  },
  organ(c, o, t, d, m, v) { oscs(c, adsr(c, o, t, d, v * .13, .008, .05), t, t + d + .1, hz(m), [['sine', 0, .5, .7], ['sine', 0, 1, 1], ['sine', 0, 2, .7], ['sine', 0, 3, .45], ['sine', 0, 4, .3]]); },
  guitar(c, o, t, d, m, v) { // Karplus-Strong: day dan duoc tinh san thanh buffer
    const k = c.sampleRate + ':' + m; let b = _pluck.get(k);
    if (!b) { const sr = c.sampleRate, per = sr / hz(m), N = Math.max(2, Math.floor(per - .5)), n = Math.floor(sr * 2), r = new Float32Array(N), x = new Float32Array(n), R = rng(m * 7919); let pv = 0; for (let i = 0; i < N; i++) { pv = pv * .45 + (R() * 2 - 1) * .55; r[i] = pv; } const damp = m > 72 ? .992 : .997;
      for (let i = 0, j = 0; i < n; i++) { const nx = (j + 1) % N; x[i] = r[j]; r[j] = damp * .5 * (r[j] + r[nx]); j = nx; } b = { x, sr, rate: hz(m) / (sr / (N + .5)) }; _pluck.set(k, b); }
    const bf = c.createBuffer(1, b.x.length, b.sr); bf.copyToChannel(b.x, 0); const s = c.createBufferSource(); s.buffer = bf; s.playbackRate.value = b.rate; nodeChain(s, adsr(c, o, t, Math.min(d + .15, 1.8), v * .75, .001, .12)); s.start(t); s.stop(t + Math.min(d + .4, 2));
  },
};
const _pluck = new Map(), _drv = new Map();
function driveCurve(a) { const k = Math.round(a * 20) / 20; if (!_drv.has(k)) { const g = 1 + k * 24, n = 1025, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(g * x) / Math.tanh(g) * (1 - k * .45); } _drv.set(k, c); } return _drv.get(k); }
function impulse(c, sec) {
  const n = Math.floor(c.sampleRate * sec), b = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6); }
  return b;
}
function buildGraph(c, p, live) {
  const master = c.createGain(), comp = c.createDynamicsCompressor();
  comp.threshold.value = -10; comp.knee.value = 12; comp.ratio.value = 6; comp.attack.value = .003; comp.release.value = .2;
  master.connect(comp); comp.connect(c.destination);
  const g = { master, chans: {}, live };
  if (live) { g.an = c.createAnalyser(); g.an.fftSize = 512; comp.connect(g.an); }
  const rv = c.createConvolver(); rv.buffer = impulse(c, 2.4); g.rvIn = c.createGain(); const rvOut = c.createGain(); rvOut.gain.value = .8; nodeChain(g.rvIn, rv, rvOut, master);
  g.dl = c.createDelay(2); g.dIn = c.createGain(); const fb = c.createGain(), tone = c.createBiquadFilter(); fb.gain.value = .38; tone.type = 'lowpass'; tone.frequency.value = 3200;
  g.dIn.connect(g.dl); g.dl.connect(fb); fb.connect(g.dl); g.dl.connect(tone); tone.connect(master);
  return g;
}
const audioCh = p => { p.audio = Object.assign({ vol: .9, pan: 0, rev: 0, dly: 0, mute: false, solo: false }, p.audio || {}); p.audio.id = 'audio'; return p.audio; };
function chanNode(c, g, ch) {
  let n = g.chans[ch.id]; if (n) return n;
  n = { in: c.createGain(), lo: c.createBiquadFilter(), mid: c.createBiquadFilter(), hi: c.createBiquadFilter(), drv: c.createWaveShaper(), duck: c.createGain(), pan: c.createStereoPanner(), rv: c.createGain(), dl: c.createGain() };
  n.lo.type = 'lowshelf'; n.lo.frequency.value = 160; n.mid.type = 'peaking'; n.mid.frequency.value = 1100; n.mid.Q.value = .8; n.hi.type = 'highshelf'; n.hi.frequency.value = 5500;
  nodeChain(n.in, n.lo, n.mid, n.hi, n.drv, n.duck, n.pan, master0(g)); if (g.live) { n.an = c.createAnalyser(); n.an.fftSize = 256; n.pan.connect(n.an); } n.pan.connect(n.rv); n.rv.connect(g.rvIn); n.pan.connect(n.dl); n.dl.connect(g.dIn); g.chans[ch.id] = n; return n;
}
const master0 = g => g.master;
function applyMix(c, g, p) {
  const au = audioCh(p), sol = p.channels.some(x => x.solo) || au.solo;
  for (const ch of [...p.channels, au]) {
    const n = chanNode(c, g, ch); n.in.gain.value = (!ch.mute && (!sol || ch.solo)) ? ch.vol : 0;
    n.pan.pan.value = ch.pan; n.rv.gain.value = ch.rev; n.dl.gain.value = ch.dly; n.lo.gain.value = ch.eqL || 0; n.mid.gain.value = ch.eqM || 0; n.hi.gain.value = ch.eqH || 0; const dc = ch.drv > 0 ? driveCurve(ch.drv) : null; if (n.drv.curve !== dc && n.dk !== (ch.drv || 0)) { n.drv.curve = dc; n.dk = ch.drv || 0; }
  }
  g.master.gain.value = p.master; g.dl.delayTime.value = 60 / p.bpm * .75;
}
function duckOn(c, g, p, t) { for (const ch of [...p.channels, p.audio]) if (ch && ch.sc > 0) { const q = chanNode(c, g, ch).duck.gain; q.cancelScheduledValues(t); q.setValueAtTime(1 - ch.sc * .95, t); q.linearRampToValueAtTime(1, t + .24); } }
function fireStep(c, g, p, pat, step, t, only) {
  const sd = 60 / p.bpm / 4, tt = t + ((step & 1) ? (p.swing || 0) * sd : 0), sol = p.channels.some(x => x.solo) || (p.audio && p.audio.solo);
  for (const ch of p.channels) {
    if ((only && ch.id !== only) || ch.mute || (sol && !ch.solo)) continue;
    const arr = ch.pats[pat]; if (!arr) continue; const out = chanNode(c, g, ch).in;
    if (ch.kind === 'drum') { const v = arr[step]; if (v) { DR[ch.inst](c, out, tt, v, ch); if (ch.inst === 'kick') duckOn(c, g, p, tt); } }
    else for (const n of arr) if (n.s === step) SYN[ch.inst](c, out, tt, Math.max(.05, n.l * sd * .96), n.p, n.v || .8, ch.preset || {});
  }
}
/* ---- playlist nhieu track: p.arr = [{tr, s, len, pat, ch?}] (don vi: 1/16) ---- */
const trkMute = (p, tr) => !!(p.trk && p.trk[tr] && p.trk[tr].mute);
function fireArr(c, g, p, gs, t) { for (const k of p.arr) if (gs >= k.s && gs < k.s + k.len && !trkMute(p, k.tr)) fireStep(c, g, p, k.pat, (gs - k.s + (k.off || 0)) % STEPS, t, k.ch); }
const clipSteps = (p, cl) => { const f = AUD[cl.file]; return f && f.buf ? f.buf.duration / (60 / p.bpm / 4) : 0; };
const arrEnd = p => Math.max(0, ...p.arr.map(k => k.s + k.len), ...(p.clips || []).map(cl => clipSteps(p, cl) ? cl.start + clipSteps(p, cl) : 0));
const songLen = p => Math.max(16, Math.ceil(arrEnd(p) / 16) * 16);
const patUsed = (ch, i) => { const a = ch.pats[i]; return !!a && (ch.kind === 'drum' ? a.some(v => v > 0) : a.length > 0); };
function arrFrom(p, seq, split) { // seq: [so pattern 1..N | 0]; split: moi kenh mot track
  const out = []; seq.forEach((v, i) => { if (!v) return; if (!split) return out.push({ tr: 0, s: i * STEPS, len: STEPS, pat: v - 1 }); p.channels.forEach((ch, tr) => { if (tr < NTRK && patUsed(ch, v - 1)) out.push({ tr, s: i * STEPS, len: STEPS, pat: v - 1, ch: ch.id }); }); }); return out;
}
const arrOf = (p, scope, loops) => scope === 'pattern' ? [{ tr: 0, s: 0, len: STEPS * Math.max(1, loops), pat: p.curPat | 0 }] : p.arr.filter(k => !trkMute(p, k.tr));
function fireClips(c, g, p, gs, t, sd) {
  const au = audioCh(p), sol = p.channels.some(x => x.solo) || au.solo; if (au.mute || (sol && !au.solo)) return;
  for (const cl of (p.clips || [])) {
    const f = AUD[cl.file]; if (!f || !f.buf || Math.floor(cl.start) !== gs || trkMute(p, cl.tr)) continue; const when = t + (cl.start - gs) * sd, dur = f.buf.duration, gn = c.createGain(), src = c.createBufferSource(), top = cl.gain ?? 1;
    src.buffer = f.buf; gn.gain.setValueAtTime(cl.fi > 0 ? .0001 : top, when); if (cl.fi > 0) gn.gain.linearRampToValueAtTime(top, when + Math.min(cl.fi, dur));
    if (cl.fo > 0) { gn.gain.setValueAtTime(top, when + Math.max(0, dur - cl.fo)); gn.gain.linearRampToValueAtTime(.0001, when + dur); }
    src.connect(gn); gn.connect(chanNode(c, g, au).in); src.start(when); src.stop(when + dur + .05);
  }
}
async function renderProject(p, scope, loops, tail) {
  const sr = 44100, sd = 60 / p.bpm / 4, rp = { ...p, arr: arrOf(p, scope, loops), clips: scope === 'pattern' ? [] : (p.clips || []) };
  const total = Math.max(1, Math.ceil(arrEnd(rp))), dur = total * sd + (tail ?? 2.5) + .05;
  const AC = typeof OfflineAudioContext !== 'undefined' ? OfflineAudioContext : webkitOfflineAudioContext;
  const c = new AC(2, Math.ceil(dur * sr), sr), g = buildGraph(c, p, false); applyMix(c, g, p);
  const fire = (a, b) => { for (let gs = a; gs < Math.min(b, total); gs++) { fireArr(c, g, rp, gs, .05 + gs * sd); fireClips(c, g, rp, gs, .05 + gs * sd, sd); } };
  // Nap not theo tung doan 1 o nhip: bai dai van xuat nhanh vi khong phai giu hang nghin nguon am cung luc
  const CH = 16; if (!c.suspend) fire(0, total); else { fire(0, CH * 2); for (let a = CH * 2; a < total; a += CH) c.suspend(.05 + (a - CH) * sd).then(() => { try { fire(a, a + CH); } finally { c.resume(); } }); }
  return c.startRendering();
}
function peakGain(buf) {
  let peak = 0; for (let i = 0; i < buf.numberOfChannels; i++) { const d = buf.getChannelData(i); for (let k = 0; k < d.length; k++) { const a = Math.abs(d[k]); if (a > peak) peak = a; } }
  return peak > 0 ? Math.min(.89 / peak, 4) : 1;
}
function wavBlob(buf, raw) {
  const nCh = buf.numberOfChannels, len = buf.length, sr = buf.sampleRate, gain = raw ? 1 : peakGain(buf), dv = new DataView(new ArrayBuffer(44 + len * nCh * 2));
  const w = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); dv.setUint32(4, 36 + len * nCh * 2, true); w(8, 'WAVEfmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, nCh, true);
  dv.setUint32(24, sr, true); dv.setUint32(28, sr * nCh * 2, true); dv.setUint16(32, nCh * 2, true); dv.setUint16(34, 16, true); w(36, 'data'); dv.setUint32(40, len * nCh * 2, true);
  const ch = Array.from({ length: nCh }, (_, i) => buf.getChannelData(i)); let o = 44;
  for (let i = 0; i < len; i++) for (let k = 0; k < nCh; k++) { const s = Math.max(-1, Math.min(1, ch[k][i] * gain)); dv.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true); o += 2; }
  return new Blob([dv], { type: 'audio/wav' });
}
function loadScript(src) {
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Không tải được bộ mã hoá MP3')); document.head.append(s); setTimeout(() => rej(new Error('Hết thời gian tải bộ mã hoá MP3')), 12000); });
}
async function mp3Blob(buf) {
  if (typeof lamejs === 'undefined') await loadScript('https://cdnjs.cloudflare.com/ajax/libs/lamejs/1.2.1/lame.min.js');
  const gain = peakGain(buf), enc = new lamejs.Mp3Encoder(2, buf.sampleRate, 192), cv = i => { const d = buf.getChannelData(Math.min(i, buf.numberOfChannels - 1)), o = new Int16Array(d.length); for (let k = 0; k < d.length; k++) { const s = Math.max(-1, Math.min(1, d[k] * gain)); o[k] = s < 0 ? s * 0x8000 : s * 0x7fff; } return o; };
  const L = cv(0), R = cv(1), out = [];
  for (let i = 0; i < L.length; i += 1152) { const b = enc.encodeBuffer(L.subarray(i, i + 1152), R.subarray(i, i + 1152)); if (b.length) out.push(new Uint8Array(b)); }
  const e = enc.flush(); if (e.length) out.push(new Uint8Array(e)); return new Blob(out, { type: 'audio/mpeg' });
}
const GM_DRUM = { kick: 36, snare: 38, clap: 39, hat: 42, ohat: 46, tom: 45, rim: 37, crash: 49, shaker: 70, cowbell: 56, conga: 63 };
function midiBlob(p, scope, loops) {
  const PPQ = 96, T = PPQ / 4, arr = arrOf(p, scope, loops);
  const vlq = n => { const b = [n & 0x7f]; while ((n >>= 7)) b.unshift((n & 0x7f) | 0x80); return b; };
  const str = s => Array.from(new TextEncoder().encode(s));
  const track = ev => { ev.sort((a, b) => a.t - b.t || a.o - b.o); let last = 0, d = []; for (const e of ev) { d.push(...vlq(e.t - last), ...e.b); last = e.t; } d.push(0, 0xff, 0x2f, 0); return [0x4d, 0x54, 0x72, 0x6b, ...[24, 16, 8, 0].map(s => (d.length >> s) & 255), ...d]; };
  const mpq = Math.round(60000000 / p.bpm), tracks = [track([{ t: 0, o: 0, b: [0xff, 0x51, 3, (mpq >> 16) & 255, (mpq >> 8) & 255, mpq & 255] }, { t: 0, o: 0, b: [0xff, 0x03, ...[str(p.name || 'SoundWave').length], ...str(p.name || 'SoundWave')] }])];
  let ci = 0;
  for (const ch of p.channels) {
    const ev = [], chan = ch.kind === 'drum' ? 9 : (ci++ % 9);
    arr.forEach(k => { const a = ch.pats[k.pat]; if (!a || (k.ch && k.ch !== ch.id)) return; for (let o = -(k.off || 0); o < k.len; o += STEPS) { const base = (k.s + o) * T, hit = s => o + s >= 0 && o + s < k.len;
      if (ch.kind === 'drum') a.forEach((v, s) => { if (v && hit(s)) { const n = GM_DRUM[ch.inst] || 36, tk = base + s * T; ev.push({ t: tk, o: 1, b: [0x90 | chan, n, Math.round(60 + 60 * v)] }, { t: tk + T - 2, o: 0, b: [0x80 | chan, n, 0] }); } });
      else a.forEach(n => { if (!hit(n.s)) return; const tk = base + n.s * T; ev.push({ t: tk, o: 1, b: [0x90 | chan, n.p, Math.round(100 * (n.v || .8))] }, { t: tk + n.l * T - 2, o: 0, b: [0x80 | chan, n.p, 0] }); }); } });
    ev.unshift({ t: 0, o: 0, b: [0xff, 0x03, str(ch.name).length, ...str(ch.name)] }); tracks.push(track(ev));
  }
  const head = [0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 1, 0, tracks.length, 0, PPQ];
  return new Blob([new Uint8Array(head.concat(...tracks))], { type: 'audio/midi' });
}

/* ---------------- du an & tao beat theo chu de ---------------- */
let _cid = 0; const newId = () => 'c' + Date.now().toString(36) + (_cid++);
function mkChan(inst, name, o = {}) {
  const kind = DRUM_INST.includes(inst) ? 'drum' : 'synth';
  return { id: newId(), name: name || INST_LABEL[inst], kind, inst, color: o.color || INST_COLOR[inst], vol: o.vol ?? .8, pan: o.pan ?? 0, mute: false, solo: false, rev: o.rev ?? 0, dly: o.dly ?? 0, eqL: o.eqL || 0, eqM: o.eqM || 0, eqH: o.eqH || 0, drv: o.drv || 0, sc: o.sc || 0,
    preset: o.preset || { wave: 'sawtooth', cut: inst === 'bass' ? 900 : inst === 'lead' ? 3200 : 1600 }, pats: Array.from({ length: NPAT }, () => kind === 'drum' ? new Array(STEPS).fill(0) : []) };
}
function blankProject(name) {
  return { v: 2, name: name || 'Bài mới', bpm: 120, swing: 0, key: 9, scale: 'minor', master: .85, curPat: 0, arr: [0, 1, 2, 3].map(i => ({ tr: 0, s: i * STEPS, len: STEPS, pat: 0 })), trk: [], clips: [], theme: null,
    channels: [mkChan('kick', 'Kick', { vol: .95 }), mkChan('snare', 'Snare', { vol: .8 }), mkChan('clap', 'Clap', { vol: .6 }), mkChan('hat', 'Hi-hat', { vol: .5, pan: .25 }), mkChan('bass', 'Bass', { vol: .85 }), mkChan('pad', 'Chords', { vol: .55, rev: .2 }), mkChan('lead', 'Lead', { vol: .6, rev: .2, dly: .15 })] };
}
const hashStr = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const STY = {
  pop: { k: 'x.....x.x.......', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', o: '......x.......x.' },
  four: { k: 'x...x...x...x...', c: '....x.......x...', h: 'xoxoxoxoxoxoxoxo', o: '..x...x...x...x.' },
  boom: { k: 'x.....x...x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
  trap: { k: 'x.......x.x.....', s: '........x.......', c: '........x.......', h: 'xoxoxoxoxoxoxoxo', o: '..............x.' },
  rock: { k: 'x.....x.x.......', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
  metal: { k: 'x.x.x.x.x.x.x.x.', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
  lofi: { k: 'x.....x...x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.xo', o: '..............x.' },
  rnb: { k: 'x.....x.....x...', s: '....x.......x...', c: '....x.......x...', h: 'x.xox.x.x.xox.x.' },
  latin: { k: 'x...x...x...x...', s: '...x..x....x..x.', h: 'x.x.x.x.x.x.x.x.' },
  reggae: { k: '........x.......', s: '........x.......', h: 'x.x.x.x.x.x.x.x.' },
  jazz: { k: 'o.......o.......', s: '....o.......o...', h: 'x..xx..xx..xx..x' },
  ballad: { k: 'x.......x.......', s: '....x.......x...', h: '..o...o...o...o.' },
  none: {},
};
const GEN = {
  pop: { bpm: [100, 122], st: 'pop', bass: 'eighth', chord: 'sustain', arp: 1, lead: 'triangle', pad: 'sawtooth', rev: .25 },
  hiphop: { bpm: [80, 98], st: 'boom', bass: 'synco', chord: 'sustain', slow: 1, sev: 1, lead: 'sine', pad: 'triangle', swing: .12, rev: .2, bwave: 'sine' },
  rock: { bpm: [110, 140], st: 'rock', bass: 'eighth', chord: 'power', lead: 'sawtooth', pad: 'sawtooth', rev: .12 },
  edm: { bpm: [124, 134], st: 'four', bass: 'offbeat', chord: 'sustain', arp: 1, lead: 'sawtooth', pad: 'sawtooth', rev: .3 },
  rnb: { bpm: [68, 86], st: 'rnb', bass: 'synco', chord: 'sustain', sev: 1, lead: 'triangle', pad: 'triangle', swing: .1, rev: .3, bwave: 'sine' },
  jazz: { bpm: [96, 130], st: 'jazz', bass: 'walk', chord: 'stab', sev: 1, scale: 'dorian', lead: 'triangle', pad: 'triangle', swing: .22, rev: .2, bwave: 'sine' },
  classical: { bpm: [62, 84], st: 'none', bass: 'sub', chord: 'sustain', arp: 1, lead: 'triangle', pad: 'triangle', rev: .45, slow: 1, bwave: 'sine' },
  latin: { bpm: [92, 100], st: 'latin', bass: 'synco', chord: 'stab', lead: 'square', pad: 'sawtooth', rev: .15 },
  reggae: { bpm: [70, 82], st: 'reggae', bass: 'sub', chord: 'skank', lead: 'square', pad: 'triangle', rev: .2, bwave: 'sine' },
  metal: { bpm: [130, 168], st: 'metal', bass: 'eighth', chord: 'power', scale: 'phrygian', lead: 'sawtooth', pad: 'sawtooth', rev: .1 },
  alt: { bpm: [96, 120], st: 'rock', bass: 'eighth', chord: 'sustain', lead: 'square', pad: 'triangle', rev: .25 },
  lofi: { bpm: [70, 86], st: 'lofi', bass: 'sub', chord: 'sustain', sev: 1, slow: 1, lead: 'sine', pad: 'triangle', swing: .16, rev: .4, bwave: 'sine' },
  kpop: { bpm: [108, 128], st: 'pop', bass: 'eighth', chord: 'sustain', arp: 1, lead: 'sawtooth', pad: 'square', rev: .22 },
  vpop: { bpm: [68, 92], st: 'ballad', bass: 'sub', chord: 'sustain', arp: 1, lead: 'triangle', pad: 'triangle', rev: .35, bwave: 'sine' },
  acoustic: { bpm: [80, 108], st: 'ballad', bass: 'sub', chord: 'stab', arp: 1, lead: 'sine', pad: 'triangle', rev: .2, bwave: 'sine' },
  ambient: { bpm: [58, 78], st: 'none', bass: 'sub', chord: 'sustain', slow: 1, lead: 'bell', pad: 'sine', rev: .6, bwave: 'sine' },
};
const STAB = { jazz: [[0, 2], [3, 2], [6, 1]], latin: [[0, 1], [3, 1], [6, 1]], acoustic: [[0, 3], [4, 3]], skank: [[2, 1], [6, 1]] };
const BASSP = { eighth: [[0, 2, 0], [2, 2, 0], [4, 2, 0], [6, 2, 0]], offbeat: [[2, 2, 0], [6, 2, 0]], synco: [[0, 3, 0], [3, 2, 0], [6, 2, 0]], walk: [[0, 2, 0], [2, 2, 2], [4, 2, 4], [6, 2, 1]] };
const strPat = s => Array.from({ length: STEPS }, (_, i) => { const c = (s || '')[i % 16]; return c === 'x' ? 1 : c === 'o' ? .55 : 0; });
function inRange(m, inst) { const [lo, hi] = RANGE[inst] || [0, 127]; while (m < lo) m += 12; while (m > hi) m -= 12; return m; }

function genProject(bucket, mood, seed, name) {
  const g = GEN[bucket] || GEN.pop, R = rng(hashStr(seed || 'sw')), pick = a => a[Math.floor(R() * a.length)];
  const minor = ['buon', 'suytu', 'noiloan', 'hoainiem'].includes(mood), scaleName = g.scale || (minor ? 'minor' : 'major'), scale = SCALES[scaleName];
  const root = pick([0, 2, 4, 5, 7, 9]); let bpm = Math.round(g.bpm[0] + R() * (g.bpm[1] - g.bpm[0])), sty = g.st;
  if (mood === 'buon' || mood === 'hoainiem') bpm = Math.round(bpm * .93); if (mood === 'nangluong') bpm = Math.round(bpm * 1.05);
  if (bucket === 'hiphop' && ['nangluong', 'noiloan'].includes(mood)) { sty = 'trap'; bpm = Math.round(130 + R() * 16); }
  const D = STY[sty], progs = minor ? [[0, 5, 2, 6], [0, 3, 6, 5], [0, 6, 5, 6], [0, 2, 5, 6]] : [[0, 4, 5, 3], [0, 5, 3, 4], [0, 3, 4, 3], [3, 4, 2, 5]], prog = pick(progs);
  const blk = g.slow ? 16 : 8, nb = STEPS / blk, degs = Array.from({ length: nb }, (_, i) => prog[i % 4]), degAt = s => degs[Math.floor(s / blk) % nb];
  const L = scale.length, dm = (d, base) => base + root + scale[((d % L) + L) % L] + 12 * Math.floor(d / L);
  const chordT = d => g.chord === 'power' ? [dm(d, 48), dm(d + 4, 48), dm(d, 48) + 12] : [d, d + 2, d + 4].concat(g.sev ? [d + 6] : []).map(x => dm(x, 48));
  const P = Array.from({ length: NPAT }, () => ({}));
  const fillS = a => { const b = a.slice(); b[28] = b[29] = .7; b[30] = 1; b[31] = .8; return b; }, empty = () => new Array(STEPS).fill(0), light = a => a.map(v => v * .5);
  const kIntro = empty(); kIntro[0] = kIntro[16] = 1; const base = { k: strPat(D.k), s: strPat(D.s), c: strPat(D.c), h: strPat(D.h), o: strPat(D.o) };
  const hatP3 = sty === 'trap' ? base.h.map((v, i) => (i === 14 || i === 15 || i === 30 || i === 31) ? 1 : v) : base.h;
  const kp = [kIntro, base.k, base.k, kIntro], sp = [empty(), base.s, fillS(base.s), empty()], cp = [empty(), base.c, fillS(base.c), empty()], hp = [light(base.h), base.h, hatP3, light(base.h)], op = [empty(), base.o, base.o, empty()];
  const mk = (inst, nm, o, pats) => { const c = mkChan(inst, nm, o); if (pats) c.pats = pats; return c; };
  const ch = [mk('kick', 'Kick', { vol: .95 }, kp), mk('snare', 'Snare', { vol: .8 }, sp), mk('clap', 'Clap', { vol: .6 }, cp), mk('hat', 'Hi-hat', { vol: .5, pan: .25 }, hp), mk('ohat', 'Open hat', { vol: .45, pan: -.25 }, op)];
  /* bass */
  const bPat = idx => { const out = []; if (idx === 0) return out;
    if (idx === 3 || g.bass === 'sub') { for (let s = 0; s < STEPS; s += blk) out.push({ s, l: blk, p: inRange(dm(degAt(s), 36), 'bass'), v: .8 }); return out; }
    for (let m = 0; m < STEPS; m += 8) for (const [o, l, dd] of BASSP[g.bass]) out.push({ s: m + o, l, p: inRange(dm(degAt(m) + dd, 36), 'bass'), v: .8 }); return out; };
  ch.push(mk('bass', 'Bass', { vol: .85, preset: { wave: g.bwave || 'sawtooth', cut: 900 } }, [0, 1, 2, 3].map(bPat)));
  /* chords */
  const stab = g.chord === 'stab' || g.chord === 'skank', cp2 = idx => { const out = [];
    for (let s = 0; s < STEPS; s += blk) { const t = chordT(degAt(s));
      if (!stab) t.forEach(p => out.push({ s, l: blk, p, v: .7 })); else for (let m = 0; m < blk; m += 8) for (const [o, l] of (STAB[g.chord === 'skank' ? 'skank' : sty === 'jazz' ? 'jazz' : sty === 'latin' ? 'latin' : 'acoustic'])) t.forEach(p => out.push({ s: s + m + o, l, p, v: .7 })); }
    return idx === 3 ? out.filter(n => n.s < 16) : out; };
  ch.push(mk(stab ? 'pluck' : 'pad', 'Chords', { vol: .55, rev: g.rev, preset: { wave: g.pad, cut: 1700 } }, [0, 1, 2, 3].map(cp2)));
  /* arp */
  if (g.arp) { const step = ['classical', 'ambient', 'vpop', 'acoustic'].includes(bucket) ? 2 : 1, seq = [0, 1, 2, 1], aP = idx => { const out = [];
      if (idx === 1 || idx === 3) return out; for (let s = 0; s < STEPS; s += step) { const t = chordT(degAt(s)).slice(0, 3); out.push({ s, l: step, p: inRange(t[seq[(s / step) % seq.length]] + 12, 'pluck'), v: .6 }); } return out; };
    ch.push(mk('pluck', 'Arp', { vol: .42, rev: g.rev, dly: .2, pan: -.2 }, [0, 1, 2, 3].map(aP))); }
  /* lead - giai dieu */
  const rh = pick([[0, 3, 6, 8, 10, 12, 14], [0, 2, 4, 6, 8, 11, 12, 14], [0, 4, 6, 8, 12, 14], [0, 3, 4, 8, 11, 12, 14], [0, 2, 6, 8, 10, 14]]), motif = []; let deg = 7;
  for (let bar = 0; bar < 2; bar++) rh.forEach((s, i) => { const step = bar * 16 + s, nxt = (i + 1 < rh.length ? rh[i + 1] : 16) + bar * 16, cr = degAt(step);
    if (s % 8 === 0 || i === 0) { let best = deg, bd = 99; for (const b of [cr - 7, cr, cr + 7]) for (const o of [0, 2, 4]) { const x = b + o; if (Math.abs(x - deg) < bd && x >= 4 && x <= 13) { bd = Math.abs(x - deg); best = x; } } deg = best; }
    else deg += pick([-2, -1, -1, 0, 1, 1, 2]); deg = Math.max(4, Math.min(13, deg)); motif.push({ s: step, l: Math.max(1, Math.min(3, nxt - step)), d: deg }); });
  const leadInst = g.lead === 'bell' ? 'bell' : 'lead', lN = (filt, dens) => motif.filter(filt).filter((n, i) => dens >= 1 || n.s % 8 === 0 || R() < dens).map(n => ({ s: n.s, l: n.l, p: inRange(dm(n.d, 48), leadInst), v: .8 }));
  ch.push(mk(leadInst, 'Lead', { vol: .6, rev: g.rev * .8, dly: .18, preset: { wave: g.lead === 'bell' ? 'sine' : g.lead, cut: 3200 } }, [[], lN(n => n.s < 16, .7), lN(() => true, 1), []]));
  ch.forEach(c => { while (c.pats.length < NPAT) c.pats.push(c.kind === 'drum' ? new Array(STEPS).fill(0) : []); });
  if (['edm', 'kpop', 'pop'].includes(bucket)) ch.forEach(c => { if (c.inst === 'pad') c.sc = .55; if (c.inst === 'bass' && bucket === 'edm') c.sc = .4; });
  const pr = { channels: ch }, seq = [1, 1, 2, 2, 3, 3, 4, 2, 2, 3, 3, 1, 3, 3, 3, 4];
  return { v: 2, name: name || 'Beat mới', bpm, swing: g.swing || 0, key: root, scale: scaleName, master: .85, curPat: 1, arr: arrFrom(pr, seq, true), trk: [], clips: [], theme: { bucket, mood, seed: String(seed || '') }, channels: ch };
}
function randomMelody(p, ch, seed) {
  const R = rng(hashStr(seed || Math.random())), sc = SCALES[p.scale] || SCALES.minor, [lo, hi] = RANGE[ch.inst] || [48, 84], pool = [];
  for (let m = lo; m <= hi; m++) if (sc.includes(((m - p.key) % 12 + 12) % 12)) pool.push(m);
  const mid = Math.floor(pool.length * (ch.inst === 'bass' ? .25 : .5)); let i = mid, out = [];
  for (let s = 0; s < STEPS; s += R() < .5 ? 2 : (R() < .5 ? 1 : 4)) { if (R() < .22) continue; i = Math.max(0, Math.min(pool.length - 1, i + [-2, -1, -1, 0, 1, 1, 2][Math.floor(R() * 7)])); out.push({ s, l: 1 + Math.floor(R() * 2), p: pool[i], v: .8 }); }
  return out;
}
/* ---------------- chinh sua am thanh (thuan tuy tren mang Float32) ---------------- */
const aLen = a => a.ch[0].length;
const aClone = a => ({ sr: a.sr, ch: a.ch.map(c => c.slice()) });
const aSlice = (a, s, e) => ({ sr: a.sr, ch: a.ch.map(c => c.slice(s, e)) });
function aConcat(...xs) { const n = xs.reduce((m, x) => m + aLen(x), 0), ch = xs[0].ch.map(() => new Float32Array(n)); let o = 0; for (const x of xs) { x.ch.forEach((c, i) => ch[i].set(c, o)); o += aLen(x); } return { sr: xs[0].sr, ch }; }
const aDelete = (a, s, e) => aConcat(aSlice(a, 0, s), aSlice(a, e, aLen(a)));
function aMap(a, s, e, fn) { const r = aClone(a); r.ch.forEach(c => { for (let i = s; i < e; i++) c[i] = fn(c[i], (i - s) / Math.max(1, e - s - 1)); }); return r; }
const aSilence = (a, s, e) => aMap(a, s, e, () => 0);
const aFade = (a, s, e, dir) => aMap(a, s, e, (v, t) => v * (dir === 'in' ? t : 1 - t));
const aGain = (a, s, e, g) => aMap(a, s, e, v => v * g);
const aReverse = (a, s, e) => { const r = aClone(a); r.ch.forEach(c => { const seg = c.slice(s, e).reverse(); c.set(seg, s); }); return r; };
const aRepeat = (a, s, e, n) => aConcat(aSlice(a, 0, e), ...Array.from({ length: n }, () => aSlice(a, s, e)), aSlice(a, e, aLen(a)));
function aPeak(a, s, e) { let p = 0; for (const c of a.ch) for (let i = s; i < e; i++) { const v = Math.abs(c[i]); if (v > p) p = v; } return p; }
const aNormalize = (a, s, e, target = .89) => { const p = aPeak(a, s, e); return p > 0 ? aGain(a, s, e, target / p) : a; };
function aResample(a, ratio) { // ratio > 1: nhanh hon & cao hon (nhu bang tu)
  const n = Math.max(1, Math.floor(aLen(a) / ratio)); return { sr: a.sr, ch: a.ch.map(c => { const o = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i * ratio, k = Math.floor(x), f = x - k; o[i] = (c[k] || 0) * (1 - f) + (c[k + 1] || 0) * f; } return o; }) };
}
function aStretch(a, k) { // k > 1: cham / dai hon, giu cao do (WSOLA)
  const len = aLen(a), N = 2048, H = N / 2, outLen = Math.max(N, Math.round(len * k)), out = a.ch.map(() => new Float32Array(outLen + N)), win = Float32Array.from({ length: N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / N)), mono = a.ch[0], SEARCH = 480;
  let last = 0;
  for (let o = 0; o < outLen; o += H) {
    const target = Math.round(o / k); let best = target;
    if (o > 0) { const ref = last + H; let bc = -Infinity; for (let d = -SEARCH; d <= SEARCH; d += 8) { const s = target + d; if (s < 0 || s >= len) continue; let c = 0; for (let i = 0; i < N; i += 16) c += (mono[ref + i] || 0) * (mono[s + i] || 0); if (c > bc) { bc = c; best = s; } } }
    last = best; a.ch.forEach((src, ci) => { const dst = out[ci]; for (let i = 0; i < N; i++) dst[o + i] += (src[best + i] || 0) * win[i]; });
  }
  return { sr: a.sr, ch: out.map(c => c.slice(0, outLen)) };
}
function aPitch(a, semis) { const f = Math.pow(2, semis / 12), r = aResample(a, f); return aStretch(r, f); } // doi cao do, giu do dai
function detectBPM(a) { // uoc luong BPM tu bao nang luong + tu tuong quan
  const hop = Math.round(a.sr / 200), n = Math.floor(aLen(a) / hop), env = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < hop; k++) { const v = a.ch[0][i * hop + k]; s += v * v; } env[i] = Math.sqrt(s / hop); }
  const on = new Float32Array(n); for (let i = 1; i < n; i++) on[i] = Math.max(0, env[i] - env[i - 1]);
  const fps = a.sr / hop; let best = 0, bl = 120; const lo = Math.round(fps * 60 / 190), hi = Math.round(fps * 60 / 60), len = Math.min(n, Math.round(fps * 60));
  for (let lag = lo; lag <= hi; lag++) { let c = 0; for (let i = 0; i + lag < len; i++) c += on[i] * on[i + lag]; const w = 1 - Math.abs(Math.log2(60 * fps / lag / 120)) * .15; c *= w; if (c > best) { best = c; bl = lag; } }
  let bpm = 60 * fps / bl; while (bpm < 70) bpm *= 2; while (bpm > 180) bpm /= 2; return Math.round(bpm * 10) / 10;
}
/* ---------------- nhap file MIDI ---------------- */
function parseMidi(ab) {
  const d = new DataView(ab); let o = 0; const str = n => { let s = ''; for (let i = 0; i < n; i++) s += String.fromCharCode(d.getUint8(o + i)); o += n; return s; };
  if (str(4) !== 'MThd') throw new Error('Không phải file MIDI'); const hl = d.getUint32(o); o += 4; const nt = d.getUint16(o + 2), div = d.getUint16(o + 4); o += hl;
  if (div & 0x8000) throw new Error('File MIDI dùng thời gian SMPTE, chưa hỗ trợ'); const out = { ppq: div, bpm: 120, tracks: [] }; let gotTempo = false;
  const vl = () => { let v = 0, b; do { b = d.getUint8(o++); v = (v << 7) | (b & 0x7f); } while (b & 0x80); return v; };
  for (let t = 0; t < nt && o + 8 <= ab.byteLength; t++) {
    if (str(4) !== 'MTrk') break; const len = d.getUint32(o); o += 4; const end = Math.min(o + len, ab.byteLength); let tick = 0, run = 0; const open = {}, notes = [];
    while (o < end) {
      tick += vl(); let st = d.getUint8(o); if (st < 0x80) st = run; else { o++; if (st < 0xf0) run = st; }
      if (st === 0xff) { const type = d.getUint8(o++), l = vl(); if (type === 0x51 && l === 3 && !gotTempo) { out.bpm = Math.round(60000000 / ((d.getUint8(o) << 16) | (d.getUint8(o + 1) << 8) | d.getUint8(o + 2))); gotTempo = true; } o += l; if (type === 0x2f) break; }
      else if (st === 0xf0 || st === 0xf7) o += vl();
      else { const hi = st & 0xf0, ch = st & 15, a = d.getUint8(o++), v = (hi === 0xc0 || hi === 0xd0) ? 0 : d.getUint8(o++), key = ch + ':' + a;
        if (hi === 0x90 && v > 0) (open[key] = open[key] || []).push({ tick, v });
        else if (hi === 0x80 || (hi === 0x90 && v === 0)) { const q = open[key]; if (q && q.length) { const n = q.shift(); notes.push({ tick: n.tick, dur: Math.max(1, tick - n.tick), p: a, v: n.v / 127, ch }); } } }
    }
    o = end; out.tracks.push(notes);
  }
  return out;
}
const GM_MAP = { 35: 'kick', 36: 'kick', 38: 'snare', 40: 'snare', 39: 'clap', 42: 'hat', 44: 'hat', 46: 'ohat', 37: 'rim', 41: 'tom', 43: 'tom', 45: 'tom', 47: 'tom', 48: 'tom', 50: 'tom', 49: 'crash', 57: 'crash', 55: 'crash', 70: 'shaker', 82: 'shaker', 54: 'shaker', 56: 'cowbell', 62: 'conga', 63: 'conga', 64: 'conga' };
function midiToProject(m, p) { // them cac kenh vao du an; tra ve thong tin tom tat
  const stepT = m.ppq / 4, lanes = new Map(); let maxBlock = 0, cut = false;
  m.tracks.forEach((notes, ti) => notes.forEach(n => { const key = n.ch === 9 ? 'd:' + (GM_MAP[n.p] || 'rim') : 't' + ti + ':' + n.ch; if (!lanes.has(key)) lanes.set(key, { drum: n.ch === 9, inst: n.ch === 9 ? (GM_MAP[n.p] || 'rim') : null, ti, notes: [] }); lanes.get(key).notes.push(n); }));
  let added = 0, skipped = 0;
  for (const lane of lanes.values()) {
    if (p.channels.length >= MAXCH) { skipped++; continue; }
    let inst = lane.inst, name;
    if (!lane.drum) { const avg = lane.notes.reduce((s, n) => s + n.p, 0) / lane.notes.length, ons = new Map(); lane.notes.forEach(n => ons.set(n.tick, (ons.get(n.tick) || 0) + 1)); const poly = Math.max(...ons.values()); inst = avg < 52 ? 'bass' : poly >= 3 ? 'pad' : 'lead'; name = `${INST_LABEL[inst].split(' ')[0]} (MIDI ${lane.ti + 1})`; } else name = INST_LABEL[inst] + ' (MIDI)';
    const ch = mkChan(inst, name.slice(0, 20)); const [lo, hi] = RANGE[inst] || [0, 127];
    for (const n of lane.notes) {
      const sp = Math.round(n.tick / stepT), blk = Math.floor(sp / STEPS), s = sp % STEPS; if (blk >= NPAT) { cut = true; continue; } maxBlock = Math.max(maxBlock, blk);
      if (lane.drum) ch.pats[blk][s] = Math.max(ch.pats[blk][s], n.v); else { let pitch = n.p; while (pitch < lo) pitch += 12; while (pitch > hi) pitch -= 12; ch.pats[blk].push({ s, l: Math.max(1, Math.min(STEPS - s, Math.round(n.dur / stepT))), p: pitch, v: Math.max(.3, n.v) }); }
    }
    p.channels.push(ch); added++;
  }
  return { added, skipped, blocks: maxBlock + 1, cut, bpm: m.bpm };
}
if (typeof module !== 'undefined') module.exports = { aStretch, aPitch, aResample, aDelete, aFade, aNormalize, aRepeat, aReverse, detectBPM, parseMidi, midiToProject, fireClips, genProject, blankProject, fireStep, buildGraph, applyMix, wavBlob, midiBlob, renderProject, randomMelody, mkChan, arrFrom, arrEnd, songLen, SYN, DR, STEPS, NPAT, NTRK };

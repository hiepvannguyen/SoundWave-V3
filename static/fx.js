/* SoundWave - hieu ung hinh anh theo the loai (canvas, nhe, tu dung khi tat man hinh nghe lon) */
const FX = (() => {
  const cv = document.getElementById('fx'); if (!cv) return { set() { } };
  const g = cv.getContext('2d'), np = document.getElementById('np');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, parts = [], cfg = null, name = '', flash = 0, t = 0;
  const R = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
  const CFG = {
    pop: { n: 55, shape: 'circle', col: ['#ff7ab8', '#9d7bff', '#5ee7ff'], vy: [-.4, -1], vx: [-.2, .2], r: [6, 26], a: [.15, .4], wob: .6 },
    hiphop: { n: 50, shape: 'square', col: ['#ffd34d', '#ffffff', '#ff9d00'], vy: [.3, .9], vx: [-.2, .2], r: [3, 9], a: [.2, .6], spin: 1 },
    rock: { n: 70, shape: 'spark', col: ['#ff7a18', '#ffcf5a', '#ff3d00'], vy: [-1.4, -3], vx: [-.6, .6], r: [8, 18], a: [.4, 1] },
    metal: { n: 60, shape: 'spark', col: ['#ff1e1e', '#ff6a00', '#a00000'], vy: [-1, -2.6], vx: [-.4, .4], r: [8, 20], a: [.4, 1], flash: 1 },
    edm: { special: 'bars', col: ['#00f0ff', '#ff2bd6', '#7a5cff'] },
    rnb: { special: 'waves', col: ['#b57bff', '#ff6ac1', '#6c7bff'] },
    jazz: { n: 20, shape: 'blob', col: ['#ffb347', '#d98b3a', '#8a5a2b'], vy: [-.15, -.4], vx: [-.2, .2], r: [50, 120], a: [.05, .12], wob: .5 },
    classical: { n: 30, shape: 'note', col: ['#f3d88a', '#ffffff', '#e0b95a'], vy: [.15, .5], vx: [-.2, .2], r: [12, 24], a: [.2, .6], wob: .8 },
    latin: { n: 46, shape: 'petal', col: ['#ff6a3d', '#ffb21e', '#ff3d77'], vy: [.4, 1.1], vx: [-.7, .7], r: [6, 14], a: [.4, .9], wob: 1.2, spin: 1 },
    reggae: { n: 42, shape: 'circle', col: ['#2ecc40', '#ffdc00', '#ff4136'], vy: [-.2, -.7], vx: [-.3, .3], r: [5, 16], a: [.2, .5], wob: 1 },
    alt: { n: 36, shape: 'square', col: ['#8aa4c8', '#c8d0dc', '#5b6b86'], vy: [-.1, .1], vx: [-.4, .4], r: [10, 40], a: [.05, .15], glitch: 1 },
    lofi: { n: 90, shape: 'rain', col: ['#9fc3ff', '#cfe0ff'], vy: [5, 9], vx: [-1.4, -1], r: [8, 18], a: [.15, .35] },
    kpop: { n: 48, shape: 'star', col: ['#ff77d8', '#9d8bff', '#7ee8ff', '#ffffff'], vy: [-.1, .1], vx: [-.1, .1], r: [4, 14], a: [.3, 1], twinkle: 1 },
    vpop: { n: 44, shape: 'petal', col: ['#ffb7d1', '#ffffff', '#ff8fb5'], vy: [.35, .9], vx: [-.5, .2], r: [6, 13], a: [.4, .9], wob: 1, spin: 1 },
    acoustic: { n: 36, shape: 'circle', col: ['#ffe08a', '#fff3c4', '#ffc85a'], vy: [-.2, .2], vx: [-.3, .3], r: [2, 5], a: [.3, 1], twinkle: 1, glow: 1 },
    ambient: { special: 'aurora', col: ['#5effc0', '#6ab7ff', '#b58bff'] },
  };
  function size() { const d = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); }
  function mk(first) {
    return { x: R(0, W), y: first ? R(0, H) : (cfg.vy[0] < 0 ? H + 20 : -20), vx: R(...cfg.vx), vy: R(...cfg.vy), r: R(...cfg.r), a: R(...cfg.a),
      c: pick(cfg.col), ph: R(0, 6.28), rot: R(0, 6.28), vr: R(-.03, .03), n: pick(['♪', '♫', '♩']) };
  }
  function set(n) {
    if (n === name) return; name = n; cfg = CFG[n] || CFG.pop; parts = [];
    if (cfg.n) for (let i = 0; i < cfg.n; i++) parts.push(mk(true));
  }
  function drawP(p) {
    const s = cfg.shape; g.save(); g.globalAlpha = p.a * (cfg.twinkle ? .5 + .5 * Math.sin(t * 2 + p.ph) : 1); g.fillStyle = g.strokeStyle = p.c; g.translate(p.x, p.y);
    if (s === 'circle' || s === 'blob') { const gr = g.createRadialGradient(0, 0, 0, 0, 0, p.r); gr.addColorStop(0, p.c); gr.addColorStop(1, 'transparent'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, p.r, 0, 6.28); g.fill(); }
    else if (s === 'square') { g.rotate(p.rot); g.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * (cfg.glitch ? .25 : 1)); }
    else if (s === 'spark') { g.lineWidth = 1.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-p.vx * p.r * .6, -p.vy * p.r * .6); g.stroke(); }
    else if (s === 'rain') { g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(p.vx * 2.2, -p.r); g.stroke(); }
    else if (s === 'note') { g.font = p.r + 'px serif'; g.fillText(p.n, 0, 0); }
    else if (s === 'petal') { g.rotate(p.rot); g.beginPath(); g.ellipse(0, 0, p.r, p.r * .5, 0, 0, 6.28); g.fill(); }
    else if (s === 'star') { g.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? p.r * .25 : p.r; g.lineTo(Math.cos(i * .785) * r, Math.sin(i * .785) * r); } g.closePath(); g.fill(); }
    g.restore();
  }
  function specials(k) {
    if (cfg.special === 'bars') {
      const n = Math.max(20, Math.floor(W / 28)), bw = W / n;
      for (let i = 0; i < n; i++) {
        const h = (.25 + .75 * Math.abs(Math.sin(t * 2.2 + i * .55) * Math.cos(t * 1.3 + i * .21))) * H * .32 * k;
        const gr = g.createLinearGradient(0, H, 0, H - h); gr.addColorStop(0, cfg.col[i % 3]); gr.addColorStop(1, 'transparent');
        g.fillStyle = gr; g.globalAlpha = .55; g.fillRect(i * bw + 2, H - h, bw - 4, h);
      }
    } else if (cfg.special === 'waves') {
      g.lineWidth = 2;
      for (let w = 0; w < 4; w++) {
        g.strokeStyle = cfg.col[w % 3]; g.globalAlpha = .25; g.beginPath();
        for (let x = 0; x <= W; x += 12) { const y = H * .72 + Math.sin(x * .006 + t * (.8 + w * .25) + w) * 34 * k + Math.sin(x * .013 - t) * 12 * k + w * 16; x ? g.lineTo(x, y) : g.moveTo(x, y); }
        g.stroke();
      }
    } else if (cfg.special === 'aurora') {
      for (let i = 0; i < 3; i++) {
        const y = H * (.25 + i * .18) + Math.sin(t * .4 + i * 2) * 40 * k, gr = g.createLinearGradient(0, y - 90, 0, y + 90);
        gr.addColorStop(0, 'transparent'); gr.addColorStop(.5, cfg.col[i]); gr.addColorStop(1, 'transparent');
        g.globalAlpha = .13; g.fillStyle = gr; g.fillRect(0, y - 90, W, 180);
      }
    }
  }
  let last = 0;
  function loop(ts) {
    const visible = np && !np.classList.contains('hidden') && !document.hidden;
    if (!visible) { setTimeout(() => requestAnimationFrame(loop), 400); return; }
    if (!W) size();
    const dt = Math.min((ts - last) / 16.7 || 1, 3); last = ts;
    const k = document.body.classList.contains('paused') ? .2 : 1; t += .016 * dt * k;
    g.clearRect(0, 0, W, H);
    if (cfg.special) specials(k);
    else for (const p of parts) {
      p.x += (p.vx + (cfg.wob ? Math.sin(t + p.ph) * cfg.wob * .5 : 0)) * dt * k; p.y += p.vy * dt * k; p.rot += p.vr * dt * k;
      if (p.y < -150 || p.y > H + 150 || p.x < -150 || p.x > W + 150) Object.assign(p, mk(false), cfg.shape === 'rain' ? { x: R(0, W + 200), y: -20 } : {});
      drawP(p);
    }
    if (cfg.flash) { if (Math.random() < .004 * k) flash = 1; if (flash > 0) { g.globalAlpha = flash * .12; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); flash -= .06 * dt; } }
    requestAnimationFrame(loop);
  }
  addEventListener('resize', size);
  set('pop');
  if (!reduce) requestAnimationFrame(loop);
  return { set: n => { if (!reduce) set(n); } };
})();

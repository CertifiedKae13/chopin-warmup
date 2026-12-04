'use strict';
/* Procedural 2D scenes, particles, audio and cutscenes. No external assets. */
const FX = (() => {
  const cv = document.getElementById('bg'), c = cv.getContext('2d');
  const TAU = Math.PI * 2, R = (a, b) => a + Math.random() * (b - a);
  const set = { sfx: true, music: true, host: true, narrate: true, motion: !matchMedia('(prefers-reduced-motion: reduce)').matches };
  try { Object.assign(set, JSON.parse(localStorage.getItem('chopinShow.settings')) || {}); } catch (e) {}
  const saveSet = () => { try { localStorage.setItem('chopinShow.settings', JSON.stringify(set)); } catch (e) {} };

  let W = 0, H = 0, scene = 'studio', prev = null, mix = 1, t = 0, last = 0, tension = 0, tensionTo = 0;
  let cheer = 0, px = 0, py = 0, pxTo = 0, pyTo = 0;
  addEventListener('pointermove', e => { pxTo = e.clientX / innerWidth - .5; pyTo = e.clientY / innerHeight - .5; });
  let zoom = 0, flash = 0, nextBolt = 3, bolt = null, shake = 0;
  const parts = [];
  const many = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const dust = many(70, () => ({ x: Math.random(), y: Math.random(), r: R(.6, 2.6), s: R(.004, .02), p: R(0, TAU) }));
  const rain = many(260, () => ({ x: R(0, 1.2), y: Math.random(), v: R(.9, 1.6), l: R(.025, .06) }));
  const petals = many(46, () => ({ x: Math.random(), y: Math.random(), v: R(.02, .06), p: R(0, TAU), r: R(2, 5) }));
  const embers = many(50, () => ({ x: Math.random(), y: Math.random(), v: R(.05, .15), p: R(0, TAU), r: R(.8, 2.2) }));
  const clouds = many(34, i => ({ x: R(-.2, 1.2), y: R(-.05, .5), r: R(.09, .24), s: R(.003, .014), d: i % 3 }));

  // quality drops a step when frames run slow (older classroom computers): 0 full, 1 normal, 2 low
  let quality = 0, slowRuns = 0, frames = 0, spent = 0;
  function resize() {
    const d = [Math.min(devicePixelRatio || 1, 1.5), 1, .6][quality];
    W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0);
  }
  addEventListener('resize', resize); resize();

  const lin = (x0, y0, x1, y1, stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(s[0], s[1])); return g; };
  function glow(x, y, r, rgb, a) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const fill = style => { c.fillStyle = style; c.fillRect(-40, -40, W + 80, H + 80); };
  const poly = (pts, style) => { c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1])); c.closePath(); c.fillStyle = style; c.fill(); };
  const oval = (x, y, rx, ry, style, rot = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fillStyle = style; c.fill(); };
  function shape(x, y, s, d, style, flip) {
    c.save(); c.translate(x, y); c.scale(flip ? -s : s, s); c.fillStyle = style; c.fill(new Path2D(d)); c.restore();
  }
  // Silhouettes are drawn in a 100-wide box with the feet at (0,0).
  const WOMAN = 'M-46 0C-40-42-24-80-15-112C-20-130-19-148-12-160C-8-166-5-168-5-173C-16-178-17-196-6-204C-9-214 6-220 12-210C21-205 20-192 14-187C14-180 10-176 6-173C6-168 10-166 14-160C21-149 22-132 15-113C22-82 40-44 48 0Z';
  const MAN = 'M-22 0L-17-86C-26-98-28-140-19-160C-14-167-8-169-5-173C-14-178-15-199 0-202C16-201 16-180 6-173C9-169 16-167 21-160C29-140 27-100 18-86L22 0L5 0L0-72L-5 0Z';

  // A silhouette that breathes and sways, with a coloured rim light on the side facing the light source.
  function person(x, y, s, d, body, rim, flip, phase) {
    const br = Math.sin(t * 1.7 + phase), sway = Math.sin(t * .55 + phase) * .012;
    c.save(); c.translate(x, y); c.rotate(sway); c.scale(flip ? -s : s, s * (1 + br * .006));
    const p = new Path2D(d);
    c.save(); c.translate(2.6, -.8); c.fillStyle = rim; c.fill(p); c.restore();
    c.fillStyle = body; c.fill(p);
    c.save(); c.clip(p); c.lineCap = 'round'; c.lineWidth = 1.1; c.strokeStyle = rim;
    c.globalAlpha = .38;
    if (d === WOMAN) {
      for (const [a, b] of [[-30, -34], [-12, -16], [8, 6], [26, 30]]) { c.beginPath(); c.moveTo(a * .3, -108); c.quadraticCurveTo(b * .6 + br, -60, b + br * 2, 0); c.stroke(); }
      c.lineWidth = 3.5; c.beginPath(); c.moveTo(-16, -112); c.quadraticCurveTo(0, -106, 16, -112); c.stroke();
      c.lineWidth = 1.2; c.beginPath(); c.moveTo(-9, -160); c.quadraticCurveTo(2, -150, 13, -159); c.stroke();
    } else {
      c.beginPath(); c.moveTo(-7, -170); c.lineTo(2, -140); c.lineTo(9, -170); c.moveTo(2, -140); c.lineTo(1, -86); c.stroke();
      for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(5, -132 + k * 15, 1.4, 0, TAU); c.stroke(); }
    }
    c.restore();
    // forearm that moves a little, so the figure is never frozen
    c.strokeStyle = body; c.lineCap = 'round'; c.lineWidth = 7.5; c.beginPath(); c.moveTo(13, -150); c.quadraticCurveTo(29, -128, 22 + br * 2.5, -113 + br * 3.5); c.stroke();
    oval(22 + br * 2.5, -111 + br * 3.5, 4.6, 5.4, body);
    c.restore();
  }
  function frameArt(x, y, w, h) {
    c.fillStyle = '#8a6a3c'; c.fillRect(x - w / 2 - 6, y - h / 2 - 6, w + 12, h + 12);
    c.fillStyle = lin(0, y - h / 2, 0, y + h / 2, [[0, '#2c3a52'], [1, '#17131c']]); c.fillRect(x - w / 2, y - h / 2, w, h);
    oval(x, y + h * .06, w * .17, h * .2, 'rgba(10,6,12,.85)'); oval(x, y + h * .38, w * .3, h * .14, 'rgba(10,6,12,.85)');
  }
  function audience() {
    c.fillStyle = lin(0, H - 150, 0, H, [[0, 'rgba(100,120,255,0)'], [.62, 'rgba(110,125,255,.34)'], [1, 'rgba(40,45,130,.2)']]); c.fillRect(-40, H - 150, W + 80, 190);
    for (let row = 0; row < 2; row++) {
      const n = Math.ceil(W / (row ? 92 : 74)) + 1;
      for (let i = 0; i < n; i++) {
        const x = i * W / (n - 1) + (row ? 24 : 0), r = row ? 25 : 18, up = cheer * (14 + (i * 7) % 11);
        const y = H - (row ? 26 : 66) + Math.sin(t * (1.3 + (i % 5) * .17) + i * 2) * 2.5 - Math.abs(Math.sin(t * 9 + i)) * up;
        const col = row ? '#04040f' : '#0b0c26';
        oval(x, y + r * 2.3, r * 1.75, r * 1.7, col); oval(x, y, r * .82, r, col);
        c.strokeStyle = 'rgba(190,200,255,.7)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r * .9, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
        if (cheer > .05 && i % 2 === row) { c.strokeStyle = col; c.lineWidth = r * .42; c.lineCap = 'round'; for (const k of [-1, 1]) { c.beginPath(); c.moveTo(x + k * r, y + r * 1.4); c.lineTo(x + k * (r * 1.9 + Math.sin(t * 12 + i) * 4), y + r * 1.4 - cheer * r * 3.1); c.stroke(); } }
      }
    }
  }
  function studio() {
    fill(lin(0, 0, 0, H, [[0, '#060824'], [.55, '#171a5c'], [1, '#05061a']]));
    glow(W * .5, H * .38, Math.max(W, H) * .6, '78,92,220', .38);
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) {
      const x = W * (i + .5) / 6, a = Math.sin(t * (.25 + i * .03) + i * 1.7) * .34;
      const ex = x + Math.sin(a) * H * 1.2, w = W * .075;
      const col = tension > .5 ? '255,150,40' : i % 2 ? '120,150,255' : '190,120,255';
      poly([[x - 5, -20], [x + 5, -20], [ex + w, H], [ex - w, H]], lin(x, 0, ex, H, [[0, `rgba(${col},.20)`], [1, `rgba(${col},0)`]]));
      glow(x, 0, 46, col, .7);
    }
    c.restore();
    const hz = H * .74;
    c.fillStyle = lin(0, hz, 0, H, [[0, 'rgba(8,10,42,.55)'], [1, 'rgba(2,2,14,.95)']]); c.fillRect(-40, hz, W + 80, H);
    c.lineWidth = 1;
    for (let i = -12; i <= 12; i++) { c.strokeStyle = 'rgba(130,150,255,.14)'; c.beginPath(); c.moveTo(W / 2 + i * W * .035, hz); c.lineTo(W / 2 + i * W * .16, H + 40); c.stroke(); }
    for (let i = 0; i < 4; i++) {
      const r = (i + 1) * .13 + Math.sin(t * .8 + i) * .004;
      c.strokeStyle = `rgba(255,197,61,${.34 - i * .07})`; c.lineWidth = 2; c.beginPath(); c.ellipse(W / 2, H * .9, W * r * 1.3, H * r * .32, 0, 0, TAU); c.stroke();
    }
    motes('255,215,140', .55); audience();
  }
  function motes(rgb, a) {
    dust.forEach(p => { const y = ((p.y - t * p.s) % 1 + 1) % 1; c.fillStyle = `rgba(${rgb},${a * (.45 + .55 * Math.sin(t + p.p))})`; c.beginPath(); c.arc(p.x * W + Math.sin(t * .3 + p.p) * 18, y * H, p.r, 0, TAU); c.fill(); });
  }
  function windowScene() {
    fill(lin(0, 0, W, H, [[0, '#2a1c33'], [1, '#100b19']]));
    for (let x = 0; x < W; x += 54) { c.fillStyle = 'rgba(255,220,200,.025)'; c.fillRect(x, 0, 22, H); }
    for (let x = 16; x < W; x += 54) for (let y = 30; y < H * .86; y += 62) { const o = (x / 54 | 0) % 2 * 31; oval(x, y + o, 3, 7, 'rgba(255,214,180,.05)'); oval(x - 6, y + o + 8, 5, 2.4, 'rgba(255,214,180,.04)', .6); oval(x + 6, y + o + 8, 5, 2.4, 'rgba(255,214,180,.04)', -.6); }
    frameArt(W * .13, H * .33, H * .13, H * .17); frameArt(W * .87, H * .29, H * .17, H * .13);
    const u = Math.min(W, H * 1.5), wx = W * .5 - u * .24, wy = H * .08, ww = u * .48, wh = H * .66;
    c.save(); c.beginPath(); c.moveTo(wx, wy + wh); c.lineTo(wx, wy + ww * .3); c.quadraticCurveTo(wx + ww / 2, wy - ww * .22, wx + ww, wy + ww * .3); c.lineTo(wx + ww, wy + wh); c.closePath(); c.save(); c.clip();
    fill(lin(0, wy, 0, wy + wh, [[0, '#4f8fd6'], [.6, '#bfe0ee'], [1, '#f6e3b8']]));
    glow(wx + ww * .76, wy + wh * .2, ww * .6, '255,244,200', .85);
    for (let i = 0; i < 9; i++) { const x = wx + ((i * .19 + t * .008) % 1.5 - .25) * ww, y = wy + wh * (.14 + (i % 3) * .09); oval(x, y, ww * .13, wh * .035, 'rgba(255,255,255,.75)'); oval(x + ww * .06, y - wh * .025, ww * .08, wh * .035, 'rgba(255,255,255,.7)'); }
    for (let i = 0; i < 46; i++) { const x = wx + ((i * 37) % 100) / 100 * ww, y = wy + wh * (.72 + ((i * 53) % 30) / 100) + Math.sin(t * 1.1 + i) * 3; oval(x, y, ww * .085, ww * .068, ['#4e8f5a', '#6fae62', '#9bc96e'][i % 3]); }
    for (let i = 0; i < 6; i++) { const x = wx + ww * (.2 + ((t * .05 + i * .23) % 1) * .8), y = wy + wh * (.3 + (i % 3) * .08) + Math.sin(t * 2 + i) * 8, f = Math.sin(t * 9 + i) * 4; c.strokeStyle = '#27324f'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - 7, y - f); c.quadraticCurveTo(x - 3, y - 2, x, y); c.quadraticCurveTo(x + 3, y - 2, x + 7, y - f); c.stroke(); }
    c.restore();
    c.strokeStyle = '#e9d9bd'; c.lineWidth = 9; c.stroke(); c.lineWidth = 4;
    c.beginPath(); c.moveTo(wx + ww / 2, wy + 4); c.lineTo(wx + ww / 2, wy + wh); c.moveTo(wx, wy + wh * .45); c.lineTo(wx + ww, wy + wh * .45); c.stroke(); c.restore();
    c.fillStyle = '#d8c4a4'; c.fillRect(wx - 22, wy + wh, ww + 44, 14);
    for (const dir of [-1, 1]) {
      const ox = dir < 0 ? wx - 8 : wx + ww + 8, sway = Math.sin(t * .9 + dir) * 14;
      c.beginPath(); c.moveTo(ox + dir * u * .13, 0); c.lineTo(ox - dir * 26, 0); c.bezierCurveTo(ox - dir * (52 + sway), wy + wh * .35, ox + dir * (10 - sway), wy + wh * .65, ox - dir * (8 + sway), H * .86); c.lineTo(ox + dir * u * .13, H * .86); c.closePath();
      c.fillStyle = lin(ox - dir * 40, 0, ox + dir * u * .13, 0, [[0, '#a0435a'], [.45, '#6d2440'], [.7, '#8c3550'], [1, '#42142a']]); c.fill();
    }
    c.save(); c.globalCompositeOperation = 'lighter'; poly([[wx, wy + wh], [wx + ww, wy + wh], [wx + ww * 1.55, H], [wx - ww * .15, H]], lin(0, wy + wh, 0, H, [[0, 'rgba(255,230,170,.22)'], [1, 'rgba(255,230,170,0)']])); glow(wx + ww / 2, wy + wh * .45, ww * 1.1, '255,225,170', .16); c.restore();
    c.fillStyle = lin(0, H * .86, 0, H, [[0, '#2a1820'], [1, '#0c070c']]); c.fillRect(-40, H * .86, W + 80, H);
    // armchair facing the window, with its occupant
    const s = H / 720, cx = wx - 40 * s, base = H * .93;
    oval(cx, base, 120 * s, 16 * s, 'rgba(0,0,0,.45)');
    shape(cx, base, s, 'M-86 0V-96C-110-100-112-130-86-134C-84-210-60-232-16-232C28-232 44-205 46-134C74-132 72-98 50-94V0H36V-24H-70V0Z', '#150d18');
    const nod = Math.sin(t * .6) * 3 * s, hx = cx + 8 * s + nod, hy = base - 242 * s + Math.sin(t * 1.7) * 1.5 * s;
    oval(hx + 3 * s, hy - 1, 19 * s, 22 * s, 'rgba(255,220,160,.75)'); oval(hx, hy, 19 * s, 22 * s, '#150d18'); oval(hx - 12 * s, hy - 16 * s, 14 * s, 11 * s, '#150d18');
    c.strokeStyle = 'rgba(255,215,160,.45)'; c.lineWidth = 2.5 * s; c.beginPath(); c.moveTo(cx + 24 * s, base - 228 * s); c.quadraticCurveTo(cx + 48 * s, base - 200 * s, cx + 47 * s, base - 136 * s); c.stroke();
    const vx = wx + ww + u * .17, vy = H * .86;
    poly([[vx - 28 * s, vy - 66 * s], [vx + 28 * s, vy - 66 * s], [vx + 18 * s, vy], [vx - 18 * s, vy]], '#3a2230');
    for (let i = 0; i < 26; i++) { const a = -Math.PI / 2 + (i - 13) * .11, l = (70 + i * 29 % 70) * s; oval(vx + Math.cos(a) * l + Math.sin(t * 1.4 + i) * 3, vy - 66 * s + Math.sin(a) * l, 18 * s, 6 * s, i % 3 ? '#24432f' : '#36603f', a); }
    petals.forEach(p => { const x = ((p.x + t * p.v) % 1) * W, y = ((p.y + t * p.v * .5) % 1) * H; oval(x, y + Math.sin(t + p.p) * 20, p.r, p.r * .55, 'rgba(255,205,220,.75)', t + p.p); });
  }
  function parlor() {
    fill(lin(0, 0, 0, H, [[0, '#170b14'], [1, '#2a1112']]));
    for (let x = 0; x < W; x += 68) { c.fillStyle = 'rgba(255,170,120,.028)'; c.fillRect(x, 0, 3, H); }
    const s = H / 720, fx = W * .5, fy = H * .86, fl = .85 + Math.sin(t * 9) * .06 + Math.sin(t * 23) * .04;
    glow(fx, fy - 70 * s, 560 * s * fl, '255,130,45', .5);
    c.fillStyle = '#3a2226'; c.fillRect(fx - 175 * s, fy - 270 * s, 350 * s, 270 * s);
    c.fillStyle = '#5a3630'; c.fillRect(fx - 200 * s, fy - 288 * s, 400 * s, 24 * s);
    c.fillStyle = '#0b0405'; c.beginPath(); c.moveTo(fx - 115 * s, fy); c.lineTo(fx - 115 * s, fy - 130 * s); c.quadraticCurveTo(fx, fy - 235 * s, fx + 115 * s, fy - 130 * s); c.lineTo(fx + 115 * s, fy); c.fill();
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 11; i++) { const x = fx + (i - 5) * 18 * s, h = (62 + 34 * Math.sin(t * (4 + i % 4) + i * 2.1)) * s * (1 - Math.abs(i - 5) * .08); c.beginPath(); c.moveTo(x - 17 * s, fy - 6); c.quadraticCurveTo(x - 15 * s, fy - h * .6, x + Math.sin(t * 6 + i) * 9 * s, fy - h - 24 * s); c.quadraticCurveTo(x + 17 * s, fy - h * .5, x + 17 * s, fy - 6); c.fillStyle = i % 2 ? 'rgba(255,120,30,.5)' : 'rgba(255,200,70,.42)'; c.fill(); }
    embers.forEach(p => { const q = (p.y + t * p.v) % 1; c.fillStyle = `rgba(255,${150 + p.r * 40 | 0},70,${1 - q})`; c.beginPath(); c.arc(fx + (p.x - .5) * 200 * s + Math.sin(t * 2 + p.p) * 20 * q, fy - 20 - q * 380 * s, p.r, 0, TAU); c.fill(); });
    c.restore();
    frameArt(fx - W * .27, H * .3, H * .14, H * .19); frameArt(fx + W * .27, H * .3, H * .14, H * .19);
    oval(fx, H * .955, W * .36, H * .055, '#3b141c'); c.strokeStyle = 'rgba(230,180,110,.3)'; c.lineWidth = 2; c.beginPath(); c.ellipse(fx, H * .955, W * .32, H * .042, 0, 0, TAU); c.stroke();
    for (const x of [-150, 150]) { c.fillStyle = '#caa46a'; c.fillRect(fx + (x - 4) * s, fy - 335 * s, 8 * s, 48 * s); glow(fx + x * s, fy - 348 * s, 50 * s * fl, '255,200,100', .8); }
    c.strokeStyle = '#8a6a3c'; c.lineWidth = 7 * s; c.beginPath(); c.ellipse(fx, fy - 400 * s, 62 * s, 80 * s, 0, 0, TAU); c.stroke();
    for (const d of [-1, 1]) { const ox = fx + d * W * .42; c.beginPath(); c.moveTo(fx + d * W * .62, 0); c.lineTo(ox, 0); c.quadraticCurveTo(ox - d * 50, H * .45, ox + d * 30, H); c.lineTo(fx + d * W * .62, H); c.fillStyle = lin(ox - d * 40, 0, ox + d * 120, 0, [[0, '#6b1f2c'], [1, '#1c070d']]); c.fill(); }
    c.fillStyle = lin(0, fy, 0, H, [[0, '#2c1210'], [1, '#0a0304']]); c.fillRect(-40, fy, W + 80, H);
    const spread = Math.min(W * .3, 340 * s);
    person(fx - spread, H * .95, 1.55 * s, WOMAN, '#0d0508', '#e8813c', false, 0);
    person(fx + spread, H * .95, 1.6 * s, MAN, '#0d0508', '#e8813c', true, 2.4);
    const kx = fx - spread + 108 * s, ky = H * .89;
    oval(kx, ky, 46 * s, 8 * s, 'rgba(0,0,0,.5)');
    oval(kx, ky - 22 * s, 30 * s, 21 * s, '#0d0508'); oval(kx + 23 * s, ky - 48 * s, 15 * s, 14 * s, '#0d0508');
    poly([[kx + 11 * s, ky - 56 * s], [kx + 14 * s, ky - 72 * s], [kx + 22 * s, ky - 60 * s]], '#0d0508'); poly([[kx + 26 * s, ky - 60 * s], [kx + 35 * s, ky - 71 * s], [kx + 36 * s, ky - 55 * s]], '#0d0508');
    c.strokeStyle = '#0d0508'; c.lineWidth = 8 * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(kx - 24 * s, ky - 12 * s); c.quadraticCurveTo(kx - 62 * s, ky - 14 * s, kx - 50 * s, ky - 46 * s + Math.sin(t * 2) * 8 * s); c.stroke();
    motes('255,170,90', .3);
  }
  function twin() {
    fill(lin(0, 0, W, 0, [[0, '#234a72'], [.5, '#171233'], [1, '#6e2a1c']]));
    glow(W * .18, H * .4, H * .6, '150,215,255', .35); glow(W * .82, H * .55, H * .6, '255,140,60', .38);
    const s = H / 720;
    for (const [x, rgb] of [[W * .2, '170,225,255'], [W * .8, '255,160,90']]) { for (let i = 0; i < 3; i++) { c.strokeStyle = `rgba(${rgb},${.2 - i * .055})`; c.lineWidth = 2; c.beginPath(); c.arc(x, H * .53, (130 + i * 42 + Math.sin(t + i) * 5) * s, 0, TAU); c.stroke(); } }
    person(W * .2, H * .96, 1.8 * s, WOMAN, '#0a1426', '#8fd0ff', false, 0); person(W * .8, H * .96, 1.8 * s, WOMAN, '#1d0b0b', '#ff9a55', true, 1.9);
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 3; k++) { c.beginPath(); for (let x = 0; x <= W; x += 12) { const y = H * .5 + Math.sin(x * .008 + t * (1 + k * .3) + k * 2) * (28 + k * 20) * Math.sin(Math.PI * x / W); c[x ? 'lineTo' : 'moveTo'](x, y); } c.strokeStyle = `rgba(255,205,110,${.5 - k * .13})`; c.lineWidth = 3 - k * .6; c.stroke(); }
    c.restore(); motes('255,230,170', .5);
  }
  function storm() {
    fill(lin(0, 0, 0, H, [[0, '#121a35'], [.55, '#3d5379'], [.78, '#8a7a72'], [1, '#3c3f45']]));
    glow(W * .7, H * .16, H * .5, '205,220,255', .3); oval(W * .7, H * .16, H * .045, H * .045, 'rgba(235,240,255,.85)');
    clouds.forEach(k => { const x = (((k.x + t * k.s) % 1.5) - .25) * W, y = k.y * H, r = k.r * Math.max(W, H) * .8; c.save(); c.translate(x, y); c.scale(1, .48); glow(0, 0, r, ['12,17,32', '58,72,100', '28,37,60'][k.d], .85); c.restore(); });
    if (set.motion && t > nextBolt) {
      nextBolt = t + R(2.8, 6.5); flash = 1; let x = R(.12, .88) * W, y = H * .12; bolt = [[x, y]];
      while (y < H * .74) { x += R(-34, 34); y += R(18, 46); bolt.push([x, y]); }
      sfx('thunder');
    }
    if (flash > 0 && bolt) { c.save(); c.globalCompositeOperation = 'lighter'; glow(bolt[0][0], bolt[0][1], H * .8, '150,180,255', flash * .55); c.strokeStyle = `rgba(235,242,255,${flash})`; c.shadowColor = '#9fc0ff'; c.shadowBlur = 22; c.lineWidth = 3.2; c.beginPath(); bolt.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1])); c.stroke(); c.restore(); }
    const s = H / 720;
    for (let k = 0; k < 2; k++) { c.beginPath(); c.moveTo(-60, H); for (let x = -60; x <= W + 80; x += 30) c.lineTo(x + px * (10 + k * 14), H * (.66 + k * .05) + Math.sin(x * (.004 + k * .002) + k * 4) * 26 + Math.sin(x * .09) * 3); c.lineTo(W + 80, H); c.fillStyle = ['rgba(48,60,86,.85)', 'rgba(25,33,50,.95)'][k]; c.fill(); }
    c.beginPath(); c.moveTo(-40, H); for (let x = -40; x <= W + 60; x += 40) c.lineTo(x, H * .76 + Math.sin(x * .006) * 22 + Math.sin(x * .021) * 7); c.lineTo(W + 60, H); c.fillStyle = '#0a0e14'; c.fill();
    const hx = W * .74, hy = H * .765;
    c.fillStyle = '#070a10'; c.fillRect(hx - 62 * s, hy - 62 * s, 124 * s, 70 * s); poly([[hx - 82 * s, hy - 60 * s], [hx, hy - 116 * s], [hx + 82 * s, hy - 60 * s]], '#070a10');
    c.fillStyle = '#ffc765'; for (const x of [-38, 18]) c.fillRect(hx + x * s, hy - 44 * s, 20 * s, 24 * s); glow(hx, hy - 30 * s, 95 * s, '255,185,80', .3);
    const tx = W * .17, ty = H * .79, bend = Math.sin(t * 2.3) * 12 * s + 24 * s;
    c.strokeStyle = '#070a10'; c.lineCap = 'round'; c.lineWidth = 20 * s; c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(tx, ty - 90 * s, tx + bend, ty - 180 * s); c.stroke();
    c.lineWidth = 7 * s; for (const [dx, dy] of [[-105, -215], [-45, -262], [55, -258], [112, -200]]) { c.beginPath(); c.moveTo(tx + bend * .7, ty - 135 * s); c.quadraticCurveTo(tx + bend + dx * .3 * s, ty + (dy + 40) * s, tx + bend + dx * s, ty + dy * s); c.stroke(); }
    for (let i = 0; i < 190; i++) { const r = Math.sqrt((i + .5) / 190), a = i * 2.39996; oval(tx + bend + Math.cos(a) * r * 145 * s + Math.sin(t * 3 + i) * 4, ty - 235 * s + Math.sin(a) * r * 72 * s, (13 + i % 5 * 2) * s, (7 + i % 3 * 2) * s, '#080c13', a + Math.sin(t * 2 + i) * .2); }
    for (let i = 0; i < 12; i++) { const y = H * (.83 + (i % 6) * .025), x = ((i * 211) % 1000) / 1000 * W; c.strokeStyle = `rgba(160,190,235,${.12 + .1 * Math.sin(t * 3 + i)})`; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y, ((t * 30 + i * 17) % 46) + 4, (((t * 30 + i * 17) % 46) + 4) * .18, 0, 0, TAU); c.stroke(); }
    c.strokeStyle = '#05080c'; c.lineWidth = 2; c.beginPath(); for (let x = -20, i = 0; x < W + 20; x += 9, i++) { const h = (22 + i * 37 % 34) * s, b = (Math.sin(t * 2.6 + i * .35) * 7 + 11) * s; c.moveTo(x + px * 40, H + 4); c.quadraticCurveTo(x + px * 40, H - h * .6, x + b + px * 40, H - h); } c.stroke();
    c.strokeStyle = 'rgba(180,205,240,.4)'; c.lineWidth = 1.2; c.beginPath();
    rain.forEach(p => { const y = ((p.y + t * p.v) % 1) * H, x = (((p.x - t * p.v * .18) % 1.2) + 1.2) % 1.2 * W; c.moveTo(x, y); c.lineTo(x - p.l * H * .2, y + p.l * H); }); c.stroke();
  }
  const SCENES = { studio, window: windowScene, parlor, twin, storm };

  function burst(n, x = W / 2, y = H * .45) {
    if (!set.motion) return;
    for (let i = 0; i < n; i++) { const a = R(-Math.PI, 0), v = R(180, 760); parts.push({ x, y, vx: Math.cos(a) * v * R(.4, 1), vy: Math.sin(a) * v, r: R(3, 7), a: R(0, TAU), va: R(-9, 9), life: R(1.6, 3), col: ['#ffc53d', '#fff1b8', '#ff8a3d', '#9db4ff', '#ffffff'][i % 5] }); }
  }
  const pcv = document.getElementById('fxTop'), p2 = pcv.getContext('2d');
  function drawParts(dt) {
    if (pcv.width !== W || pcv.height !== H) { pcv.width = W; pcv.height = H; }
    p2.clearRect(0, 0, W, H);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.life -= dt; p.vy += 620 * dt; p.vx *= .985; p.vy *= .99; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt;
      if (p.life <= 0 || p.y > H + 20) { parts.splice(i, 1); continue; }
      p2.save(); p2.translate(p.x, p.y); p2.rotate(p.a); p2.scale(1, Math.abs(Math.cos(p.a * 1.7)) + .15); p2.globalAlpha = Math.min(1, p.life); p2.fillStyle = p.col; p2.fillRect(-p.r, -p.r * .6, p.r * 2, p.r * 1.2); p2.restore();
    }
  }
  function draw(name, alpha) {
    c.save(); c.globalAlpha = alpha;
    const z = 1 + zoom, jx = shake ? R(-1, 1) * shake * 12 : 0;
    c.translate(W / 2 + jx - px * 16, H / 2 - py * 9); c.scale(z * 1.025, z * 1.025); c.translate(-W / 2, -H / 2); SCENES[name](); c.restore();
  }
  const grainCv = document.createElement('canvas'); grainCv.width = grainCv.height = 160;
  { const g = grainCv.getContext('2d'), im = g.createImageData(160, 160); for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 14; } g.putImageData(im, 0, 0); }
  const grainPat = c.createPattern(grainCv, 'repeat');
  function grain() { c.save(); const ox = set.motion ? Math.random() * 160 | 0 : 0, oy = set.motion ? Math.random() * 160 | 0 : 0; c.translate(-ox, -oy); c.fillStyle = grainPat; c.fillRect(0, 0, W + 160, H + 160); c.restore(); }
  function wipe() { if (!set.motion) return; const w = document.getElementById('wipe'); w.classList.remove('go'); void w.offsetWidth; w.classList.add('go'); }
  function frame(now) {
    const real = (now - (last || now)) / 1000, dt = Math.min(.05, real); last = now;
    if (set.motion) t += dt;
    mix = Math.min(1, mix + real * 1.4); tension += (tensionTo - tension) * Math.min(1, dt * 3);
    zoom = cine.on && set.motion ? Math.min(.09, zoom + dt * .008) : zoom * .9;
    cheer = Math.max(0, cheer - dt * .45); if (set.motion) { px += (pxTo - px) * Math.min(1, dt * 3); py += (pyTo - py) * Math.min(1, dt * 3); } else px = py = 0;
    flash = Math.max(0, flash - dt * 2.6); shake = Math.max(0, shake - dt * 2);
    if (prev && mix < 1) { draw(prev, 1); draw(scene, mix); } else draw(scene, 1);
    // dim the backdrop behind the question board so text stays readable
    if (document.body.dataset.view === 'game' && !cine.on) { c.fillStyle = `rgba(3,4,18,${.16 + tension * .34})`; c.fillRect(0, 0, W, H); }
    const v = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.max(W, H) * .78);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${.62 + tension * .25})`); c.fillStyle = v; c.fillRect(0, 0, W, H);
    if (quality < 2) grain(); drawParts(dt);
    if (real < .25) { frames++; spent += real; }
    if (frames >= 90) { const slow = spent / frames > 1 / 42; slowRuns = slow ? slowRuns + 1 : 0; frames = spent = 0; if (slowRuns >= 2 && quality < 2) { quality++; slowRuns = 0; resize(); } }
    requestAnimationFrame(frame);
  }
  function setScene(name) { if (name === scene) return; wipe(); prev = scene; scene = name; mix = set.motion ? 0 : 1; nextBolt = t + .7; flash = 0; }

  /* ---------- audio: everything synthesised ---------- */
  let off = 0, ac = null, out = null, musicGain = null, sfxGain = null, verb = null, rainGain = null, musicTimer = null, beat = 0, noise = null;
  function build(context) {
    ac = context;
    out = ac.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 5; out.connect(ac.destination);
    musicGain = ac.createGain(); musicGain.gain.value = 2.2; musicGain.connect(out);
    sfxGain = ac.createGain(); sfxGain.gain.value = 2.2; sfxGain.connect(out);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // a generated decaying-noise impulse gives a concert-room tail
    const ir = ac.createBuffer(2, ac.sampleRate * 2.2, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const a = ir.getChannelData(ch); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / a.length, 3); }
    verb = ac.createConvolver(); verb.buffer = ir; const wet = ac.createGain(); wet.gain.value = .28; verb.connect(wet).connect(out);
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(); src.buffer = noise; src.loop = true; f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = .45;
    rainGain = ac.createGain(); rainGain.gain.value = 0; src.connect(f).connect(rainGain).connect(out); src.start();
  }
  function ctx() { if (!ac) build(new AudioContext()); if (ac.state === 'suspended') ac.resume(); return ac; }
  function tone(f, at, dur, vol, type, dest) {
    const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + off + at;
    o.type = type || 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(vol, s + .02); g.gain.exponentialRampToValueAtTime(.0001, s + dur);
    o.connect(g); g.connect(dest || sfxGain); g.connect(verb); o.start(s); o.stop(s + dur + .05);
  }
  // piano-like note: a few decaying partials through a closing filter
  function piano(f, at, dur, vol, dest) {
    const s = ac.currentTime + off + at, lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(Math.min(9000, f * 9), s); lp.frequency.exponentialRampToValueAtTime(f * 2, s + dur);
    lp.connect(dest || sfxGain); lp.connect(verb);
    [[1, 1], [2.001, .42], [3.004, .18], [4.01, .08]].forEach(([m, v], k) => { const o = ac.createOscillator(), g = ac.createGain(), d = dur / (1 + k * .6); o.type = 'sine'; o.frequency.value = f * m; g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(vol * v, s + .008); g.gain.exponentialRampToValueAtTime(.0001, s + d); o.connect(g).connect(lp); o.start(s); o.stop(s + d + .05); });
  }
  function hiss(at, dur, vol, freq, type) {
    const o = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), s = ac.currentTime + off + at;
    o.buffer = noise; f.type = type || 'lowpass'; f.frequency.setValueAtTime(freq, s); f.frequency.exponentialRampToValueAtTime(Math.max(40, freq * .25), s + dur);
    g.gain.setValueAtTime(vol, s); g.gain.exponentialRampToValueAtTime(.0001, s + dur); o.connect(f).connect(g); g.connect(sfxGain); g.connect(verb); o.start(s); o.stop(s + dur);
  }
  const SFX = {
    select: () => { piano(660, 0, .5, .09); piano(990, .05, .5, .06); },
    pop: () => tone(520, 0, .12, .05, 'sine'),
    hover: () => tone(1400, 0, .05, .015, 'sine'),
    lock: () => { tone(55, 0, 1, .2, 'sine'); piano(110, 0, 1.4, .18); piano(164.8, .02, 1.2, .1); hiss(0, .35, .1, 900); },
    suspense: () => { for (let i = 0; i < 12; i++) { tone(70 + i * 3, i * .12, .12, .11, 'sine'); hiss(i * .12, .07, .02 + i * .004, 2600, 'highpass'); } tone(220, 0, 1.5, .02, 'sawtooth'); tone(233, 0, 1.5, .02, 'sawtooth'); },
    right: () => { [523.3, 659.3, 784, 1046.5, 1318.5].forEach((f, i) => piano(f, i * .085, 1.3, .12)); applause(.25, 1.9); },
    wrong: () => { piano(233.1, 0, .9, .13); piano(220, .02, .9, .1); piano(155.6, .22, 1.4, .14); },
    life: () => { [392, 587.3, 880].forEach((f, i) => piano(f, i * .07, .8, .09)); hiss(0, .4, .04, 4000, 'highpass'); },
    whoosh: () => hiss(0, .6, .09, 2400, 'bandpass'),
    thunder: () => { hiss(.15, 2, .26, 420); hiss(.4, 1.6, .16, 170); },
    fanfare: () => { [392, 523.3, 659.3, 784, 659.3, 784, 1046.5].forEach((f, i) => { piano(f, i * .15, 1.2, .12); piano(f / 2, i * .15, 1.2, .07); }); applause(.8, 3); }
  };
  function applause(at, dur) { for (let i = 0; i < dur * 42; i++) { const d = i / 42 + Math.random() * .03; hiss(at + d, .05, .035 * Math.sin(Math.PI * Math.min(1, i / (dur * 42) * .85 + .08)), R(1100, 3200), 'bandpass'); } }
  function sfx(name) { if (!set.sfx || !ac) return; try { ctx(); SFX[name](); } catch (e) {} }
  // Original pieces. Chords are four bars of triads (Hz); steps are eighth notes.
  // Layers: pad (held chord), bass, piano arpeggio, light percussion. 'board' is the thinking bed under questions.
  const SCORE = {
    studio: { bpm: 104, steps: 8, chords: [[220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7], [164.8, 207.7, 246.9]], arp: [0, 1, 2, 1, 0, 2, 1, 2], drums: 1, pad: .8 },
    window: { bpm: 80, steps: 8, chords: [[261.6, 329.6, 392], [220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7]], arp: [0, 2, 1, 2, 0, 2, 1, 2], drums: 0, pad: 1 },
    parlor: { bpm: 132, steps: 6, chords: [[146.8, 174.6, 220], [196, 233.1, 293.7], [220, 277.2, 329.6], [146.8, 174.6, 220]], arp: [0, -1, 1, -1, 2, -1], drums: 0, pad: .8 },
    twin: { bpm: 88, steps: 8, chords: [[196, 233.1, 293.7], [155.6, 196, 233.1], [174.6, 220, 261.6], [146.8, 185, 220]], arp: [0, 1, 2, 1, 2, 1, 0, 1], drums: 0, pad: 1 },
    storm: { bpm: 66, steps: 8, chords: [[130.8, 155.6, 196], [103.8, 130.8, 155.6], [116.5, 146.8, 174.6], [98, 123.5, 146.8]], arp: [0, -1, 2, -1, 1, -1, 2, -1], drums: 0, pad: 1.2 },
    board: { bpm: 96, steps: 8, chords: [[110, 130.8, 164.8], [110, 130.8, 164.8], [87.3, 110, 130.8], [98, 123.5, 146.8]], arp: [-1, -1, -1, -1, -1, -1, 2, -1], drums: 2, pad: .7, pulse: true }
  };
  function padChord(freqs, at, dur, vol) {
    const s = ac.currentTime + off + at, f = ac.createBiquadFilter(), g = ac.createGain();
    f.type = 'lowpass'; f.frequency.setValueAtTime(700, s); f.frequency.linearRampToValueAtTime(1300, s + dur * .5); f.frequency.linearRampToValueAtTime(800, s + dur);
    g.gain.setValueAtTime(.0001, s); g.gain.linearRampToValueAtTime(vol, s + .6); g.gain.setValueAtTime(vol, s + dur - .2); g.gain.linearRampToValueAtTime(.0001, s + dur + .5);
    f.connect(g); g.connect(musicGain); g.connect(verb);
    freqs.forEach(fr => [-7, 7].forEach(cents => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; o.detune.value = cents; o.connect(f); o.start(s); o.stop(s + dur + .6); }));
  }
  function kick(at, vol) {
    const s = ac.currentTime + off + at, o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(120, s); o.frequency.exponentialRampToValueAtTime(42, s + .14);
    g.gain.setValueAtTime(vol, s); g.gain.exponentialRampToValueAtTime(.0001, s + .22); o.connect(g).connect(musicGain); o.start(s); o.stop(s + .25);
  }
  function hat(at, vol) {
    const s = ac.currentTime + off + at, o = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    o.buffer = noise; f.type = 'highpass'; f.frequency.value = 7000; g.gain.setValueAtTime(vol, s); g.gain.exponentialRampToValueAtTime(.0001, s + .045);
    o.connect(f).connect(g).connect(musicGain); o.start(s, Math.random()); o.stop(s + .05);
  }
  function pluck(f, at, vol) {
    const s = ac.currentTime + off + at, o = ac.createOscillator(), lp = ac.createBiquadFilter(), g = ac.createGain();
    o.type = 'sawtooth'; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, s); lp.frequency.exponentialRampToValueAtTime(140, s + .2);
    g.gain.setValueAtTime(vol, s); g.gain.exponentialRampToValueAtTime(.0001, s + .24); o.connect(lp).connect(g).connect(musicGain); o.start(s); o.stop(s + .26);
  }
  // Schedules one eighth-note step of a piece and returns its length in seconds.
  function note(name, n, hot) {
    const sc = SCORE[name], step = 60 / sc.bpm / 2, bar = n / sc.steps | 0, i = n % sc.steps, ch = sc.chords[bar % 4];
    if (i === 0) { padChord(ch, 0, step * sc.steps, .006 * sc.pad); piano(ch[0] / 2, 0, step * sc.steps, .08, musicGain); }
    if (sc.pulse) pluck(ch[0] / 2, 0, i % 2 ? .05 : .08 + hot * .04);
    else if (i === sc.steps / 2) piano(ch[0] / 2, 0, step * 3, .05, musicGain);
    const a = sc.arp[i];
    if (a >= 0) piano(ch[a] * (i >= sc.steps / 2 ? 2 : 1) * (sc.pulse ? 4 : 1), .005, sc.pulse ? 1.6 : 1.1, sc.pulse ? .03 : .045, musicGain);
    if (sc.steps === 6 && (i === 2 || i === 4)) { piano(ch[1], 0, .5, .03, musicGain); piano(ch[2], 0, .5, .026, musicGain); }
    if (sc.drums === 1) { if (i % 4 === 0) kick(0, .22); if (i % 2) hat(0, .02); }
    if (sc.drums === 2) { if (i % 4 === 0) kick(0, .16 + hot * .1); hat(0, i % 2 ? .012 : .022 + hot * .015); }
    return step;
  }
  let nextAt = 0, ducked = false, mood = '';
  function music() {
    clearInterval(musicTimer); musicTimer = null;
    if (!ac) return;
    if (!set.music) rainGain.gain.value = 0;
    musicTimer = setInterval(() => {
      if (document.hidden || ac.state !== 'running') return;
      rainGain.gain.setTargetAtTime(set.sfx && scene === 'storm' ? .05 : 0, ac.currentTime, .6);
      if (!set.music || ac.currentTime < nextAt) return;
      // under a question the thinking bed plays; elsewhere each scene has its own piece
      const want = document.body.dataset.view === 'game' && !cine.on ? 'board' : scene;
      if (want !== mood) { mood = want; beat = 0; }
      musicGain.gain.setTargetAtTime(ducked ? .55 : tension > .5 ? .9 : 2.2, ac.currentTime, .3);
      nextAt = ac.currentTime + note(mood, beat++, tension > .5 ? 1 : 0) - .05;
    }, 40);
  }
  function unlock() { try { const fresh = !ac; ctx(); if (fresh) music(); } catch (e) {} }
  // Renders audio without speakers so levels can be checked.
  async function measure(name) {
    const keep = [ac, out, musicGain, sfxGain, verb, rainGain, noise], octx = new OfflineAudioContext(2, 44100 * 5, 44100);
    build(octx); if (SCORE[name]) { const st = 60 / SCORE[name].bpm / 2; for (let k = 0; k < SCORE[name].steps * 2; k++) { off = k * st; note(name, k, 0); } off = 0; } else SFX[name]();
    [ac, out, musicGain, sfxGain, verb, rainGain, noise] = keep;
    const a = (await octx.startRendering()).getChannelData(0); let peak = 0, sum = 0; for (const v of a) { peak = Math.max(peak, Math.abs(v)); sum += v * v; }
    return { peak: +peak.toFixed(3), rms: +Math.sqrt(sum / a.length).toFixed(4) };
  }

  /* ---------- cutscenes ---------- */
  const cine = { on: false, shots: [], i: 0, done: null, timer: 0, typer: 0 };
  const el = id => document.getElementById(id);
  function play(shots, done) {
    parts.length = 0; Object.assign(cine, { on: true, shots, i: 0, done }); document.body.classList.add('cine'); el('cine').hidden = false; shot(); el('cineNext').focus({ preventScroll: true });
  }
  function shot() {
    const s = cine.shots[cine.i]; setScene(s.scene); zoom = 0;
    const box = el('cineText'); box.classList.remove('in'); void box.offsetWidth; box.classList.add('in');
    el('cine').classList.toggle('high', s.scene === 'parlor');
    el('cineKicker').textContent = s.kicker; el('cineTitle').textContent = s.title;
    el('cineCount').textContent = cine.shots.length > 1 ? `${cine.i + 1} / ${cine.shots.length}` : '';
    el('cineNext').textContent = cine.i === cine.shots.length - 1 ? 'Continue ▸' : 'Next ▸';
    el('cineSr').textContent = `${s.kicker}. ${s.title}. ${s.line}`;
    clearInterval(cine.typer); clearTimeout(cine.timer);
    let n = set.motion ? 0 : s.line.length; el('cineLine').textContent = s.line.slice(0, n);
    cine.typer = setInterval(() => { n++; el('cineLine').textContent = s.line.slice(0, n); if (n >= s.line.length) clearInterval(cine.typer); }, 24);
    // auto-advance leaves generous reading time after the line has typed out
    cine.timer = setTimeout(next, 4800 + s.line.length * 70);
    sfx('whoosh'); if (api.onShot) api.onShot(s);
  }
  function next() {
    if (!cine.on) return;
    const s = cine.shots[cine.i];
    if (el('cineLine').textContent.length < s.line.length) { clearInterval(cine.typer); el('cineLine').textContent = s.line; return; }
    if (cine.i < cine.shots.length - 1) { cine.i++; shot(); } else end();
  }
  function end() {
    if (!cine.on) return;
    cine.on = false; if (api.onEnd) api.onEnd(); clearInterval(cine.typer); clearTimeout(cine.timer); el('cine').hidden = true; document.body.classList.remove('cine');
    const d = cine.done; cine.done = null; if (d) d();
  }
  function abort() { cine.done = null; end(); }

  requestAnimationFrame(frame);
  const api = { get quality() { return quality; }, hold: ms => { if (!cine.on) return; clearTimeout(cine.timer); cine.timer = setTimeout(next, ms); }, duck: v => { ducked = v; if (ac) musicGain.gain.setTargetAtTime(v ? .5 : 2.2, ac.currentTime, .15); }, measure, cheer: () => { if (set.motion) cheer = 1; }, set, saveSet, setScene, burst, sfx, unlock, music, play, next, end, abort, cine,
    clear: () => { parts.length = 0; }, tension: v => { tensionTo = v; }, shake: () => { if (set.motion) shake = .7; }, get scene() { return scene; } };
  return api;
})();

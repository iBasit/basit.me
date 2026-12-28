/*
 * Space scenes for basit.me, drawn on <canvas data-scene="...">.
 * Each scene is a method below with the same name as its data-scene value.
 * A scene only animates while it is on screen, and stays still when the
 * visitor has asked for reduced motion.
 */
class Cosmos {
  constructor(canvases) {
    this.els = new Map(canvases.map((el) => [el, el.dataset.scene]));
    this.sprites = { gold: this.glow('255,205,140'), blue: this.glow('105,150,245'), rose: this.glow('240,85,135'), dark: this.glow('5,6,13'), ice: this.glow('165,225,255'), rust: this.glow('235,110,70') };
    this.clock = 0; this.shown = new Set();
    this.px = 0; this.py = 0; this.tx = 0; this.ty = 0;
    this.scatter();
    this.still = matchMedia('(prefers-reduced-motion: reduce)');
    this.still.addEventListener('change', () => this.wake());
    addEventListener('pointermove', (e) => { this.tx = e.clientX / innerWidth - 0.5; this.ty = e.clientY / innerHeight - 0.5; }, { passive: true });
    const seen = new IntersectionObserver((entries) => {
      for (const e of entries) e.isIntersecting ? this.shown.add(e.target) : this.shown.delete(e.target);
      this.wake();
    }, { rootMargin: '0px' });
    const sized = new ResizeObserver((entries) => { for (const e of entries) if (this.shown.has(e.target)) this.paint(e.target); });
    for (const el of this.els.keys()) { seen.observe(el); sized.observe(el); }
  }

  wake() {
    cancelAnimationFrame(this.frame); this.before = 0;
    for (const el of this.shown) this.paint(el);
    if (this.shown.size && !this.still.matches) this.frame = requestAnimationFrame((t) => this.run(t));
  }

  run(t) {
    this.frame = requestAnimationFrame((n) => this.run(n));
    if (this.before && t - this.before < 24) return; // about 30 frames a second is plenty for slow motion
    this.clock += this.before ? Math.min(t - this.before, 60) / 1000 : 0;
    this.before = t;
    for (const el of this.shown) this.paint(el);
  }

  paint(c) {
    const w = c.clientWidth, h = c.clientHeight, d = this.ratio = Math.min(devicePixelRatio || 1, w > 760 ? 1.5 : 2);
    if (!w) return;
    if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
    const g = c.getContext('2d'), t = this.clock, S = Math.min(w / 2, h * 0.8), name = this.els.get(c);
    g.setTransform(d, 0, 0, d, 0, 0);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = '#05060d'; g.fillRect(0, 0, w, h);
    if (name !== 'hole' && name !== 'galaxy') {
      g.fillStyle = '#dfe6ff';
      for (const [x, y, z, o] of this.back) { g.globalAlpha = o; g.fillRect(x * w, y * h, z, z); }
    }
    g.globalCompositeOperation = 'lighter';
    if (name !== 'galaxy') g.translate(w / 2, h / 2);
    const puff = (img, x, y, r, o) => { g.globalAlpha = o; g.drawImage(img, x - r, y - r, r * 2, r * 2); };
    this[name](g, S, t, puff, this.sprites, h);
    this.fade(g, name, w, h, d);
  }

  // Blend each scene into the page. Done here because CSS masks are slow on moving canvases.
  fade(g, name, w, h, d) {
    g.setTransform(d, 0, 0, d, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in';
    let f;
    if (name === 'hole') { f = g.createLinearGradient(0, h * 0.88, 0, h); f.addColorStop(0, '#000'); f.addColorStop(1, 'transparent'); }
    else if (name === 'galaxy') { f = g.createLinearGradient(0, 0, 0, 170); f.addColorStop(0, 'transparent'); f.addColorStop(1, '#000'); }
    else { g.scale(w / 2, h / 2); f = g.createRadialGradient(1, 1, 0.72, 1, 1, 1); f.addColorStop(0, '#000'); f.addColorStop(1, 'transparent'); g.fillStyle = f; g.fillRect(0, 0, 2, 2); return; }
    g.fillStyle = f; g.fillRect(0, 0, w, h);
  }

  // A soft round glow, reused for haze, dust and star cores.
  glow(rgb) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), f = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    f.addColorStop(0, 'rgba(' + rgb + ',1)'); f.addColorStop(0.35, 'rgba(' + rgb + ',.38)'); f.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = f; g.fillRect(0, 0, 128, 128); return c;
  }

  // Fixed random positions, seeded so the sky is the same on every visit.
  scatter() {
    let s = 91;
    const R = () => (s = (s * 16807) % 2147483647) / 2147483647, N = () => (R() + R() + R() - 1.5) / 1.5;
    const add = (n, f) => Array.from({ length: n }, f);
    this.sky = add(420, () => [R(), R(), R() < 0.06 ? 1.8 : 0.9, 0.25 + R() * 0.6]);
    this.back = add(70, () => [R(), R(), R() < 0.1 ? 1.7 : 0.9, 0.2 + R() * 0.5]);
    this.disc = add(1500, (_, i) => { const r = Math.pow(R(), 0.75); return [r, Math.log(r + 0.08) * 2.6 + (i % 2) * Math.PI + N() * 0.6, N() * 0.05, 0.6 + R() * 0.8]; });
    this.stream = add(1500, (_, i) => [R(), N() * (0.35 + R() * 0.65), i % 3, 0.6 + R() * 0.8]);
    this.wisps = add(260, () => [R() * 6.283, N(), R()]);
  }

  /*
   * The black hole. Light paths are traced once through curved space, in short
   * slices so the page stays responsive. Each frame then only moves the gas.
   */
  traceHole() {
    const W = innerWidth < 760 ? 230 : 380, H = Math.round(W * 1.27), D = 15, tilt = 0.115;
    const ct = Math.cos(tilt), st = Math.sin(tilt);
    const hole = this.traced = { W: W * 2, H, dark: [], gas: [], row: 0, ready: false };
    let s = 5; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    hole.rings = Array.from({ length: 64 }, () => {
      const amp = 0.45 + R() * 0.75, waves = [1, 2, 3, 5, 8].map((k) => [k, R() * 6.283, R() * 0.2]);
      return Float32Array.from({ length: 257 }, (_, i) => amp + waves.reduce((t, [k, f, m]) => t + Math.sin(i / 256 * 6.283 * k + f) * m, 0));
    });
    // Brightness and colour of one patch of gas; the side turning towards us is brighter.
    const gas = (pixel, r, angle, share) => {
      const edge = Math.min(1, (r - 2.2) * 2.6) * Math.min(1, (8.2 - r) / 3.6), hot = Math.pow(2.6 / r, 1.25);
      const v = share * edge * Math.pow(1 - 0.42 * Math.cos(angle) * Math.sqrt(2.4 / r), 2), ring = Math.min(62.99, (r - 2.2) * 10.5);
      hole.gas.push(pixel, ring, (angle / 6.283 + 2) * 256, v * (0.62 + hot) * 235, v * (0.2 + hot * 0.86) * 190, v * (0.07 + hot * hot * 0.72) * 165);
      return share * (1 - Math.min(0.85, edge));
    };
    const ray = (i, j) => {
      const u = (i + 0.5) / W * 0.78, v = (H / 2 - j - 0.5) / W * 0.78, l = Math.hypot(u, v, 1);
      let x = 0, y = D * st, z = -D * ct, a = u / l, b = (v * ct - st) / l, c = (ct + v * st) / l;
      const hh = (y * c - z * b) ** 2 + (z * a - x * c) ** 2 + (x * b - y * a) ** 2;
      const right = (j * W * 2 + W + i) * 4, left = (j * W * 2 + W - 1 - i) * 4;
      let hits = 0, shareR = 1, shareL = 1;
      for (let n = 0; n < 260; n++) {
        const q = Math.sqrt(x * x + y * y + z * z);
        if (q < 1.02) { hole.dark.push(right, left); return; }
        if (q > D + 1 && n > 20) return;
        const dt = Math.min(0.055 * q, 0.5), k = -1.5 * hh / (q * q * q * q * q) * dt;
        a += k * x; b += k * y; c += k * z;
        const nx = x + a * dt, ny = y + b * dt, nz = z + c * dt;
        if (y * ny < 0 && hits < 2) {
          const f = y / (y - ny), px = x + (nx - x) * f, pz = z + (nz - z) * f, r = Math.hypot(px, pz);
          if (r > 2.2 && r < 8.2) { const p = Math.atan2(pz, px); shareR = gas(right, r, p, shareR); shareL = gas(left, r, Math.PI - p, shareL); hits++; }
        }
        x = nx; y = ny; z = nz;
      }
    };
    const slice = () => {
      const stop = performance.now() + 10;
      while (hole.row < H && performance.now() < stop) { for (let i = 0; i < W; i++) ray(i, hole.row); hole.row++; }
      if (hole.row < H) return setTimeout(slice, 0);
      hole.gas = Float32Array.from(hole.gas);
      hole.pic = document.createElement('canvas'); hole.pic.width = W * 2; hole.pic.height = H;
      hole.ink = hole.pic.getContext('2d'); hole.img = hole.ink.createImageData(W * 2, H);
      hole.sum = new Float32Array(W * 2 * H * 4);
      hole.bloom = document.createElement('canvas'); hole.bloom.width = 60; hole.bloom.height = 38;
      hole.ready = true; hole.since = performance.now();
      this.wake();
    };
    slice();
  }

  hole(g, S, t, puff, sp, h) {
    if (!this.traced) this.traceHole();
    const w = g.canvas.clientWidth, o = this.traced;
    g.fillStyle = '#ffeedd';
    for (const [x, y, z, a] of this.sky) { g.globalAlpha = a; g.fillRect((x - 0.5) * w, (y - 0.5) * h, z, z); }
    if (!o.ready) return;
    const { gas, sum, rings } = o, out = o.img.data;
    sum.fill(0);
    const turn = rings.map((_, k) => t * 3.6 / Math.pow(2.2 + k / 10.5, 1.5) / 6.283 * 256);
    for (let i = 0; i < gas.length; i += 6) {
      const k = gas[i + 1] | 0, mix = gas[i + 1] - k, p = gas[i];
      const a = (gas[i + 2] + turn[k]) % 256, a0 = a | 0, b = (gas[i + 2] + turn[k + 1]) % 256, b0 = b | 0, A = rings[k], B = rings[k + 1];
      const v = (A[a0] + (A[a0 + 1] - A[a0]) * (a - a0)) * (1 - mix) + (B[b0] + (B[b0 + 1] - B[b0]) * (b - b0)) * mix;
      if (v > 0) { sum[p] += v * gas[i + 3]; sum[p + 1] += v * gas[i + 4]; sum[p + 2] += v * gas[i + 5]; }
    }
    for (let p = 0; p < sum.length; p += 4) {
      const r = sum[p], q = sum[p + 1], b = sum[p + 2];
      out[p] = r; out[p + 1] = q; out[p + 2] = b; out[p + 3] = Math.max(r, q, b) * 1.3;
    }
    for (const p of o.dark) out[p + 3] = 255;
    o.ink.putImageData(o.img, 0, 0);
    const phone = w < 760, ww = phone ? w * 1.7 : Math.min(w, 1500), hh = ww * o.H / o.W;
    const show = this.still.matches ? 1 : Math.min(1, (performance.now() - o.since) / 900);
    g.save(); g.translate(0, phone ? h * 0.19 : h * 0.215); g.rotate(-0.1);
    puff(sp.rust, 0, 0, ww * 0.42, 0.16 * show);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = show; g.imageSmoothingQuality = 'medium';
    g.drawImage(o.pic, -ww / 2, -hh / 2, ww, hh);
    const q = o.bloom.getContext('2d'); q.clearRect(0, 0, 60, 38); q.drawImage(o.pic, 0, 0, 60, 38);
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.38 * show; g.drawImage(o.bloom, -ww / 2, -hh / 2, ww, hh);
    g.restore();
  }

  // The spiral galaxy behind the contact section.
  buildGalaxy() {
    let s = 7;
    const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const N = () => (R() + R() + R() - 1.5) / 1.5;
    const arm = (r, k) => Math.log(r / 0.07) * 2.7 + k * Math.PI;
    const colours = ['#ffe3b8', '#ffd0a8', '#e9e6f4', '#b9d1ff', '#8fb4ff', '#ff86a8'];
    this.stars = colours.map((c) => ({ c, p: [] }));
    for (let i = 0; i < 11000; i++) {
      const bulge = i < 2400, loose = i % 6 === 0;
      let r, a, z;
      if (bulge) { r = Math.abs(N()) * 0.24; a = R() * 6.283; z = N() * 0.1 * (1 - r * 2.5); }
      else {
        r = 0.09 + Math.pow(R(), 0.8) * 0.98;
        a = loose ? R() * 6.283 : arm(r, i % 2) + N() * (0.34 + 0.2 * R()) + (i % 5 === 0 ? 1.5 : 0);
        z = N() * 0.022;
      }
      const k = bulge ? (R() < 0.6 ? 0 : 1) : r < 0.3 ? (R() < 0.5 ? 1 : 2) : R() < 0.05 ? 5 : R() < 0.35 ? 2 : R() < 0.6 ? 3 : 4;
      this.stars[k].p.push([r, a, z, R() < 0.03 ? 2.3 : 0.7 + R() * 0.7]);
    }
    this.haze = [];
    for (let i = 0; i < 230; i++) {
      const r = 0.12 + R() * 0.8;
      this.haze.push([r, arm(r, i % 2) + N() * 0.2, 0.12 + R() * 0.16, r < 0.3 ? 'gold' : 'blue', r < 0.3 ? 0.045 : 0.06]);
    }
    for (let i = 0; i < 46; i++) {
      const r = 0.28 + R() * 0.6;
      this.haze.push([r, arm(r, i % 2) + N() * 0.12, 0.02 + R() * 0.045, 'rose', 0.36]);
    }
    this.dust = [];
    for (let i = 0; i < 420; i++) {
      const r = 0.13 + R() * 0.62;
      this.dust.push([r, arm(r, i % 2) + 0.42 + N() * 0.13, 0.016 + R() * 0.034]);
    }
  }

  galaxy(g, S0, t, puff0, sp, h) {
    if (!this.stars) this.buildGalaxy();
    const w = g.canvas.clientWidth, d = this.ratio, angle = -t * 0.035, phone = w < 760;
    this.px += (this.tx - this.px) * 0.04; this.py += (this.ty - this.py) * 0.04;
    const S = phone ? w * 0.66 : Math.min(w * 0.42, 660);
    const cx = phone ? w * 0.56 : w * 0.73, cy = phone ? h * 0.78 : h * 0.52;
    const tilt = 0.5 + this.py * 0.12, lift = Math.sqrt(1 - tilt * tilt), roll = -0.42 + this.px * 0.12;
    const cr = Math.cos(roll), sr = Math.sin(roll);
    const at = (r, a, z) => {
      const x = Math.cos(a + angle) * r * S, y = Math.sin(a + angle) * r * S * tilt - z * S * lift;
      return [cx + x * cr - y * sr, cy + x * sr + y * cr];
    };
    g.setTransform(d, 0, 0, d, 0, 0);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.fillStyle = '#05060d'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#dfe6ff';
    for (const [x, y, z, o] of this.sky) { g.globalAlpha = o; g.fillRect(x * w - this.px * 14 * z, y * h - this.py * 14 * z, z, z); }
    const puff = (img, x, y, size, o) => { g.globalAlpha = o; g.drawImage(img, x - size, y - size, size * 2, size * 2); };
    g.globalCompositeOperation = 'lighter';
    puff(sp.blue, cx, cy, S * 1.15, 0.13);
    for (const [r, a, z, k, o] of this.haze) { const p = at(r, a, 0); puff(sp[k], p[0], p[1], z * S, o); }
    puff(sp.gold, cx, cy, S * 0.46, 0.36);
    g.globalCompositeOperation = 'source-over';
    for (const [r, a, z] of this.dust) { const p = at(r, a, 0); puff(sp.dark, p[0], p[1], z * S, 0.26); }
    g.globalCompositeOperation = 'lighter';
    for (const b of this.stars) {
      g.fillStyle = b.c; g.globalAlpha = 0.72;
      for (const [r, a, z, m] of b.p) { const p = at(r, a, z); g.fillRect(p[0], p[1], m, m); }
    }
    puff(sp.gold, cx, cy, S * 0.17, 0.7);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    if (!phone) {
      const e = g.createLinearGradient(w * 0.2, 0, w * 0.56, 0);
      e.addColorStop(0, 'rgba(5,6,13,.86)'); e.addColorStop(0.55, 'rgba(5,6,13,.62)'); e.addColorStop(1, 'rgba(5,6,13,0)');
      g.fillStyle = e; g.fillRect(0, 0, w * 0.56, h);
    }
    const f = g.createLinearGradient(0, h - 130, 0, h);
    f.addColorStop(0, 'rgba(5,6,13,0)'); f.addColorStop(1, '#05060d');
    g.fillStyle = f; g.fillRect(0, h - 130, w, 130);
  }

  bridge(g, S, t, puff, sp) {
    const A = [-0.56 * S, 0.17 * S], B = [0.6 * S, -0.2 * S];
    const curve = (u, k) => {
      if (k === 2) { const v = u * 1.0; return [A[0] - v * 0.36 * S + v * v * 0.1 * S, A[1] + Math.sin(v * 2.4) * 0.3 * S - v * 0.62 * S]; }
      const q = [0.02 * S, (k ? 0.36 : 0.2) * S], m = 1 - u;
      return [m * m * A[0] + 2 * m * u * q[0] + u * u * B[0], m * m * A[1] + 2 * m * u * q[1] + u * u * B[1]];
    };
    for (let i = 0; i < 60; i++) { const u = i / 59, p = curve(u, 0); puff(u < 0.5 ? sp.gold : sp.blue, p[0], p[1], 0.13 * S, 0.075); }
    for (const [u0, n, k, m] of this.stream) {
      const u = k === 2 ? u0 : (u0 + t * 0.012) % 1, p = curve(u, k), sd = (k === 2 ? 0.02 + 0.07 * u : 0.02 + 0.05 * Math.sin(u * 3.14)) * S;
      g.globalAlpha = k === 2 ? 0.8 * (1 - u) : 0.75; g.fillStyle = u < 0.45 || k === 2 ? '#ffdcae' : '#b5d0ff';
      g.fillRect(p[0] + n * sd * 0.5, p[1] + n * sd, m, m);
    }
    for (const [c, r, tilt, roll, col, spn, dir] of [[A, 0.36, 0.5, 0.5, '#ffe2bd', sp.gold, 1], [B, 0.27, 0.72, -0.7, '#bcd4ff', sp.blue, -1]]) {
      puff(spn, c[0], c[1], r * S * 1.15, 0.3);
      g.fillStyle = col; g.globalAlpha = 0.8;
      const cr = Math.cos(roll), sr = Math.sin(roll);
      for (const [q, a, z, m] of this.disc) {
        const e = dir * a - dir * t * 0.05, x = Math.cos(e) * q * r * S, y = Math.sin(e) * q * r * S * tilt + z * r * S;
        g.fillRect(c[0] + x * cr - y * sr, c[1] + x * sr + y * cr, m, m);
      }
      puff(sp.gold, c[0], c[1], r * S * 0.42, 0.95); puff(sp.gold, c[0], c[1], r * S * 0.18, 1);
    }
  }

  ring(g, S, t, puff, sp) {
    const r = 0.52 * S;
    puff(sp.gold, 0, 0, 0.5 * S, 0.28); puff(sp.gold, 0, 0, 0.2 * S, 0.9); puff(sp.gold, 0, 0, 0.1 * S, 1);
    puff(sp.gold, 0.13 * S, -0.09 * S, 0.06 * S, 0.7);
    for (let i = 0; i < 360; i++) {
      const a = i / 360 * 6.283, b = a + t * 0.04;
      const arc = 0.13 + 0.87 * Math.pow(Math.max(0, Math.cos(b - 0.7)), 1.6) + 0.72 * Math.pow(Math.max(0, Math.cos(b - 3.65)), 5);
      const q = r * (1 + 0.035 * Math.cos(2 * a + 0.6)), x = Math.cos(a) * q, y = Math.sin(a) * q * 0.96;
      puff(sp.blue, x, y, 0.1 * S, 0.055 * arc);
      puff(sp.ice, x, y, 0.028 * S * (0.6 + arc * 0.6), 0.34 * arc);
      if (arc > 0.5) puff(sp.ice, x * 1.05, y * 1.05, 0.013 * S, 0.3 * arc);
    }
    for (const [a, z] of [[0.35, 0.05], [0.98, 0.065], [3.62, 0.055]]) {
      const b = a - t * 0.04; puff(sp.ice, Math.cos(b) * r, Math.sin(b) * r * 0.96, z * S, 0.9);
    }
    for (const [x, y, a, z] of [[-0.82, -0.3, 0.9, 0.05], [0.84, 0.36, -0.7, 0.045], [-0.7, 0.44, -0.9, 0.035], [0.72, -0.5, 0.8, 0.035]]) {
      g.save(); g.translate(x * S, y * S); g.rotate(a); g.scale(1, 0.3); puff(z > 0.04 ? sp.rose : sp.blue, 0, 0, z * 1.7 * S, 0.8); g.restore();
    }
  }

  pulsar(g, S, t, puff, sp) {
    g.save(); g.rotate(-0.42 + Math.sin(t * 0.5) * 0.1);
    for (const [a, n, v] of this.wisps) {
      const e = a + t * 0.06, q = (0.42 + 0.13 * n) * S;
      puff(v < 0.5 ? sp.rose : sp.blue, Math.cos(e) * q, Math.sin(e) * q * 0.3, (0.05 + v * 0.07) * S, 0.12);
    }
    g.strokeStyle = '#a9d8ff'; g.lineWidth = 1.1;
    for (const L of [0.26, 0.4, 0.58, 0.8]) for (const side of [-1, 1]) {
      g.globalAlpha = 0.62 - L * 0.5; g.beginPath();
      for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI, q = L * S * Math.sin(a) ** 2; g.lineTo(side * Math.sin(a) * q, -Math.cos(a) * q * 1.25); }
      g.stroke();
    }
    const beat = 0.82 + 0.18 * Math.sin(t * 2.2);
    for (const dir of [-1, 1]) for (const [half, o] of [[0.15, 0.26], [0.075, 0.42], [0.022, 0.95]]) {
      const len = 0.72 * S, f = g.createLinearGradient(0, 0, 0, dir * len);
      f.addColorStop(0, 'rgba(225,244,255,1)'); f.addColorStop(0.35, 'rgba(130,190,255,.5)'); f.addColorStop(1, 'rgba(105,150,245,0)');
      g.globalAlpha = o * beat; g.fillStyle = f; g.beginPath(); g.moveTo(0, 0); g.lineTo(-half * len, dir * len); g.lineTo(half * len, dir * len); g.fill();
    }
    g.restore();
    puff(sp.ice, 0, 0, 0.3 * S, 0.6 * beat); puff(sp.ice, 0, 0, 0.1 * S, 1); puff(sp.ice, 0, 0, 0.05 * S, 1);
  }

  shells(g, S, t, puff, sp) {
    puff(sp.rust, 0, 0, 0.8 * S, 0.2);
    const step = (t * 0.05) % 1, seg = 96;
    g.lineCap = 'butt';
    for (let n = 0; n < 13; n++) {
      const v = n + step, q = (0.045 + v * 0.041) * S, fade = Math.min(1, v) * Math.max(0, 1 - v / 13.2);
      g.strokeStyle = v < 3.5 ? '#ffdca6' : v < 8 ? '#f59a70' : '#dd6680';
      for (let i = 0; i < seg; i++) {
        const a = i / seg * 6.283, b = (i + 1) / seg * 6.283;
        const lit = 0.13 + 0.87 * Math.pow(Math.max(0, Math.cos(a - 0.6)), 0.9) + 0.4 * Math.pow(Math.max(0, Math.cos(a - 3.3)), 3);
        const at = (e) => { const z = q * (1 + 0.05 * Math.cos(4 * e + 0.5) + 0.035 * Math.cos(3 * e)); return [Math.cos(e) * z * 1.16 + v * 0.006 * S, Math.sin(e) * z]; };
        const p = at(a), r = at(b);
        for (const [lw, o] of [[0.022 * S, 0.2], [1.5, 0.85]]) { g.lineWidth = lw; g.globalAlpha = Math.min(1, o * lit * fade); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(r[0], r[1]); g.stroke(); }
      }
    }
    g.save(); g.rotate(0.26);
    for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 4); const L = (i % 2 ? 0.2 : 0.34) * S; g.save(); g.scale(1, 0.022); puff(sp.gold, 0, 0, L, 1); puff(sp.ice, 0, 0, L * 0.7, 1); g.restore(); }
    g.restore();
    puff(sp.gold, 0, 0, 0.12 * S, 1); puff(sp.ice, 0, 0, 0.05 * S, 1);
  }
}

new Cosmos([...document.querySelectorAll('canvas[data-scene]')]);

// Copy the email address, for visitors without an email app.
const copy = document.getElementById('copy');
if (copy && navigator.clipboard) {
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText('i@basit.me'); copy.textContent = 'Copied'; }
    catch { // Clipboard blocked: select the address so it can be copied by hand.
      getSelection().selectAllChildren(document.querySelector('.contact .button')); copy.textContent = 'Address selected';
    }
    setTimeout(() => { copy.textContent = 'Copy address'; }, 2000);
  });
}

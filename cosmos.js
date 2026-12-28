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
    if (name !== 'galaxy') {
      g.fillStyle = '#dfe6ff';
      for (const [x, y, z, o] of this.back) { g.globalAlpha = o; g.fillRect(x * w, y * h, z, z); }
    }
    g.globalCompositeOperation = 'lighter';
    if (name !== 'galaxy') g.translate(w / 2, h / 2);
    const puff = (img, x, y, r, o) => { g.globalAlpha = o; g.drawImage(img, x - r, y - r, r * 2, r * 2); };
    this[name](g, S, t, puff, this.sprites, h);
    if (name !== 'galaxy') this.fade(g, w, h, d);
  }

  // Blend a scene into the page. Done here because CSS masks are slow on moving canvases.
  fade(g, w, h, d) {
    g.setTransform(d, 0, 0, d, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in';
    g.scale(w / 2, h / 2);
    const f = g.createRadialGradient(1, 1, 0.72, 1, 1, 1); f.addColorStop(0, '#000'); f.addColorStop(1, 'transparent');
    g.fillStyle = f; g.fillRect(0, 0, 2, 2);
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
    this.back = add(70, () => [R(), R(), R() < 0.1 ? 1.7 : 0.9, 0.2 + R() * 0.5]);
    this.disc = add(1500, (_, i) => { const r = Math.pow(R(), 0.75); return [r, Math.log(r + 0.08) * 2.6 + (i % 2) * Math.PI + N() * 0.6, N() * 0.05, 0.6 + R() * 0.8]; });
    this.stream = add(1500, (_, i) => [R(), N() * (0.35 + R() * 0.65), i % 3, 0.6 + R() * 0.8]);
    this.wisps = add(260, () => [R() * 6.283, N(), R()]);
  }

  // The spiral galaxy at the top of the page.
  buildGalaxy() {
    let s = 7;
    const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const N = () => (R() + R() + R() - 1.5) / 1.5;
    this.sky = Array.from({ length: 420 }, () => [R(), R(), R() < 0.06 ? 1.8 : 0.9, 0.25 + R() * 0.6]);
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

// Parts kit for low-poly vegetables. Units are cm, y is up, the origin is where the stem meets the soil.
// PLANTS['トマト'] = {names:[6 stage names], make(k, s)}  s = 0..5
window.PLANTS = {};
class Kit {
  constructor(seed) { this.pos = []; this.nor = []; this.col = []; this.idx = []; this.st = [[1,0,0,0, 0,1,0,0, 0,0,1,0]]; let h = 7; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0; this.sd = h; }
  // random numbers that are the same every time
  r(a = 0, b = 1) { this.sd = (this.sd * 1664525 + 1013904223) >>> 0; return a + (b - a) * this.sd / 4294967296; }
  static rgb(c) { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  mix(a, b, t) { const p = Kit.rgb(a), q = Kit.rgb(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * Math.min(1, Math.max(0, t))).toString(16).padStart(2, '0')).join(''); }
  // vary a colour a little: k.j('#4a9a4a', .08)
  j(c, v = .08) { const t = this.r(-v, v); return this.mix(c, t < 0 ? '#000000' : '#ffffff', Math.abs(t)); }
  // move / turn (degrees) / scale everything drawn inside fn. yaw = around y, tilt = lean away from vertical toward +z (after yaw), roll = around own axis z
  at({x = 0, y = 0, z = 0, yaw = 0, tilt = 0, roll = 0, s = 1, sx = 1, sy = 1, sz = 1}, fn) {
    const R = Math.PI / 180, [cy, sy_, ct, st, cr, sr] = [Math.cos(yaw * R), Math.sin(yaw * R), Math.cos(tilt * R), Math.sin(tilt * R), Math.cos(roll * R), Math.sin(roll * R)];
    // Ry * Rx * Rz * S
    const m = [(cy * cr + sy_ * st * sr) * s * sx, (-cy * sr + sy_ * st * cr) * s * sy, sy_ * ct * s * sz, x, ct * sr * s * sx, ct * cr * s * sy, -st * s * sz, y, (-sy_ * cr + cy * st * sr) * s * sx, (sy_ * sr + cy * st * cr) * s * sy, cy * ct * s * sz, z];
    const a = this.st[this.st.length - 1], o = [];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) o[i * 4 + j] = a[i * 4] * m[j] + a[i * 4 + 1] * m[4 + j] + a[i * 4 + 2] * m[8 + j] + (j === 3 ? a[i * 4 + 3] : 0);
    this.st.push(o); fn(this); this.st.pop();
  }
  // n things around a circle: fn(i, yaw in degrees)
  ring(n, fn, start = 0, jit = 8) { for (let i = 0; i < n; i++) fn(i, start + i * 360 / n + this.r(-jit, jit)); }
  // raw mesh. v = [[x,y,z]…], f = [[a,b,c]…], c = colour or one colour per vertex
  mesh(v, f, c) {
    const m = this.st[this.st.length - 1], base = this.pos.length / 3, P = v.map(([x, y, z]) => [m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]]), N = v.map(() => [0, 0, 0]);
    for (const [a, b, d] of f) {
      const [A, B, D] = [P[a], P[b], P[d]], u = B.map((q, i) => q - A[i]), w = D.map((q, i) => q - A[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      for (const i of [a, b, d]) for (let t = 0; t < 3; t++) N[i][t] += n[t];
      this.idx.push(base + a, base + b, base + d);
    }
    P.forEach((p, i) => { const l = Math.hypot(...N[i]) || 1; this.pos.push(...p); this.nor.push(...N[i].map(q => q / l)); this.col.push(...Kit.rgb(Array.isArray(c) ? c[i] : c).map(q => { q /= 255; return q <= .04045 ? q / 12.92 : ((q + .055) / 1.055) ** 2.4; })); });
  }
  // round body from a profile [[radius, y]…] bottom to top. c = colour or one per ring. o.seg = sides, o.ribs / o.rib = bumps around (pumpkin)
  lathe(pf, c, o = {}) {
    const n = o.seg || 7, v = [], f = [], C = [];
    pf.forEach(([r, y], i) => { for (let a = 0; a < n; a++) { const t = a / n * Math.PI * 2, q = r * (o.ribs ? 1 + (o.rib || .1) * Math.cos(t * o.ribs) : 1); v.push([Math.cos(t) * q, y, Math.sin(t) * q]); C.push(Array.isArray(c) ? c[i] : c); } });
    for (let i = 0; i < pf.length - 1; i++) for (let a = 0; a < n; a++) { const b = (a + 1) % n, p = i * n; if (pf[i][0]) f.push([p + a, p + n + b, p + b]); if (pf[i + 1][0]) f.push([p + a, p + n + a, p + n + b]); }
    this.mesh(v, f, C);
  }
  // egg / ball centred at x,y,z. c2 = colour of the top. o.seg sides, o.rings
  blob(x, y, z, rx, ry, rz, c, c2 = c, o = {}) {
    const g = o.rings || 5, pf = [], cs = [];
    for (let i = 0; i <= g; i++) { const t = i / g; pf.push([i === 0 || i === g ? 0 : Math.sin(t * Math.PI), -Math.cos(t * Math.PI)]); cs.push(this.mix(c, c2, t)); }
    this.at({x, y, z, sx: rx, sy: ry, sz: rz}, () => this.lathe(pf, cs, o));
  }
  // stem / vine / pod through points. radius r0 → r1
  tube(pts, r0, r1, c, c2 = c, n = 5) {
    const v = [], f = [], C = [], L = pts.length - 1;
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(L, i + 1)], d = b.map((q, t) => q - a[t]), l = Math.hypot(...d) || 1, [dx, dy, dz] = d.map(q => q / l), h = Math.abs(dy) > .9 ? [1, 0, 0] : [0, 1, 0];
      let u = [dy * h[2] - dz * h[1], dz * h[0] - dx * h[2], dx * h[1] - dy * h[0]]; const ul = Math.hypot(...u); u = u.map(q => q / ul);
      const w = [dy * u[2] - dz * u[1], dz * u[0] - dx * u[2], dx * u[1] - dy * u[0]], r = r0 + (r1 - r0) * i / L;
      for (let s = 0; s < n; s++) { const t = s / n * Math.PI * 2, x = Math.cos(t) * r, y = Math.sin(t) * r; v.push(p.map((q, e) => q + u[e] * x + w[e] * y)); C.push(this.mix(c, c2, i / L)); }
    });
    for (let i = 0; i < L; i++) for (let s = 0; s < n; s++) { const q = (s + 1) % n, a = i * n; f.push([a + s, a + q, a + n + q], [a + s, a + n + q, a + n + s]); }
    this.mesh(v, f, C);
  }
  // one leaf from x,y,z going out in direction yaw.
  // pitch 0 = flat on the ground, 90 = straight up. bend = degrees it curls down by its tip. fold = V-shape degrees (negative = cupped the other way)
  // shape: oval lance strap heart spoon lobed round. wave = ruffled edge in cm. stalk = length of bare stalk before the blade
  leaf({x = 0, y = 0, z = 0, len = 10, w = 5, yaw = 0, pitch = 40, bend = 40, fold = 15, c = '#4a9a4a', c2, vein, shape = 'oval', wave = 0, stalk = 0, stalkR, seg}) {
    const SH = {oval: t => Math.sin(Math.PI * t) ** .75, lance: t => Math.sin(Math.PI * t ** .65) ** .9, strap: t => t < .08 ? .6 + t * 5 : t > .7 ? ((1 - t) / .3) ** .7 : 1, heart: t => t < .12 ? .55 + t * 3.7 : (1 - (t - .12) / .88) ** .7, spoon: t => t < .35 ? .16 : Math.sin(Math.PI * (t - .35) / .65) ** .6, round: t => Math.sin(Math.PI * (.06 + .94 * t)) ** .5,
      lobed: t => Math.sin(Math.PI * t ** .8) ** .7 * (Math.round(t * n) % 2 ? 1 : .55)}, n = seg || (shape === 'lobed' ? 8 : 5), R = Math.PI / 180;
    c2 = c2 || this.mix(c, '#ffffff', .12); vein = vein || this.mix(c, '#ffffff', .22);
    this.at({x, y, z, yaw}, () => {
      let px = 0, py = 0; const p0 = pitch * R;
      if (stalk) { this.tube([[0, 0, 0], [0, Math.sin(p0) * stalk, Math.cos(p0) * stalk]], stalkR || w * .05, (stalkR || w * .05) * .8, vein, c, 4); px = Math.cos(p0) * stalk; py = Math.sin(p0) * stalk; }
      const v = [], f = [], C = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n, a = (pitch - bend * t) * R; if (i) { px += Math.cos(a) * len / n; py += Math.sin(a) * len / n; }
        const h = Math.max(.02, SH[shape](t)) * w / 2, up = Math.sin(fold * R) * h, sd = Math.cos(fold * R) * h, k = wave * (i % 2 ? 1 : -1), nx = -Math.sin(a), ny = Math.cos(a);
        v.push([-sd, py + ny * (up + k), px + nx * (up + k)], [0, py, px], [sd, py + ny * (up - k), px + nx * (up - k)]);
        const e = this.mix(c, c2, t); C.push(e, this.mix(vein, c2, t * .8), e);
        if (i) { const b = i * 3; f.push([b - 3, b, b + 1], [b - 3, b + 1, b - 2], [b - 2, b + 1, b + 2], [b - 2, b + 2, b - 1]); }
      }
      this.mesh(v, f, C);
    });
  }
  // compound leaf: a rib with n pairs of leaflets and one at the tip (tomato, pea, carrot…). o is passed to each leaflet
  pinnate({x = 0, y = 0, z = 0, len = 20, yaw = 0, pitch = 40, bend = 50, n = 3, lw = 4, ll = 8, c = '#4a9a4a', rib = .25, start = .3, tip = true, angle = 65, taper = .4, ...o}) {
    const R = Math.PI / 180, pts = [[0, 0, 0]], m = 6;
    for (let i = 1; i <= m; i++) { const a = (pitch - bend * i / m) * R, q = pts[i - 1]; pts.push([0, q[1] + Math.sin(a) * len / m, q[2] + Math.cos(a) * len / m]); }
    const on = t => { const i = Math.min(m - 1, Math.floor(t * m)), u = t * m - i; return pts[i].map((q, e) => q + (pts[i + 1][e] - q) * u); };
    this.at({x, y, z, yaw}, () => {
      this.tube(pts, rib, rib * .5, this.mix(c, '#ffffff', .15), c, 3);
      for (let i = 0; i < n; i++) { const t = start + (1 - start) * i / n, p = on(t), g = 1 - taper * Math.abs(i / n - .3); for (const sgn of [-1, 1]) this.leaf({x: p[0], y: p[1], z: p[2], len: ll * g, w: lw * g, yaw: sgn * angle, pitch: (pitch - bend * t) * .4 + 8, bend: 30, c, seg: 3, ...o}); }
      if (tip) { const p = pts[m]; this.leaf({x: 0, y: p[1], z: p[2], len: ll * 1.1, w: lw * 1.15, yaw: 0, pitch: pitch - bend, bend: 20, c, seg: 3, ...o}); }
    });
  }
  // flower facing tilt degrees from straight up toward yaw
  flower(x, y, z, r, n, c, center = '#f2c230', {yaw = 0, tilt = 40, cup = 25, w = .8} = {}) {
    this.at({x, y, z, yaw, tilt}, () => { this.ring(n, (i, a) => this.leaf({len: r, w: r * w, yaw: a, pitch: cup, bend: 25, fold: 8, c, c2: this.mix(c, '#ffffff', .25), vein: c, seg: 2, shape: 'round'}), 0, 0); this.blob(0, r * .12, 0, r * .28, r * .2, r * .28, center, center, {seg: 5, rings: 3}); });
  }
  // two round seed leaves on a little stem (most vegetables just after sprouting)
  sprout({h = 3, len = 2.5, w = 1.6, c = '#7cc25a', stem = '#b9d99a', shape = 'oval'} = {}) { this.tube([[0, 0, 0], [.1, h * .6, 0], [0, h, 0]], .16, .13, stem, c, 4); for (const a of [0, 180]) this.leaf({y: h, len, w, yaw: a + 20, pitch: 25, bend: 30, c, shape, seg: 3}); }
  // seeds just sown: a small patch of raked soil with a few seeds showing
  sown({c = '#d9c08a', r = 5, n = 3, size = .5} = {}) { this.lathe([[r, 0], [r * .7, r * .16], [0, r * .22]], ['#6b4a30', '#7d5a3c', '#86623f'], {seg: 8}); this.ring(n, (i, a) => this.at({yaw: a}, () => this.blob(0, r * .2, r * .32, size, size * .6, size * .75, c, c, {seg: 5, rings: 3})), 0, 20); }
}
window.buildPlant = (name, s) => { const k = new Kit(name + s); PLANTS[name].make(k, s); return {pos: new Float32Array(k.pos), nor: new Float32Array(k.nor), col: new Float32Array(k.col), idx: new Uint32Array(k.idx)}; };

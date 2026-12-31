// Cucurbits and legumes: climbers, creepers and bushy beans.
{
const D = Math.PI / 180, sin = a => Math.sin(a * D), cos = a => Math.cos(a * D), G = 137.5;
const lerp3 = (a, b, t) => a.map((q, i) => q + (b[i] - q) * t);

// Palmate leaf blade: a fan from the stalk joint. Half outline [[angle from the tip, radius]…], mirrored.
const CUC = [[0, 1.05], [28, .72], [52, .95], [84, .7], [115, .85], [162, .55]];
const GOYA = [[0, 1.08], [15, .92], [26, .42], [42, .98], [60, .92], [75, .4], [94, .78], [118, .72], [150, .3]];
const KABO = [[0, 1], [30, .86], [58, 1], [92, .86], [128, .95], [166, .72]];
const MELON = [[0, .86], [38, .9], [75, .95], [115, .95], [148, .84], [172, .4]];
const SUIKA = [[0, 1.3], [13, 1.05], [21, .5], [34, 1.05], [50, .92], [62, .36], [80, .86], [102, .74], [118, .34], [145, .5]];
const ZUK = [[0, 1.12], [15, .92], [25, .62], [41, 1.06], [58, .94], [72, .6], [92, .98], [114, .86], [134, .62], [162, .55]];
function palm(k, {x = 0, y = 0, z = 0, yaw = 0, tilt = 20, r = 10, sh, c, c2, vein, droop = .25, mid = 0}) {
  c2 = c2 || k.mix(c, '#ffffff', .1); vein = vein || k.mix(c, '#f4ffd0', .45);
  const out = [...sh.slice(1).reverse().map(([a, q]) => [-a, q]), ...sh], n = out.length, tip = out.map(([, q], i) => q > ((out[i - 1] || out[i])[1] + (out[i + 1] || out[i])[1]) / 2 + .02), v = [[0, 0, 0]], C = [vein], f = [], y0 = q => -droop * r * q * q;
  if (mid) out.forEach(([a, q], i) => { const u = q * mid; v.push([sin(a) * u * r, y0(u) + (tip[i] ? .03 : -.03) * r, cos(a) * u * r]); C.push(tip[i] ? k.mix(c, vein, .75) : k.mix(c, '#1d4a22', .12)); });
  const o = v.length; out.forEach(([a, q], i) => { v.push([sin(a) * q * r, y0(q), cos(a) * q * r]); C.push(tip[i] ? c2 : c); });
  for (let i = 0; i < n - 1; i++) { if (mid) f.push([0, 1 + i, 2 + i], [1 + i, o + i, o + i + 1], [1 + i, o + i + 1, 2 + i]); else f.push([0, 1 + i, 2 + i]); }
  k.at({x, y, z, yaw, tilt}, () => k.mesh(v, f, C));
}
// stalk from p, then a palmate blade at its end
function stalked(k, p, {yaw, len, pitch, sr = .4, sc = '#a9cc7c', ...o}) {
  const e = [p[0] + sin(yaw) * cos(pitch) * len, p[1] + sin(pitch) * len, p[2] + cos(yaw) * cos(pitch) * len];
  k.tube([p, e], sr, sr * .8, sc, sc, 3); palm(k, {x: e[0], y: e[1], z: e[2], yaw, ...o});
}
// body swept along points with a radius for each; col(i, side) → colour; flat < 1 squashes it sideways
function sweep(k, pts, rs, col, n = 6, flat = 1) {
  const v = [], f = [], C = [], L = pts.length - 1; let u = null;
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(L, i + 1)], d = b.map((q, t) => q - a[t]), l = Math.hypot(...d) || 1, [dx, dy, dz] = d.map(q => q / l);
    let h = u || (Math.abs(dy) > .9 ? [1, 0, 0] : [dz, 0, -dx]); const dt = h[0] * dx + h[1] * dy + h[2] * dz; h = [h[0] - dt * dx, h[1] - dt * dy, h[2] - dt * dz]; const ul = Math.hypot(...h); u = h.map(q => q / ul);
    const w = [dy * u[2] - dz * u[1], dz * u[0] - dx * u[2], dx * u[1] - dy * u[0]];
    for (let s = 0; s < n; s++) { const t = s / n * Math.PI * 2, r = Array.isArray(rs[i]) ? rs[i][s % 2] : rs[i], X = Math.cos(t) * r * flat, Y = Math.sin(t) * r; v.push(p.map((q, e) => q + u[e] * X + w[e] * Y)); C.push(col(i, s)); }
  });
  for (let i = 0; i < L; i++) for (let s = 0; s < n; s++) { const q = (s + 1) % n, a = i * n; f.push([a + s, a + q, a + n + q], [a + s, a + n + q, a + n + s]); }
  k.mesh(v, f, C);
}
// round fruit: angles (deg) around, profile [[radius, y]…] bottom to top; rad(a, i) multiplies, col(a, i) → colour
function skin(k, an, pf, rad, col) {
  const n = an.length, v = [], C = [], f = [];
  pf.forEach(([r, y], i) => an.forEach((a, j) => { const q = r * rad(j, i), t = a + (col.shift ? col.shift(j, i) : 0); v.push([cos(t) * q, y, sin(t) * q]); C.push(col(j, i)); }));
  for (let i = 0; i < pf.length - 1; i++) for (let a = 0; a < n; a++) { const b = (a + 1) % n, p = i * n, x = col.bumpy && (a + i) % 2; if (pf[i][0]) f.push([p + a, p + n + (x ? a : b), p + b]); if (pf[i + 1][0]) f.push([x ? p + b : p + a, p + n + a, p + n + b]); }
  k.mesh(v, f, C);
}
const steps = (n, o = 0) => Array.from({length: n}, (_, i) => o + i * 360 / n);
const ball = (r, h, g) => Array.from({length: g + 1}, (_, i) => [i === 0 || i === g ? 0 : r * Math.sin(i / g * Math.PI), h * (1 - Math.cos(i / g * Math.PI))]);
// trumpet flower of the gourd family: five pointed petals round an orange throat
function star(k, x, y, z, r, {yaw = 0, tilt = 40, cup = .45, c = '#ffd52e', deep = '#ee9a1a'} = {}) {
  k.at({x, y, z, yaw, tilt}, () => { const v = [[0, 0, 0]], C = [deep], f = []; for (let i = 0; i < 10; i++) { const q = i % 2 ? r * .55 : r; v.push([sin(i * 36) * q, r * cup * (i % 2 ? .8 : 1), cos(i * 36) * q]); C.push(i % 2 ? k.mix(c, deep, .3) : c); f.push([0, i + 1, (i + 1) % 10 + 1]); } k.mesh(v, f, C); k.blob(0, r * .16, 0, r * .16, r * .22, r * .16, deep, '#ffe88a', {seg: 4, rings: 3}); });
}
// butterfly flower of the bean family: an upright banner, two wings
function butterfly(k, x, y, z, r, {yaw = 0, tilt = -28, c = '#ffffff', wing = c, spot} = {}) {
  k.at({x, y, z, yaw, tilt}, () => {
    const o = [[-150, .45], [-95, .95], [-35, 1.05], [0, .82], [35, 1.05], [95, .95], [150, .45]], v = [[0, 0, 0], ...o.map(([a, q]) => [sin(a) * q * r, cos(a) * q * r + r * .3, -r * .12 * q])], f = []; for (let i = 1; i < 7; i++) f.push([0, i + 1, i]);
    k.mesh(v, f, [k.mix(c, '#c9b85a', .3), ...o.map(() => c)]);
    for (const s of [-1, 1]) k.mesh([[0, r * .1, 0], [s * r * .55, r * .25, r * .55], [s * r * .15, -r * .1, r * .95], [0, -r * .4, r * .3]], [[0, 1, 2], [0, 2, 3]], spot ? [wing, spot, spot, wing] : wing);
  });
}
// curly tendril
function curl(k, p, yaw, len, r, c, turns = 1.6) { const pts = [p], m = 8, X = sin(yaw), Z = cos(yaw); for (let i = 1; i <= m; i++) { const t = i / m, a = t * turns * 360, q = r * (1 - t * .55), o = len * Math.min(1, t * 1.6) + sin(a) * q; pts.push([p[0] + X * o + Z * t * r, p[1] + len * .35 * t + (1 - cos(a)) * q, p[2] + Z * o - X * t * r]); } k.tube(pts, .32, .2, c, c, 3); }
// leaf made of leaflets on a plain rib. L = [[place along rib, angle, length, width]…]
function leaflets(k, p, {yaw, len, pitch, L, c, shape = 'oval', seg = 2, rib = .3, bend = 35, lp = 12, fold = 14, vein}) {
  k.at({x: p[0], y: p[1], z: p[2], yaw}, () => {
    k.tube([[0, 0, 0], [0, sin(pitch) * len, cos(pitch) * len]], rib, rib * .7, k.mix(c, '#e8f5b0', .4), c, 3);
    for (const [t, a, l, w] of L) k.leaf({y: sin(pitch) * len * t, z: cos(pitch) * len * t, yaw: a, len: l, w, pitch: lp, bend, fold, c: k.j(c, .05), vein, shape, seg});
  });
}
const tri = (l, w) => [[1, 0, l * 1.08, w * 1.05], [.72, 78, l, w], [.72, -78, l, w]];
// flattened pod with swellings, from p in direction d (unit-ish), n beans
function pod(k, p, d, len, r, {beans = 3, c, c2 = c, flat = .6, sag = 0, n = 5, tip, lump = .22, m = 2}) {
  const g = beans * m, pts = [], rs = []; for (let i = 0; i <= g; i++) { const t = i / g; pts.push([p[0] + d[0] * len * t, p[1] + d[1] * len * t - sag * len * t * t, p[2] + d[2] * len * t]); rs.push(i === 0 ? r * .25 : i === g ? r * .08 : r * (m > 1 ? (i % 2 ? 1 + lump : 1 - lump) : 1) * (i === g - 1 ? .85 : 1)); }
  sweep(k, pts, rs, (i, s) => i === g && tip ? tip : i % 2 ? c2 : c, n, flat); return pts[g];
}
const dir = (yaw, pitch) => [sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch)];
// stems twining up an invisible net; returns the position function
function twine(k, H, w, r, c, c2, n = 2) { const at = (t, j = 0) => { t = Math.min(t, 1 - j * .09); const a = t * 520 + j * 360 / n; const q = w * Math.min(1, t * 6); return [sin(a) * q, H * t, cos(a) * q]; }; for (let j = 0; j < n; j++) { const m = Math.round(5 + H / 18), p = []; for (let i = 0; i <= m; i++) p.push(at(i / m * (1 - j * .09), j)); k.tube(p, r, r * .5, c, c2, 4); } return at; }
// round seed leaves of the gourd family with the first true leaf
const gourdSprout = (k, h, l, c, sh, r) => { k.sprout({h, len: l, w: l * .72, c, stem: '#cfe6ae', shape: 'oval'}); stalked(k, [0, h, 0], {yaw: 110, len: r * .9, pitch: 65, sr: .13, r, sh, tilt: 35, c: k.mix(c, '#3f8f3c', .35)}); };
// a crown of leaves (young gourds)
function crown(k, n, r, L, o) { k.tube([[0, 0, 0], [0, r * .5, 0]], r * .09, r * .07, '#a9cc7c', '#a9cc7c', 5); for (let i = 0; i < n; i++) { const t = i / Math.max(1, n - 1); stalked(k, [0, r * (.1 + .4 * t), 0], {yaw: i * G + 20, len: L * (1 - t * .3), pitch: 32 + t * 38, r: r * (1 - t * .35), tilt: 28 - t * 5, sr: r * .045, ...o, c: k.j(k.mix(o.c, '#a5d46a', t * .45), .05)}); } }
// creeping vines: dirs = [yaw…]; keeps leaves off the fruit in `off` = [[x, z, radius]…]
function creep(k, {dirs, len, per, r, L, stem, sr = .7, off = [], bendy = 22, leaf}) {
  const ends = []; dirs.forEach((d, j) => {
    const p = [[0, 2, 0]]; let x = 0, z = 0; const m = 6, b = (j % 2 ? 1 : -1) * bendy; for (let i = 1; i <= m; i++) { const a = d + b * Math.sin(i * 1.1); x += sin(a) * len / m; z += cos(a) * len / m; p.push([x, i === m ? 3.5 : sr + .3, z]); }
    k.tube(p, sr, sr * .55, stem, k.mix(stem, '#c8e68a', .4), 4); ends.push([p[m], d]);
    for (let i = 0; i < per; i++) { const t = (i + .7) / per * m, q = Math.min(m - 1, Math.floor(t)), a = lerp3(p[q], p[q + 1], t - q), g = 1 - .4 * i / per, yaw = d + (i % 2 ? 1 : -1) * k.r(45, 80), l = L * g * k.r(.85, 1.15), ex = a[0] + sin(yaw) * l * .5, ez = a[2] + cos(yaw) * l * .5; if (off.some(([u, w, R]) => Math.hypot(ex - u, ez - w) < R + r * g * .3)) continue; stalked(k, a, {yaw, len: l, pitch: 62, r: r * g, tilt: k.r(12, 28), sr: r * .035, ...leaf, c: k.j(k.mix(leaf.c, '#a5d46a', i / per * .4), .05)}); }
  }); return ends.filter(([p]) => !off.some(([u, w, R]) => Math.hypot(p[0] - u, p[2] - w) < R + 8));
}

PLANTS['キュウリ'] = {names: ['種まき', '発芽', '生長1', 'つるが伸びる', '花が咲く', '収穫期'], make(k, s) {
  if (s === 0) return k.sown({c: '#f3e6bd', size: .6});
  if (s === 1) return gourdSprout(k, 3.6, 3.4, '#83c95a', CUC, 1.7);
  const o = {sh: CUC, c: '#5fa844', droop: .3};
  if (s === 2) { crown(k, 5, 9, 10, o); k.tube([[0, 4, 0], [1, 15, 0], [0, 24, 1]], .6, .35, '#8fc063', '#a9d47a', 4); stalked(k, [.6, 17, 0], {...o, yaw: 200, len: 5, pitch: 30, r: 6, tilt: 45, c: '#82c257'}); stalked(k, [0, 24, 1], {...o, yaw: 40, len: 3, pitch: 50, r: 4, tilt: 35, c: '#a0d56c'}); return curl(k, [0, 24, 1], 120, 5, 2, '#b8dd80'); }
  const H = [0, 0, 0, 95, 150, 165][s], n = [0, 0, 0, 14, 24, 27][s], P = twine(k, H, 5, .9, '#7fae55', '#a9d47a');
  for (let i = 0; i < n; i++) { const t = .05 + .95 * i / (n - 1), g = 1.12 - t * .45; stalked(k, P(t, i % 2), {...o, yaw: i * G, len: 11 * g, pitch: 28, r: 14.5 * g, tilt: 42 + k.r(-8, 10), c: k.j(k.mix('#4f9a3e', '#8cc95a', t), .05)}); }
  for (let i = 0; i < 3; i++) curl(k, P(.45 + i * .27, i % 2), i * 120 + 20, 17, 3, '#b8dd80');
  if (s === 4) for (let i = 0; i < 9; i++) { const t = .14 + i * .095, a = i * G + 45, p = P(t, i % 2), e = p.map((q, u) => q + [sin(a) * 17, 0, cos(a) * 17][u]); k.tube([p, e], .3, .3, '#a9d47a', '#a9d47a', 3); star(k, ...e, 5.4, {yaw: a, tilt: 65}); if (i % 3 === 0) sweep(k, [e, [e[0], e[1] - 4, e[2]], [e[0], e[1] - 9, e[2]]], [.5, 1.1, .3], () => '#4c8a3c', 5); }
  if (s === 5) {
    for (let i = 0; i < 8; i++) { const t = .3 + i * .083, a = i * 100 + 45, p = P(t, i % 2), R = 20 - i * .5, l = [30, 28, 25, 30, 26, 28, 20, 14][i], X = sin(a), Z = cos(a), top = [p[0] * .3 + X * R, p[1] + 1, p[2] * .3 + Z * R], q = (o, d) => [top[0] + X * o, top[1] - d, top[2] + Z * o];
      k.tube([p, [top[0], top[1] + 2, top[2]], top], .45, .5, '#8fc063', '#6fa850', 3);
      sweep(k, [top, q(.6, l * .08), q(1.6, l * .35), q(1.8, l * .65), q(1, l * .92), q(.6, l)], [.5, 2, 2.8, 2.9, 2.1, .3].map(w => w * (l < 18 ? .7 : 1)), (g, u) => g > 3 ? (g > 4 ? '#c9d98a' : u % 2 ? '#7fae4c' : '#3f7a3a') : u % 2 ? '#56a048' : '#2a6c34', 6);
      if (i > 4) star(k, ...q(.6, l), 3.2, {yaw: a, tilt: 150}); }
    for (let i = 0; i < 4; i++) { const a = i * 100 + 95, p = P(.55 + i * .13, 0); star(k, p[0] + sin(a) * 18, p[1], p[2] + cos(a) * 18, 4.6, {yaw: a, tilt: 60}); }
  }
}};

PLANTS['ゴーヤ'] = {names: ['種まき', '発芽', '生長1', 'つるが伸びる', '花が咲く', '収穫期'], make(k, s) {
  if (s === 0) return k.sown({c: '#9a7446', size: .85});
  if (s === 1) { k.tube([[0, 0, 0], [.3, 3, 0], [0, 5.5, 0]], .2, .15, '#b9d98a', '#9acb62', 4); for (const a of [20, 200]) { stalked(k, [0, 4, 0], {yaw: a, len: 1.6, pitch: 35, sr: .1, r: 2.3, sh: GOYA, tilt: 20, c: '#8fd05c'}); } return stalked(k, [0, 5.5, 0], {yaw: 110, len: 1, pitch: 60, sr: .1, r: 1.5, sh: GOYA, tilt: 20, c: '#a5dc70'}); }
  const o = {sh: GOYA, c: '#74bd48', droop: .2, vein: '#d3ef9a'};
  if (s === 2) { const p = t => [Math.sin(t * 6) * 2, 30 * t, Math.cos(t * 5) * 2 - 2]; k.tube([0, .25, .5, .75, 1].map(p), .5, .25, '#8cbf5a', '#b0dc7c', 4); for (let i = 0; i < 8; i++) { const t = .1 + i * .125; stalked(k, p(t), {...o, yaw: i * G, len: 6 - t * 2, pitch: 35, r: 7.5 - t * 3, tilt: 38, sr: .2, c: k.j(k.mix(o.c, '#a8dc6c', t), .05)}); } curl(k, p(.95), 60, 6, 2, '#c3e68e'); return curl(k, p(.6), 230, 7, 2, '#c3e68e'); }
  const H = [0, 0, 0, 100, 155, 165][s], n = [0, 0, 0, 20, 36, 34][s], P = twine(k, H, 6, .6, '#7fae55', '#b0dc7c', 3);
  for (let i = 0; i < n; i++) { const t = .05 + .95 * i / (n - 1), g = 1.1 - t * .35; stalked(k, P(t, i % 3), {...o, yaw: i * G, len: 10 * g + (i % 3) * 2, pitch: 25, r: 12 * g, tilt: 46 + k.r(-10, 10), sr: .3, c: k.j(k.mix('#5fae40', '#9ad660', t), .06)}); }
  for (let i = 0; i < 3; i++) curl(k, P(.4 + i * .29, i % 3), i * 130 + 60, 17, 3, '#c9ec94', 2);
  if (s === 4) for (let i = 0; i < 10; i++) { const t = .12 + i * .09, a = i * G + 20, p = P(t, i % 3), e = [p[0] + sin(a) * 17, p[1] + 1, p[2] + cos(a) * 17]; k.tube([p, e], .22, .22, '#b0dc7c', '#b0dc7c', 3); star(k, ...e, 4.6, {yaw: a, tilt: 60, cup: .15, c: '#ffe14a', deep: '#f0a51e'}); if (i % 4 === 1) warty(k, e, 7, 1.3, '#8fce5a', '#c8ec94'); }
  if (s === 5) { for (let i = 0; i < 6; i++) { const t = [.36, .5, .6, .72, .83, .93][i], a = i * 100 + 45, p = P(t, i % 3), R = 20, l = [27, 25, 28, 24, 22, 15][i], e = [p[0] * .3 + sin(a) * R, p[1], p[2] * .3 + cos(a) * R]; k.tube([p, [e[0], e[1] + 3, e[2]], e], .35, .4, '#8cbf5a', '#6faa48', 3); warty(k, e, l, l * .165, '#1f7434', '#6cc04e'); }
    for (let i = 0; i < 4; i++) { const a = i * 100 + 95, p = P(.45 + i * .15, i % 3); star(k, p[0] + sin(a) * 19, p[1], p[2] + cos(a) * 19, 4, {yaw: a, tilt: 60, cup: .15, c: '#ffe14a'}); } }
}};
// spindle with bumps in alternate rows
function warty(k, [x, y, z], l, r, c, c2) { const g = 9, pf = [[0, -l]]; for (let i = 1; i < g; i++) { const t = i / g; pf.push([r * Math.sin(Math.PI * t ** 1.15) ** .75, -l * (1 - t)]); } pf.push([0, 0]); const col = (a, i) => i === 0 ? c2 : (a + i) % 2 ? k.mix(c2, '#ffffff', k.r(0, .15)) : c; col.bumpy = true; k.at({x, y, z, yaw: k.r(0, 90)}, () => skin(k, steps(8), pf, (a, i) => (a + i) % 2 ? k.r(1.12, 1.28) : .86, col)); }

PLANTS['カボチャ'] = {names: ['種まき', '発芽', '生長1', 'つるが伸びる', '花が咲く', '収穫期'], make(k, s) {
  if (s === 0) return k.sown({c: '#fbf3df', size: .95});
  if (s === 1) return gourdSprout(k, 4.2, 5, '#7fc25c', KABO, 2.1);
  const o = {sh: KABO, c: '#3f8a46', c2: '#5aa552', vein: '#a9cf8a', droop: .16, mid: .55};
  if (s === 2) return crown(k, 5, 11, 13, o);
  const F = s === 5 ? [[38, 44, 15.5, 1], [58, -38, 13, 2], [-52, 24, 13.5, 0]] : [];
  const ends = creep(k, {dirs: s === 3 ? [30, 150, 270] : [5, 85, 165, 235, 300], len: s === 3 ? 52 : 86, per: s === 3 ? 5 : 7, r: s === 3 ? 13 : 15, L: s === 3 ? 15 : 19, stem: '#6fa552', sr: .9, off: F.map(f => f.slice(0, 3)), leaf: o});
  for (const [p, d] of ends) curl(k, p, d, 7, 2, '#b5da7c');
  if (s !== 4) crown(k, s === 3 ? 3 : 4, 13, 20, o);
  if (s === 4) { [[10, 34], [62, 62], [118, 28], [185, 54], [262, 66], [325, 40]].forEach(([a, d], i) => { const x = sin(a) * d, z = cos(a) * d, h = i % 2 ? 21 : 25; k.tube([[x, .5, z], [x, h, z]], .5, .6, '#a9cf8a', '#a9cf8a', 4); star(k, x, h, z, 8.5, {yaw: a, tilt: 22, cup: .55, c: '#ffc41f', deep: '#f08a12'}); }); const b = [27, 25]; tie(k, ...b, 4, '#6fa552'); k.blob(b[0], 3.4, b[1], 4, 3.4, 4, '#4f8f4a', '#8fc06a', {seg: 8, rings: 4}); star(k, b[0], 6, b[1], 7, {yaw: 45, tilt: 30, cup: .6, c: '#ffc41f', deep: '#f08a12'}); }
  F.forEach(([x, z, r, t], i) => { tie(k, x, z, r, '#6fa552'); kabocha(k, x, z, r, i); });
  if (s === 5) star(k, 2, 25, 4, 7.5, {yaw: 45, tilt: 25, cup: .55, c: '#ffc41f', deep: '#f08a12'});
}};
// the piece of vine that ties a fruit on the soil to the plant
const tie = (k, x, z, r, c) => { const d = Math.hypot(x, z), q = Math.max(.3, (d - r * .5) / d); k.tube([[0, 1.5, 0], [x * q * .5 + z * .1, .9, z * q * .5 - x * .1], [x * q, 1.6, z * q]], .7, .6, c, c, 4); };
function kabocha(k, x, z, r, i) { const h = r * 1.35, pf = [[0, .1], [.5, 0], [.86, .16], [1, .42], [.93, .68], [.66, .9], [.32, .93], [0, .84]].map(([a, b]) => [a * r, b * h]); k.at({x, y: -.3, z, yaw: i * 50, tilt: 7}, () => {
  skin(k, steps(20), pf, (a, g) => a % 2 ? .9 : 1.05, (a, g) => a % 2 ? (g > 4 ? '#9db877' : '#6f9660') : g === 7 ? '#6f9660' : (a * 3 + g * 5) % 7 === 0 ? '#54805a' : '#24513a');
  sweep(k, [[0, h * .8, 0], [0, h * 1, 0], [r * .1, h * 1.14, 0], [r * .32, h * 1.24, 0], [r * .32, h * 1.24, 0]].map((q, u) => u === 4 ? [r * .36, h * 1.25, 0] : q), [r * .2, r * .13, r * .1, r * .14, .01], (g, u) => u % 2 ? '#d9c38a' : '#b99e62', 6); }); }

PLANTS['スイカ'] = {names: ['種まき', '発芽', '生長1', 'つるが伸びる', '花が咲く', '収穫期'], make(k, s) {
  if (s === 0) return k.sown({c: '#231a18', size: .65});
  if (s === 1) return gourdSprout(k, 3.4, 3.2, '#8cc46c', SUIKA, 2);
  const o = {sh: SUIKA, c: '#5f9a6a', c2: '#7fb27c', vein: '#cfe3bd', droop: .18};
  if (s === 2) return crown(k, 7, 9.5, 9, o);
  const F = s === 5 ? [[38, 42, 18], [-54, 4, 13]] : [];
  const ends = creep(k, {dirs: s === 3 ? [20, 110, 200, 290] : [40, 100, 160, 215, 280, 340], len: s === 3 ? 58 : 92, per: s === 3 ? 7 : 9, r: s === 3 ? 10.5 : 12.5, L: s === 3 ? 7 : 9, stem: '#86ac74', sr: .65, off: F, bendy: 28, leaf: o});
  for (const [p, d] of ends.slice(0, s === 5 ? 1 : 3)) curl(k, p, d, 6, 1.8, '#c3dca0');
  crown(k, s === 5 ? 3 : 4, 9, 9, o);
  if (s === 4) { for (let i = 0; i < 9; i++) { const a = i * 40 + 15, d = i % 2 ? 60 : 34; k.tube([[sin(a) * d, .5, cos(a) * d], [sin(a) * d, 10, cos(a) * d]], .3, .3, '#b5cf98', '#b5cf98', 3); star(k, sin(a) * d, 10, cos(a) * d, 4.6, {yaw: a, tilt: 25, cup: .2, c: '#fff06a', deep: '#e8b52a'}); } tie(k, 33, 33, 5, '#86ac74'); melonball(k, 33, 33, 5, 6); }
  if (s === 5) { for (const u of F) tie(k, ...u, '#86ac74'); melonball(k, F[0][0], F[0][1], 18, 9); melonball(k, F[1][0], F[1][1], 12.5, 7); star(k, 32, 8, -14, 4.2, {yaw: 60, tilt: 25, cup: .2, c: '#fff06a'}); star(k, 5, 13, -8, 4.2, {yaw: 60, tilt: 25, cup: .2, c: '#fff06a'}); }
}};
// striped ball: each stripe has its own dark and light edge, shifted ring by ring into a zigzag
function melonball(k, x, z, r, n) {
  const w = 360 / n, an = []; for (let i = 0; i < n; i++) an.push(i * w, i * w + w * .1, i * w + w * .5, i * w + w * .6);
  const g = r > 6 ? 9 : 5, col = (j, i) => i === 0 || i === g ? '#7fae52' : j % 4 === 1 || j % 4 === 2 ? '#16391f' : i % 2 ? '#7dbb50' : '#8dc65c';
  col.shift = (j, i) => (i % 2 ? 1 : -1) * w * .075;
  k.at({x, y: -.3, z, yaw: 30, tilt: 16}, () => { skin(k, an, ball(r, r * .98, g), () => 1, col); k.tube([[0, r * 1.95, 0], [r * .05, r * 2.12, 0], [r * .25, r * 2.2, r * .1], [r * .4, r * 2.1, r * .25]], r * .06, r * .035, '#8fae5a', '#7f9f56', 4); });
}

PLANTS['メロン'] = {names: ['種まき', '発芽', '生長1', 'つるが伸びる', '花が咲く', '収穫期'], make(k, s) {
  if (s === 0) return k.sown({c: '#f0dc9c', size: .5});
  if (s === 1) return gourdSprout(k, 3, 3, '#92cf66', MELON, 1.8);
  const o = {sh: MELON, c: '#5c9f43', c2: '#6cb04c', vein: '#cbe6a0', droop: .22};
  if (s === 2) return crown(k, 6, 8, 10, o);
  const F = s === 5 ? [[32, 38, 14], [48, -26, 12.5], [-42, 24, 12.5]] : [];
  const ends = creep(k, {dirs: s === 3 ? [45, 165, 285] : [0, 72, 144, 216, 288], len: s === 3 ? 46 : 72, per: s === 3 ? 6 : 8, r: s === 3 ? 9 : 11, L: s === 3 ? 10 : 12, stem: '#8fbb62', sr: .65, off: F, bendy: 20, leaf: o});
  for (const [p, d] of ends) curl(k, p, d, 6, 1.8, '#c3e08c');
  crown(k, 4, 9, 12, o);
  if (s === 4) { for (let i = 0; i < 8; i++) { const a = i * 45 + 20, d = i % 2 ? 50 : 30; k.tube([[sin(a) * d, .5, cos(a) * d], [sin(a) * d, 13, cos(a) * d]], .3, .3, '#c3e08c', '#c3e08c', 3); star(k, sin(a) * d, 13, cos(a) * d, 5, {yaw: a, tilt: 25, cup: .3, c: '#ffd83a'}); } tie(k, 25, 25, 4, '#8fbb62'); k.blob(25, 4, 25, 3.8, 4.4, 3.8, '#a9cc7c', '#cfe3a2', {seg: 7, rings: 4}); }
  F.forEach(([x, z, r], i) => { tie(k, x, z, r, '#8fbb62'); netted(k, x, z, r * .95, i); });
}};
// pale melon under a raised cork net, with the T-shaped piece of vine
function netted(k, x, z, r, i) { k.at({x, y: -.2, z, yaw: i * 40 + 20, tilt: 10}, () => {
  k.blob(0, r, 0, r, r, r, '#93ab69', '#b3c585', {seg: 12, rings: 7});
  const n = 12, g = 8, w = 360 / n, h = 1.045, v = [], f = [];
  for (let a = 0; a < n; a++) for (let j = 0; j <= g; j++) { const t = .07 + .86 * j / g, q = Math.sin(t * Math.PI) * r * h, y = r - Math.cos(t * Math.PI) * r * h, m = a * w + ((a + j) % 2 ? w / 2 : -w / 2) * .97, e = .04 * r / q / D; v.push([cos(m - e) * q, y, sin(m - e) * q], [cos(m + e) * q, y, sin(m + e) * q]); if (j) { const b = v.length - 4; f.push([b, b + 2, b + 3], [b, b + 3, b + 1]); } }
  k.mesh(v, f, '#f3f1d8');
  k.tube([[0, r * 1.95, 0], [0, r * 2.3, 0]], r * .07, r * .06, '#7fa552', '#7fa552', 4); k.tube([[-r * .45, r * 2.36, 0], [0, r * 2.28, 0], [r * .45, r * 2.36, 0]], r * .07, r * .07, '#8fb55c', '#8fb55c', 4); }); }

PLANTS['ズッキーニ'] = {names: ['種まき', '発芽', '生長1', '生長2', '花が咲く', '収穫期'], make(k, s) {
  if (s === 0) return k.sown({c: '#f6ecc8', size: .8});
  if (s === 1) return gourdSprout(k, 3.6, 4.6, '#76bd58', ZUK, 2.1);
  const o = {sh: ZUK, c: '#3d8a48', c2: '#4f9a50', vein: '#c5d9b8', droop: .16, mid: .55}, n = [0, 0, 5, 8, 11, 13][s], r = [0, 0, 11, 19, 24, 26][s], L = [0, 0, 14, 36, 52, 60][s];
  k.tube([[0, 0, 0], [0, r * .3, 0]], r * .17, r * .13, '#9cc47c', '#a9cf8a', 7);
  for (let i = 0; i < n; i++) { const t = i / (n - 1); stalked(k, [0, r * (.1 + .2 * t), 0], {...o, yaw: i * G + 90, len: L * (1 - t * .35), pitch: (s === 5 ? 54 : 38) + t * 34, r: r * (1 - t * .4), tilt: 30 - t * 8, sr: r * .05, sc: '#b5d694', c: k.j(k.mix(o.c, '#7fbd58', t * .6), .05)}); }
  const Z = {c: '#ffc21c', deep: '#ee8412', cup: .75};
  if (s === 4) { [[45, 18, 40], [150, 16, 36], [270, 17, 42]].forEach(([a, d, h]) => { const e = [sin(a) * d, h, cos(a) * d]; k.tube([[0, 4, 0], e], .7, .8, '#a9cf8a', '#a9cf8a', 4); star(k, ...e, 9.5, {yaw: a, tilt: 25, ...Z}); }); for (const a of [20, 85, 200]) courgette(k, a, 13, 1.7, Z); }
  if (s === 5) { for (const [a, l] of [[28, 33], [75, 29], [135, 31], [215, 28], [310, 31]]) courgette(k, a, l, 4.4, Z); star(k, 5, 50, 5, 9.5, {yaw: 45, tilt: 25, ...Z}); k.tube([[0, 4, 0], [5, 50, 5]], .7, .8, '#a9cf8a', '#a9cf8a', 4); }
}};
function courgette(k, a, l, r, Z) { const q = (d, y) => [sin(a) * d, y, cos(a) * d], b = l * .16; sweep(k, [q(1, r), q(b, r * 1.35), q(b + l * .06, r * 1.4), q(b + l * .3, r * 1.45), q(b + l * .7, r * 1.7), q(b + l * .93, r * 2.05), q(b + l, r * 2.2)], [r * .35, r * .4, r * .78, r * .9, r * 1.05, r * .85, r * .3], (i, s) => i < 2 ? '#b5d694' : i === 6 ? '#a5c878' : (i * 3 + s * 2) % 5 === 0 ? '#8cc070' : s % 2 ? '#3f8a45' : '#276334', 8); star(k, ...q(b + l * .97, r * 2.15), r * (l < 20 ? 3.6 : 1.55), {yaw: a, tilt: 66, ...Z}); }

PLANTS['エダマメ'] = {names: ['種まき', '発芽', '生長1', '生長2', '花が咲く', '収穫期'], make(k, s) {
  if (s === 0) return k.sown({c: '#c9d98a', size: .85, n: 3});
  if (s === 1) { k.tube([[0, 0, 0], [.2, 2.5, 0], [0, 4.6, 0]], .32, .28, '#cfe3a0', '#a9d47a', 5); for (const a of [20, 200]) k.at({y: 4, yaw: a, tilt: 55}, () => k.blob(0, 1.5, 0, 1, 1.7, .5, '#b5d978', '#d3e89a', {seg: 6, rings: 4})); for (const a of [110, 290]) k.leaf({y: 4.6, yaw: a, len: 3.2, w: 2.4, pitch: 48, bend: 35, c: '#6fbf52', shape: 'heart', seg: 3}); return; }
  const H = [0, 0, 16, 36, 48, 52][s], n = [0, 0, 5, 12, 19, 14][s], l = [0, 0, 7.5, 11.5, 12.5, 12][s], B = [0, 0, 1, 3, 5, 5][s], c = s === 5 ? '#6cae45' : '#4a9a48';
  const st = Array.from({length: B}, (_, j) => { const a = j * 90 + 5, q = j ? H * .3 : 0, h = j ? H * .78 : H; return t => [sin(a) * q * Math.min(1, t * 1.4), h * t, cos(a) * q * Math.min(1, t * 1.4)]; });
  st.forEach((P, j) => k.tube([0, .35, .7, 1].map(P), j ? .8 : 1.1, .5, '#8aa85a', '#94c266', 5));
  for (let i = 0; i < n; i++) { const j = i % B, u = Math.floor(i / B) / Math.max(1, Math.ceil(n / B) - 1), t = (s === 5 ? .62 : .3) + (s === 5 ? .38 : .7) * u, yaw = B > 1 && j ? j * 90 + 5 + (Math.floor(i / B) - 1) * 85 : i * G; leaflets(k, st[j](t), {yaw, len: l * (1.1 - u * .35), pitch: 42 + u * 20, L: tri(l * (1 - u * .25), l * .74 * (1 - u * .25)), c: k.j(k.mix(c, '#8ccb5c', u * .5), .06), shape: 'heart', seg: 3, lp: 8, bend: 45, rib: .35}); }
  if (s === 4) for (let i = 0; i < 16; i++) { const j = i % B, a = i * G, p = st[j](.45 + (i % 4) * .15); butterfly(k, p[0] + sin(a) * 4, p[1] + 2, p[2] + cos(a) * 4, 2.6, {yaw: a, c: i % 2 ? '#d9b3ee' : '#f6ecff', wing: '#f6ecff'}); }
  if (s === 5) for (let i = 0; i < 22; i++) { const j = i % B, P = st[j], t = .2 + (i % 6) * .12, a = j ? j * 90 + 5 + (i % 3 - 1) * 62 : i * G, d = dir(a, 12 - (i % 3) * 14), len = 11; fuzzy(k, P(t), d, len); }
}};
// plump hairy soybean pod
function fuzzy(k, p, d, len) { const c = k.j('#a9d25c', .06); pod(k, p, d, len, 1.8, {beans: 3, c: k.mix(c, '#5f9a35', .3), c2: k.mix(c, '#f3f9c4', .25), flat: .7, sag: .35, n: 5, lump: .2, tip: '#8a8a3c'}); for (let i = 0; i < 5; i++) { const t = .2 + i * .15, q = [p[0] + d[0] * len * t, p[1] + d[1] * len * t - .35 * len * t * t, p[2] + d[2] * len * t], a = i * 140; k.mesh([[q[0] - .25, q[1] + 1.2, q[2]], [q[0] + .25, q[1] + 1.2, q[2]], [q[0] + sin(a) * .7, q[1] + 2.3, q[2] + cos(a) * .7]], [[0, 1, 2]], '#f1f5cf'); } }

PLANTS['インゲン'] = {names: ['種まき', '発芽', '生長1', 'つるが伸びる', '花が咲く', '収穫期'], make(k, s) {
  if (s === 0) return k.sown({c: '#f7f1e6', size: .9});
  if (s === 1) { k.tube([[0, 0, 0], [.3, 3, 0], [0, 6, 0]], .35, .25, '#cfe3a0', '#94cb62', 5); for (const a of [20, 200]) { k.at({x: sin(a) * .5, y: 4, z: cos(a) * .5, yaw: a, tilt: 120}, () => k.blob(0, .8, 0, .5, 1, .35, '#e8e2b8', '#cfd98a', {seg: 5, rings: 3})); k.leaf({y: 6, yaw: a, len: 5, w: 4.6, pitch: 30, bend: 45, stalk: 1.2, stalkR: .13, c: '#6cb84e', shape: 'heart', seg: 4}); } return; }
  const c = '#3f8c40';
  if (s === 2) { const P = t => [Math.sin(t * 8) * 1.5 * t, 28 * t, Math.cos(t * 7) * 1.5 * t]; k.tube([0, .2, .4, .6, .8, 1].map(P), .6, .3, '#7fb357', '#a9d47a', 4); for (let i = 0; i < 5; i++) { const t = .22 + i * .18; leaflets(k, P(t), {yaw: i * G, len: 7 - i * .8, pitch: 35, L: tri(8 - i * 1.1, 7 - i), c: k.mix(c, '#8ccb5c', t * .6), shape: 'heart', seg: 3, bend: 50}); } return; }
  const H = [0, 0, 0, 105, 160, 170][s], n = [0, 0, 0, 13, 22, 22][s], P = twine(k, H, 6, .75, '#7fb357', '#a9d47a');
  for (let i = 0; i < n; i++) { const t = .05 + .95 * i / (n - 1), g = 1.1 - t * .45; leaflets(k, P(t, i % 2), {yaw: i * G, len: 13 * g, pitch: 22, L: tri(14 * g, 12.5 * g), c: k.j(k.mix(c, '#7cc254', t * .8), .05), shape: 'heart', seg: 3, lp: -18, bend: 50, rib: .35}); }
  if (s >= 4) for (let i = 0; i < (s === 4 ? 9 : 2); i++) { const t = s === 4 ? .15 + i * .1 : .74 + i * .1, a = i * G + 60, p = P(t, i % 2), e = [p[0] + sin(a) * 21, p[1] + 5, p[2] + cos(a) * 21]; k.tube([p, e], .3, .25, '#a9d47a', '#a9d47a', 3); for (const u of [0, 1, 2]) butterfly(k, e[0] - sin(a) * u * 4, e[1] + 1 - u * .3, e[2] - cos(a) * u * 4, 3.3 - u * .3, {yaw: a + (u - 1) * 60, c: '#ffffff', wing: '#f4dff2'}); }
  if (s === 5) for (let i = 0; i < 8; i++) { const t = .32 + i * .085, a = i * 100 + 45, p = P(t, i % 2), R = 19, e = [p[0] * .4 + sin(a) * R, p[1] + 2, p[2] * .4 + cos(a) * R]; k.tube([p, e], .35, .35, '#a9d47a', '#a9d47a', 3); for (const u of i % 4 ? [-1, 1] : [-1, 0, 1]) { const l = k.r(21, 27); beanpod(k, e, a + 90 * u, l, u ? 4 : .5); } }
}};
// long, slim, slightly sickle-shaped snap bean
function beanpod(k, e, a, l, o) { const c = k.j('#c4ec7c', .04), q = [[0, 0], [.5, .12], [1, .4], [1.1, .7], [.7, .93], [.3, 1.04]].map(([d, y]) => [e[0] + sin(a) * d * o, e[1] - y * l, e[2] + cos(a) * d * o]); sweep(k, q, [.4, 1.2, 1.45, 1.4, 1, .06], (i, s) => i === 0 ? '#6fa548' : s % 2 ? c : k.mix(c, '#eefac0', .35), 5, .8); }

PLANTS['ラッカセイ'] = {names: ['種まき', '発芽', '生長1', '枝が広がる', '花が咲く', '収穫期'], make(k, s) {
  if (s === 0) return k.sown({c: '#b5563a', size: .8});
  const four = (l, w) => [[1, 28, l, w], [1, -28, l, w], [.62, 72, l * .92, w * .92], [.62, -72, l * .92, w * .92]];
  if (s === 1) { k.tube([[0, 0, 0], [0, 2.4, 0]], .4, .3, '#e0dcae', '#a9cf7a', 5); for (const a of [20, 200]) k.at({y: .9, yaw: a, tilt: 65}, () => k.blob(0, .9, 0, .75, 1.1, .5, '#e6d6a8', '#cfd48f', {seg: 5, rings: 3})); for (const a of [100, 240]) leaflets(k, [0, 2.4, 0], {yaw: a, len: 2, pitch: 45, L: four(2.1, 1.5), c: '#7cc258', shape: 'round', rib: .1}); return; }
  const B = [0, 0, 3, 6, 8, 8][s], R = [0, 0, 7, 17, 22, 22][s], m = [0, 0, 2, 3, 3, 3][s], l = [0, 0, 4.4, 6.4, 7, 7][s], c = s === 5 ? '#5fa544' : '#4c9e4a', H = [0, 0, 8, 14, 17, 16][s];
  k.ring(B, (b, a) => { const p = [[0, 0, 0], [sin(a) * R * .4, H * .3, cos(a) * R * .4], [sin(a) * R, H * .5, cos(a) * R]]; k.tube(p, .7, .4, '#a9a865', '#94c266', 4); for (let i = 0; i < m; i++) { const t = (i + 1) / m, q = t < .4 ? lerp3(p[0], p[1], t / .4) : lerp3(p[1], p[2], (t - .4) / .6); leaflets(k, q, {yaw: a + (i === m - 1 ? 0 : i % 2 ? 60 : -60), len: l * 1.1, pitch: 58 - t * 12, L: four(l, l * .68), c: k.j(k.mix(c, '#84c85c', t * .4), .06), shape: 'round', lp: 14, bend: 22, rib: .28}); } });
  for (let i = 0; i < (s > 2 ? 4 : 2); i++) leaflets(k, [0, H * .4, 0], {yaw: i * 95 + 30, len: H * .55, pitch: 72, L: four(l * .95, l * .65), c: k.j('#74bd52', .05), shape: 'round', lp: 16, bend: 22, rib: .28});
  if (s >= 4) for (let i = 0; i < (s === 4 ? 13 : 3); i++) { const a = i * G + 30, d = 9 + (i % 4) * 4, h = H + 1 - (i % 4) * 2; k.tube([[sin(a) * d * .5, 3, cos(a) * d * .5], [sin(a) * d, h, cos(a) * d]], .25, .2, '#cfd98a', '#cfd98a', 3); butterfly(k, sin(a) * d, h + .5, cos(a) * d, 3, {yaw: a, tilt: -50, c: '#ffd02a', wing: '#ffe04a'}); }
  if (s === 5) k.ring(8, (i, a) => { const d = 24.5 + (i % 3) * 2, x = sin(a) * d, z = cos(a) * d; k.at({x, z}, () => k.lathe([[6, -.2], [4.2, 1], [0, 1.5]], ['#6b4a30', '#7d5a3c', '#8a6442'], {seg: 7})); k.tube([[sin(a) * 15, 5, cos(a) * 15], [sin(a) * 21, 7, cos(a) * 21], [x, 3, z]], .3, .3, '#b59a5c', '#c9ab66', 3); peanut(k, x, 2.3, z, a + (i % 2 ? 60 : -50), 11.5); }, 0, 5);
}};
// peanut shell: two swellings, a waist, a net of dents
function peanut(k, x, y, z, yaw, l) { const r = l * .21; k.at({x, y, z, yaw}, () => sweep(k, [-.5, -.42, -.24, -.02, .2, .4, .52].map((t, i) => [0, [0, 0, .1, 0, .2, .3, .3][i], t * l]), [.05, r * .7, r * 1.05, r * .72, r * 1.12, r * .85, .05], (i, s) => (i + s) % 2 ? '#c79a55' : '#f0d398', 6)); }

PLANTS['ソラマメ'] = {names: ['種まき', '発芽', '生長1', '枝がふえる', '花が咲く', '収穫期'], make(k, s) {
  if (s === 0) { k.sown({n: 0}); return k.at({y: .9, yaw: 40}, () => { k.blob(0, .7, 0, 1.6, 1.25, .7, '#9ab06a', '#c3d08c', {seg: 8, rings: 5}); k.blob(0, 1.75, 0, .9, .25, .35, '#2a2422', '#2a2422', {seg: 5, rings: 3}); }); }
  const four = (l, w, n = 2) => Array.from({length: n}, (_, i) => [[1 - i * .42, 42 + i * 25, l, w], [1 - i * .42, -42 - i * 25, l, w]]).flat(), c = '#6fa57c';
  if (s === 1) { k.tube([[0, 0, 0], [.3, 3, 0], [0, 6, 0]], .55, .4, '#c3a08c', '#9cc47c', 4); for (const [y, a] of [[3.4, 20], [5, 200], [6, 100]]) leaflets(k, [0, y, 0], {yaw: a, len: 1.2, pitch: 40, L: four(3.2, 2.4, 1), c: '#84bb82', rib: .15, seg: 3}); return; }
  const B = [0, 0, 2, 4, 5, 5][s], H = [0, 0, 19, 46, 78, 86][s], n = [0, 0, 4, 5, 6, 5][s], l = [0, 0, 6, 9, 10.5, 11][s];
  for (let j = 0; j < B; j++) { const a = j * 360 / B + 18, h = H * (1 - (j % 3) * .07), P = t => { const q = 3 + h * .17 * t ** .8; return [sin(a) * q, h * t, cos(a) * q]; };
    k.tube([[0, 0, 0], P(.12), P(.55), P(1)], 1.25, .6, '#a9b87c', '#a5cc84', 4);
    for (let i = 0; i < n; i++) { const t0 = s === 5 ? .5 : .16, t = t0 + (1 - t0) * i / (n - 1), g = 1.05 - Math.abs(t - .5) * .7; leaflets(k, P(t), {yaw: a + (i % 2 ? 100 : -80) + i * 14, len: l * .75 * g, pitch: 30 + t * 35, L: four(l * g, l * .56 * g, s === 5 && i < 2 ? 1 : 2), c: k.j(k.mix(c, '#94c886', t * .6), .05), rib: .35, lp: 20, bend: 35}); }
    if (s === 4) for (let i = 0; i < 4; i++) { const p = P(.36 + i * .15); for (const u of [0, 1, 2]) { const b = a + i * 70 + u * 120; butterfly(k, p[0] + sin(b) * 3, p[1] + 1, p[2] + cos(b) * 3, 3.7, {yaw: b, c: '#ffffff', wing: '#ffffff', spot: '#1c1420'}); } }
    if (s === 5) for (let i = 0; i < (j % 2 ? 3 : 4); i++) { const p = P(.2 + i * .125), b = a + i * 125 - 40; broad(k, [p[0] + sin(b) * .8, p[1], p[2] + cos(b) * .8], dir(b, 52), 17 - i * 1.2); }
  }
}};
// fat pod pointing at the sky
function broad(k, p, d, l) { const e = pod(k, p, d, l, 2.3, {beans: 3, c: '#6fb944', c2: '#9ada62', flat: .75, sag: -.18, n: 5, lump: .1, tip: '#3f4a2a'}); k.tube([e, [e[0], e[1] + 1.4, e[2]]], .3, .1, '#4a4a2a', '#2a2a1c', 3); }

// fl(i) = flower colours [standard, wing] of the i-th flower, hang(k, point, yaw, i) draws one ripe pod
const peaVine = (fl, hang) => ({names: ['種まき', '発芽', '生長1', 'つるが伸びる', '花が咲く', '収穫期'], make(k, s) {
  if (s === 0) return k.sown({c: '#a5c46c', size: .72, n: 4});
  const c = '#6cae86', four = (l, w, n) => Array.from({length: n}, (_, i) => [[.9 - i * .4, 68, l, w], [.9 - i * .4, -68, l, w]]).flat(), T = '#b9dfae';
  const pea = (p, yaw, l, n, cc, tend = 1) => { leaflets(k, p, {yaw, len: l * 1.5, pitch: 28, L: four(l, l * .66, n), c: cc, rib: l * .035, lp: -22, bend: 25}); for (const u of [-1, 1]) k.leaf({x: p[0], y: p[1], z: p[2], yaw: yaw + u * 50, len: l * .75, w: l * .6, pitch: 35, bend: 30, c: k.mix(cc, '#ffffff', .1), shape: 'heart', seg: 2}); if (tend) curl(k, [p[0] + sin(yaw) * l * 1.32, p[1] + l * .7, p[2] + cos(yaw) * l * 1.32], yaw, l * .8, l * .24, T); };
  if (s === 1) { k.tube([[0, 0, 0], [.3, 2.5, 0], [0, 5, 0]], .22, .16, '#cfe3b0', '#94cb8a', 4); for (const [y, a] of [[2.6, 20], [4, 200], [5, 110]]) leaflets(k, [0, y, 0], {yaw: a, len: 1, pitch: 45, L: four(2, 1.5, 1), c: '#84c792', rib: .1}); return; }
  if (s === 2) { for (const [j, h] of [[0, 24], [1, 17]]) { const P = t => [(j ? -5 : 3) * t + Math.sin(t * 6), h * t, (j ? 4 : -2) * t]; k.tube([0, .33, .66, 1].map(P), .45, .3, '#94c48a', T, 4); for (let i = 0; i < 4 - j; i++) pea(P(.3 + i * .23), i * 180 + 30 + j * 80, 4.6 - i * .35, 1, k.j(c, .06), i > 1); } return; }
  const H = [0, 0, 0, 90, 140, 150][s], n = [0, 0, 0, 12, 17, 16][s], P = twine(k, H, 7, .55, '#8fc08c', T, 3);
  for (let i = 0; i < n; i++) { const t = .06 + .94 * i / (n - 1); pea(P(t, i % 3), i * G, 11.5 * (1.1 - t * .35), t > .9 ? 1 : 2, k.j(k.mix(c, '#94cf96', t * .7), .05), i % 3 === 0); }
  if (s >= 4) for (let i = 0; i < (s === 4 ? 13 : 3); i++) { const t = s === 4 ? .16 + i * .066 : .8 + i * .06, a = i * G + 70, p = P(t, i % 3), e = [p[0] + sin(a) * 14, p[1] + 5, p[2] + cos(a) * 14]; k.tube([p, e], .28, .22, T, T, 3); const [c1, c2] = fl(i); butterfly(k, ...e, 4.8, {yaw: a, c: c1, wing: c2}); }
  if (s === 5) for (let i = 0; i < 10; i++) { const t = .22 + i * .068, a = i * 100 + 45, p = P(t, i % 3), e = [p[0] * .4 + sin(a) * 17, p[1] + 3, p[2] * .4 + cos(a) * 17]; k.tube([p, e], .28, .25, T, T, 3); hang(k, e, a, i); }
}});
PLANTS['エンドウ'] = peaVine(i => i % 3 ? ['#f3a6d0', '#c2387f'] : ['#ffffff', '#fff0f6'], (k, e, a) => snow(k, e, a, k.r(17, 20)));
PLANTS['スナップエンドウ'] = peaVine(() => ['#ffffff', '#f4f8e6'], (k, e, a) => snap(k, e, a, k.r(15, 17)));
// sugar snap pod: round and plump, the peas bulge through the closed pod
function snap(k, [x, y, z], a, l) { const c = k.j('#86cc50', .04); pod(k, [x, y, z], [sin(a) * .16, -.98, cos(a) * .16], l, 2.3, {beans: 4, c, c2: k.mix(c, '#e4f7b0', .5), flat: .82, n: 4, lump: .2, tip: '#5f9040'}); k.at({x, y, z, yaw: a}, () => { for (const u of [0, 180]) k.leaf({yaw: u, len: 2.4, w: 2, pitch: -25, bend: 40, c: '#8fcf9a', seg: 2, shape: 'lance'}); }); }
// flat pea pod: a thin blade hanging edge-on to the stem, with pea bumps and a little cap
function snow(k, [x, y, z], a, l) { k.at({x, y, z, yaw: a + 20}, () => { const w = l * .17, y0 = [0, .1, .28, .5, .72, .9, 1], ww = [.15, .75, 1, 1.05, 1, .65, .05]; const v = [], C = [], f = []; y0.forEach((t, i) => { const q = w * ww[i], o = Math.sin(t * 3.1) * l * .05, b = [.1, .3, .75, .5, .85, .35, .05][i]; v.push([-q + o, -t * l, 0], [o, -t * l, b], [q + o, -t * l, 0], [o, -t * l, -b]); C.push('#8fd45a', i % 2 ? '#a9dc68' : '#c9ef8c', '#8fd45a', i % 2 ? '#a9dc68' : '#c9ef8c'); if (i) for (let u = 0; u < 4; u++) { const g = i * 4, h = (u + 1) % 4; f.push([g - 4 + u, g + u, g + h], [g - 4 + u, g + h, g - 4 + h]); } }); k.mesh(v, f, C); for (const u of [0, 180]) k.leaf({yaw: u + 90, len: 2.6, w: 1.8, pitch: -20, bend: 40, c: '#8fcf9a', seg: 2, shape: 'lance'}); }); }
}

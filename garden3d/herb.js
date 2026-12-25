// Onion family, asparagus and leafy herbs.
{
const R = Math.PI / 180;
// points going out along +z in the local frame: starts at pitch, curls down by bend degrees
const arc = (len, pitch, bend, n, pow = 1) => { const p = [[0, 0, pitch * R]]; for (let i = 1; i <= n; i++) { const a = (pitch - bend * (i / n) ** pow) * R, q = p[i - 1]; p.push([q[0] + Math.sin(a) * len / n, q[1] + Math.cos(a) * len / n, a]); } return p; };
const ramp = (k, cs, t) => { const u = t * (cs.length - 1), i = Math.min(cs.length - 2, Math.floor(u)); return k.mix(cs[i], cs[i + 1], u - i); };
// flat grass blade ending in a point. keel > 0 folds it along the middle. 2 (or 4) triangles per step
const blade = (k, {x = 0, y = 0, z = 0, yaw = 0, len, w, pitch = 75, bend = 40, seg = 4, cs, keel = 0, pow = 1.4}) => k.at({x, y, z, yaw}, () => {
  const v = [], f = [], C = [], p = arc(len, pitch, bend, seg, pow), m = keel ? 3 : 2;
  p.forEach(([py, pz, a], i) => {
    const t = i / seg, c = ramp(k, cs, t); if (i === seg) { v.push([0, py, pz]); C.push(c); return; }
    const h = w / 2 * (t < .15 ? .75 : 1 - Math.max(0, t - .45) * .75), u = Math.sin(keel * R) * h, d = Math.cos(keel * R) * h, e = [py + Math.cos(a) * u, pz - Math.sin(a) * u];
    v.push([-d, ...e]); C.push(c); if (keel) { v.push([0, py, pz]); C.push(k.mix(c, '#ffffff', .2)); } v.push([d, ...e]); C.push(keel ? k.mix(c, '#12361c', .14) : c);
  });
  for (let i = 0; i < seg; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; if (i === seg - 1) f.push([a, seg * m, a + 1]); else f.push([a, b, b + 1], [a, b + 1, a + 1]); }
  k.mesh(v, f, C);
});
// hollow round leaf: slim foot, swollen middle, pointed tip. rs = radius at each step
const quill = (k, {x = 0, y = 0, z = 0, yaw = 0, len, pitch = 80, bend = 20, rs, cs, n = 4, pow = 1.4}) => k.at({x, y, z, yaw}, () => {
  const L = rs.length, p = arc(len, pitch, bend, L, pow), v = [], f = [], C = [];
  rs.forEach((r, i) => { const [py, pz, a] = p[i], c = ramp(k, cs, i / L); for (let s = 0; s < n; s++) { const t = (s + .5) / n * 2 * Math.PI, X = Math.cos(t) * r, Y = Math.sin(t) * r; v.push([X, py + Math.cos(a) * Y, pz - Math.sin(a) * Y]); C.push(c); } });
  v.push([0, p[L][0], p[L][1]]); C.push(cs[cs.length - 1]);
  for (let i = 0; i < L; i++) for (let s = 0; s < n; s++) { const q = (s + 1) % n, a = i * n; if (i === L - 1) f.push([a + s, a + q, L * n]); else f.push([a + s, a + q, a + n + q], [a + s, a + n + q, a + n + s]); }
  k.mesh(v, f, C);
});
const mound = (k, r, h, seg = 8) => k.lathe([[r, 0], [r * .65, h * .75], [0, h]], ['#6b4a30', '#7d5a3c', '#86623f'], {seg});
// teardrop bulb
const bulb = (k, {x = 0, y = 0, z = 0, r, h, tilt = 0, yaw = 0, cs, seg = 6}) => k.at({x, y, z, yaw, tilt}, () => k.lathe([[r * .5, 0], [r, h * .35], [r * .55, h * .72], [0, h]], cs, {seg}));
// ball of tiny star flowers on top of a stalk
const starball = (k, x, y, z, r, c, c2, rays) => {
  k.blob(x, y, z, r * .74, r * .62, r * .74, c2, c, {seg: 5, rings: 2});
  const v = [], f = [], C = []; for (let i = 0; i < rays; i++) { const u = 1 - (i + .5) / rays * 1.5, a = i * 137.5 * R, h = Math.sqrt(1 - u * u), d = [h * Math.cos(a), u, h * Math.sin(a)], t = [-Math.sin(a), 0, Math.cos(a)], b = v.length; for (const e of [-1, 1]) { v.push([0, 1, 2].map(q => [x, y, z][q] + r * (d[q] * 1.05 + t[q] * e * .5))); C.push(k.mix(c, '#ffffff', .25)); } v.push([x + d[0] * r * .3, y + d[1] * r * .3, z + d[2] * r * .3]); C.push(c2); f.push([b, b + 1, b + 2]); } k.mesh(v, f, C);
};

PLANTS['ネギ'] = {names: ['種まき', '発芽', '生長1', '生長2', '土寄せ', '収穫期'], make(k, s) {
  if (s === 0) return k.sown({c: '#2a2422', r: 4, size: .4, n: 4});
  if (s === 1) { for (const [x, h] of [[-1.1, 4.6], [1.1, 6]]) k.tube([[x, 0, 0], [x, h, 0], [x + .8, h + .9, 0], [x + 1.5, h - .8, 0]], .2, .13, '#cfe3b0', '#5fae66', 4); return k.blob(-1.1 + 1.5, 3.7, 0, .35, .45, .3, '#2a2422', '#2a2422', {seg: 4, rings: 2}); }
  const n = [0, 0, 3, 4, 5, 5][s], r = [0, 0, .6, 1.2, 1.8, 2.7][s], sh = [0, 0, 4, 9, 18, 29][s], L = [0, 0, 16, 33, 42, 42][s];
  if (s === 4) mound(k, 11, 10);
  k.lathe([[r * 1.08, 0], [r, sh * .55], [r * .98, sh]], ['#ffffff', '#f6f8e8', s > 3 ? '#cfe3ac' : '#a9cf92'], {seg: 6});
  // leaves fork left and right in one plane, the youngest straight up in the middle
  for (let i = 0; i < n; i++) { const o = n - 1 - i, side = i % 2 ? 1 : -1, g = [.86, 1, .98, .95, .85, .72][o], out = o === 0 ? 3 : 7 + o * 7.5, R1 = r * (o ? .82 : .62);
    quill(k, {y: sh * (.98 - o * .035), z: 0, yaw: 118 + (side > 0 ? 0 : 180) + k.r(-14, 14), len: L * g, pitch: 90 - out, bend: o === 0 ? 4 : o > 3 ? 58 : 6 + o * 4, pow: 2.6, rs: [r * .7, R1 * 1.15, R1 * 1.12, R1 * .85], cs: ['#b4d79c', '#4f9470', k.j('#3b8068', .05), '#5fa078'], n: s > 2 ? 4 : 3}); }
}};

PLANTS['ニラ'] = {names: ['種まき', '発芽', '生長1', '株がふえる', '花が咲く', '収穫期'], make(k, s) {
  if (s === 0) return k.sown({c: '#231f20', r: 4.5, size: .45, n: 6});
  const n = [0, 5, 10, 19, 17, 34][s], L = [0, 6, 14, 22, 25, 38][s], w = [0, .55, 1, 1.5, 1.5, 1.9][s], b = [0, 1.6, 1.5, 2.6, 2.8, 4][s];
  for (let i = 0; i < n; i++) { const t = (i + .5) / n, a = i * 137.5, q = b * Math.sqrt(t); blade(k, {x: Math.sin(a * R) * q, z: Math.cos(a * R) * q, yaw: a + k.r(-20, 20), len: L * k.r(.82, 1.05) * (1 - t * .12), w, pitch: 88 - t * (s === 5 ? 20 : 26), bend: 18 + t * (s === 5 ? 62 : 66), seg: s === 1 ? 3 : 4, pow: 1.8, cs: ['#d5e6b4', k.j('#4c9a40', .06), k.j('#57aa45', .08), '#86c65c']}); }
  if (s === 4) k.ring(5, (i, a) => { const h = [37, 33, 39, 31, 35][i], o = [2.5, 8, 7.5, 8.5, 7][i], X = Math.sin(a * R) * o, Z = Math.cos(a * R) * o; k.tube([[X * .2, 0, Z * .2], [X, h, Z]], .4, .32, '#8fbf66', '#a5cc78', 3); starball(k, X, h + .8, Z, 4.2, '#ffffff', '#f3f5e2', 7); }, 30);
}};

PLANTS['ニンニク'] = {names: ['植えつけ', '芽が出る', '生長1', '生長2', '花芽がのびる', '収穫期'], make(k, s) {
  const skin = ['#d9c6d6', '#f1e6ee', '#f7f1ea', '#cfe0a6'];
  if (s === 0) { mound(k, 5, .9); return bulb(k, {y: .2, r: 1.5, h: 4.2, tilt: 6, cs: ['#c9a7c4', '#e6d0df', '#f8f0e8', '#c9dd98'], seg: 7}); }
  if (s === 1) { bulb(k, {y: -.5, r: 1.2, h: 2.4, cs: skin}); quill(k, {y: .5, len: 7, pitch: 88, bend: 5, rs: [.55, .55, .4], cs: ['#eef2d8', '#8cc468', '#5da552'], n: 4}); return blade(k, {y: 2.6, yaw: 120, len: 5.5, w: 1.3, pitch: 62, bend: 25, seg: 3, keel: 20, cs: ['#a9d17c', '#5da552', '#6fb35c']}); }
  const n = [0, 0, 4, 6, 8, 7][s], H = [0, 0, 7, 16, 24, 22][s], L = [0, 0, 15, 27, 32, 27][s], w = [0, 0, 2.8, 4.4, 5.2, 5][s], r = [0, 0, .55, .9, 1.15, 1.1][s];
  k.tube([[0, s === 5 ? 4 : 0, 0], [0, H, 0]], r, r * .65, s === 5 ? '#e6dfb6' : '#dfe9bd', '#7fb562', 5);
  for (let i = 0; i < n; i++) { const t = i / (n - 1), old = s === 5 ? Math.max(0, 1 - t * 1.15) : 0, g = k.mix('#4a8a55', '#66a85a', t);
    blade(k, {y: H * (.3 + t * .68), yaw: 122 + (i % 2) * 180 + k.r(-9, 9), len: L * (.8 + .4 * Math.sin(Math.PI * (t * .7 + .15)) - t * .15), w: w * (1 - t * .25), pitch: 38 + t * 38, bend: (s === 5 ? 62 + old * 38 : 48) - t * 28, seg: s > 2 ? 5 : 4, keel: 30, pow: 1.7, cs: s === 5 ? [k.mix(g, '#a9ba5a', old * .5), k.mix(g, '#b9b655', old * .7), k.mix(g, '#d6b862', .35 + old * .65), '#dcb560'] : [k.mix(g, '#dfe9bd', .35), g, g, k.mix(g, '#a7cf7a', .4)]}); }
  if (s === 4) { // the scape loops round like a pig's tail with a pointed bud
    k.tube([[0, H * .9, 0], [0, 40, 0], [2, 48, -2], [6, 50, -6], [8, 45, -8], [5, 41.5, -5]], .75, .6, '#8dc268', '#a6d07a', 4);
    k.at({x: 5, y: 41.5, z: -5, yaw: -45, tilt: 62}, () => k.lathe([[.6, -.5], [1.7, 1.8], [.7, 4], [0, 8]], ['#a6d07a', '#f0efda', '#dfe6b8', '#a6d07a'], {seg: 5})); }
  if (s === 5) { k.lathe([[4.2, -.6], [6.3, 2], [5.9, 4.6], [2.5, 7.8], [1.1, 11.5]], ['#a273a8', '#d3a9d2', '#fbf4f2', '#faf3e6', '#e6dfb6'], {seg: 12, ribs: 6, rib: .1}); }
}};

PLANTS['ラッキョウ'] = {names: ['植えつけ', '芽が出る', '生長1', '生長2', '花が咲く', '収穫期'], make(k, s) {
  const cs = ['#e9dfc8', '#fbf8ee', '#f3f1dc', '#c3d99a'], G = ['#dfeabf', '#5d9c58', '#4f9257', '#7ab56a'];
  if (s === 0) { mound(k, 5, .9); for (const [x, z, yaw] of [[-1.5, .5, 250], [1.4, -.7, 70], [.5, 1.9, 20]]) bulb(k, {x, z, y: .1, r: .95, h: 3.7, yaw, tilt: 14, cs: ['#d8bfa4', '#f3e8da', '#f7f3e4', '#b8d488'], seg: 6}); return; }
  const n = [0, 5, 11, 22, 17, 17][s], L = [0, 7, 17, 30, 31, 30][s], b = [0, .5, 1.2, 2, 2.2, 2.6][s], y0 = s === 5 ? 6 : 0;
  // thin, limp blades that arch over and lie down
  for (let i = 0; i < n; i++) { const t = (i + .5) / n, a = i * 137.5, q = b * Math.sqrt(t); blade(k, {x: Math.sin(a * R) * q, y: y0, z: Math.cos(a * R) * q, yaw: a + k.r(-25, 25), len: L * k.r(.8, 1.1), w: [0, .5, .8, 1.1, 1.1, 1.15][s], pitch: 86 - t * 24, bend: s === 1 ? 35 : s === 5 ? 85 + t * 30 : 80 + t * 62, seg: s === 1 ? 3 : 4, pow: 1.1, cs: G.map((c, j) => j ? k.j(c, .07) : c)}); }
  if (s === 4) k.ring(4, (i, a) => { const h = [31, 26, 29, 23][i], o = [3, 9, 8, 8][i], X = Math.sin(a * R) * o, Z = Math.cos(a * R) * o; k.tube([[X * .15, 0, Z * .15], [X, h, Z]], .34, .28, '#7fae62', '#9a86a8', 3); starball(k, X, h + .6, Z, 4.2, '#c07ee0', '#9a50c4', 8); }, 60);
  if (s === 5) { bulb(k, {y: -.4, r: 2.4, h: 7.2, cs, seg: 5}); k.ring(5, (i, a) => bulb(k, {x: Math.sin(a * R) * 4.7, z: Math.cos(a * R) * 4.7, y: -.2, r: 2.5, h: 7.2, yaw: a + 180, tilt: 16, cs, seg: 5})); }
}};

PLANTS['ワケギ'] = {names: ['植えつけ', '芽が出る', '生長1', '生長2', '株が分かれる', '収穫期'], make(k, s) {
  const skin = ['#8a4a34', '#b5694a', '#cf9468', '#a9c878'];
  if (s === 0) { mound(k, 5, .9); bulb(k, {x: -1, z: .8, y: .1, r: 1.5, h: 3.6, yaw: 300, tilt: 12, cs: skin}); return bulb(k, {x: 1.2, z: -.9, y: .1, r: 1.2, h: 3.1, yaw: 120, tilt: 16, cs: skin}); }
  if (s === 1) { bulb(k, {y: -.6, r: 1.3, h: 2.4, cs: skin}); return k.ring(4, (i, a) => quill(k, {x: Math.sin(a * R) * .5, z: Math.cos(a * R) * .5, yaw: a, len: [7, 5.4, 6.4, 4][i], pitch: 82, bend: 6, rs: [.32, .36, .28], cs: ['#e8f0c8', '#7cc45c', '#5cb04c'], n: 3})); }
  const m = [0, 0, 2, 3, 5, 6][s], per = [0, 0, 2, 3, 3, 3][s], L = [0, 0, 16, 29, 34, 42][s], r = [0, 0, .42, .62, .68, .85][s], o = [0, 0, .8, 1.5, 3.4, 3.2][s];
  k.ring(m, (i, a) => { const q = i === 0 && m > 4 ? 0 : o, X = Math.sin(a * R) * q, Z = Math.cos(a * R) * q;
    for (let j = 0; j < per; j++) quill(k, {x: X, z: Z, y: 0, yaw: a + (j - (per - 1) / 2) * 105 + k.r(-15, 15), len: L * k.r(.8, 1.04), pitch: 88 - (q ? s === 5 ? 9 : 4 : 0) - j * 2, bend: 5 + j * (s === 5 ? 9 : 5), pow: 2, rs: [r * (s === 5 ? 1.75 : 1.3), r * .85, r], cs: ['#ffffff', '#a5d47a', k.j('#5db44a', .07), '#6fc257'], n: 3}); }, 20);
}};

// feathery asparagus shoot: thin arching stem, side branches carrying tufts of needles
const fern = (k, {yaw, H, lean, nb, len, need, c, berries = 0}) => k.at({yaw}, () => {
  const pt = t => [0, H * t * (1 - lean * .18 * t), H * lean * t * t * .55];
  k.tube([0, .25, .5, .75, 1].map(pt), .55 + H * .004, .22, '#7fb35c', '#8cc266', 4);
  for (let i = 0; i < nb; i++) { const t = .26 + .74 * i / (nb - 1), p = pt(t), top = i === nb - 1, g = len * (1.12 - Math.abs(t - .6) * 1.15), v = [], f = [], C = [], c1 = k.j(k.mix(c, '#8fcf5e', t * .55), .07);
    k.at({x: p[0], y: p[1], z: p[2], yaw: i * 137.5}, () => { const e = top ? 65 : 24, q = u => { const a = (e - 34 * u) * R; return [0, Math.sin(a) * g * u, Math.cos(a) * g * u]; };
      k.tube([q(0), q(.55), q(1)], .3, .12, '#8cc266', c1, 3);
      for (let j = 0; j < need; j++) { const u = .12 + .88 * (j + .5) / need, o = q(u), a = j * 137.5 * R, l = g * (.42 - u * .2), d = [Math.cos(a) * l, Math.sin(a) * l * .75 + l * .12, l * .62], h = l * .07 + .25, b = v.length;
        v.push([o[0] - Math.sin(a) * h, o[1] + Math.cos(a) * h, o[2] - h], [o[0] + Math.sin(a) * h, o[1] - Math.cos(a) * h, o[2] + h], [o[0] + d[0], o[1] + d[1], o[2] + d[2]]); C.push(c1, c1, k.mix(c1, '#d4f09a', .35)); f.push([b, b + 1, b + 2]); }
      k.mesh(v, f, C); if (berries && i % 2 === 0) { for (const e of [.45, .85]) { const w = q(e); k.blob(w[0] + 1.8, w[1] - 2.4, w[2], 2.5, 2.5, 2.5, '#c0201a', '#f04a30', {seg: 4, rings: 2}); }; } }); }
});
const spear = (k, x, z, h, r, yaw, tilt) => k.at({x, z, yaw, tilt}, () => {
  const g = '#6fae4c', p = '#6d4a8c';
  k.lathe([[r, 0], [r, h * .5], [r * .95, h * .72], [r * 1.12, h * .8], [r * .8, h * .92], [0, h * 1.03]], ['#d6e6b0', '#83bd58', g, '#64804f', p, '#57377a'], {seg: 6});
  for (let i = 0; i < 9; i++) { const t = i / 8, y = h * (.16 + t * .7), hi = t > .55, l = r * (hi ? 1.7 : 1.5), a = i * 137.5 * R, w = r * .55, q = r * (hi ? 1.13 : 1.04), m = [Math.cos(a), Math.sin(a)], c = k.mix('#8a6a9c', '#5b3a80', t), e = r * (hi ? .85 : 1.12);
    k.mesh([[m[0] * q - m[1] * w, y, m[1] * q + m[0] * w], [m[0] * q + m[1] * w, y, m[1] * q - m[0] * w], [m[0] * (q + .12 * r), y - r * .25, m[1] * (q + .12 * r)], [m[0] * e, y + l, m[1] * e]], [[0, 3, 2], [2, 3, 1]], c); }
});
PLANTS['アスパラガス'] = {names: ['根株を植える', '芽が出る', '生長1', '生長2', '葉が茂る', '収穫期'], make(k, s) {
  if (s === 0) { mound(k, 9, 1); k.ring(7, (i, a) => { const X = Math.sin(a * R), Z = Math.cos(a * R), l = k.r(6, 8.5); k.tube([[X, 2, Z], [X * l * .6, 1.5, Z * l * .6], [X * l, .1, Z * l]], .55, .25, '#d9bd8c', '#b8945f', 3); }); for (const [x, z, h] of [[0, 0, 2.6], [1.3, .5, 1.9], [-.9, 1, 1.7]]) bulb(k, {x, z, y: 1.3, r: .8, h, cs: ['#d9bd8c', '#b9a0a8', '#8d6aa0', '#6d4a8c'], seg: 5}); return; }
  if (s === 1) { spear(k, 0, 0, 9, .75, 0, 0); return k.at({x: 1.8, z: 1}, () => quill(k, {len: 3.2, pitch: 88, bend: 2, rs: [.55, .55], cs: ['#9cc76c', '#6d4a8c', '#57377a'], n: 5})); }
  if (s === 2) { fern(k, {yaw: 60, H: 42, lean: .35, nb: 7, len: 17, need: 14, c: '#4f9f48'}); return fern(k, {yaw: 230, H: 28, lean: .5, nb: 5, len: 13, need: 12, c: '#5aa84c'}); }
  if (s < 5) { const n = s === 3 ? 3 : 4; return k.ring(n, (i, a) => fern(k, {yaw: a, H: (s === 3 ? 88 : 138) * [1, .86, .94, .8, .9][i], lean: [.35, .62, .5, .66][i] * (s === 3 ? .75 : 1), nb: s === 3 ? 7 : 8, len: s === 3 ? 27 : 42, need: s === 3 ? 22 : 25, c: '#4a9c46', berries: s === 4})); }
  for (const [x, z, h, r, yaw, tilt] of [[0, 0, 25, 1.7, 0, 0], [-5, 3, 19, 1.6, 300, 4], [5.2, 2, 21, 1.65, 80, 4], [1.5, 6.5, 13, 1.5, 10, 5], [-2.5, -5.5, 22, 1.6, 200, 4], [7, -5, 10, 1.4, 120, 4], [-8, -2.5, 8, 1.4, 260, 5]]) spear(k, x, z, h, r, yaw, tilt);
}};

// one tuft of curly parsley: a crumpled little pompom, every facet its own shade so it reads as tight curls
const frill = (k, r, c, n = 7) => {
  const P = [[r * k.r(-.25, .25), r * k.r(.2, .6), r * k.r(-.25, .25)]], hi = k.mix(c, '#b4ec6c', .72), lo = k.mix(c, '#07250f', .55), v = [], f = [], C = [], tri = (a, b, d, q) => { const e = v.length; v.push(P[a], P[b], P[d]); const o = Math.floor(k.r(0, 3)); q.forEach((z, i) => C.push(q[(i + o) % 3])); f.push([e, e + 1, e + 2]); };
  for (const [q, y, am] of [[.55, .3, .34], [1.12, .02, .5]]) for (let i = 0; i < n; i++) { const a = (i + (q > 1 ? .5 : 0) + k.r(-.36, .36)) / n * 2 * Math.PI, g = r * q * k.r(.72, 1.25); P.push([Math.cos(a) * g, r * (y + k.r(-am, am)), Math.sin(a) * g]); }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, m = k.mix(lo, c, k.r(0, 1)); tri(0, 1 + j, 1 + i, [m, i % 2 ? hi : c, i % 2 ? c : hi]); tri(1 + i, 1 + j, 1 + n + i, [lo, lo, hi]); tri(1 + j, 1 + n + j, 1 + n + i, [lo, hi, c]); }
  k.mesh(v, f, C);
};
PLANTS['パセリ'] = {names: ['種まき', '発芽', '生長1', '生長2', '葉が茂る', '収穫期'], make(k, s) {
  if (s === 0) return k.sown({c: '#a98a5c', size: .4, n: 5});
  if (s === 1) { k.sprout({h: 2.6, len: 3, w: .8, c: '#6cb552', shape: 'lance'}); k.tube([[0, 0, 0], [0, 3.6, 1.2]], .12, .12, '#a5cf7c', '#8cc266', 3); return k.at({y: 3.6, z: 1.2, tilt: 20}, () => frill(k, 1.3, '#3f9440')); }
  const n = [0, 0, 6, 13, 21, 28][s], W = [0, 0, 6.5, 10, 12, 14][s], H = [0, 0, 7, 10, 14, 22][s], r = [0, 0, 2.6, 3.4, 4, 4.7][s];
  for (let i = 0; i < n; i++) { const t = (i + .3) / n, a = i * 137.5, e = Math.sqrt(t) * (s < 4 ? 82 : 92) * R, q = Math.sin(e) * W, y = Math.max(r * .45, H * (.28 + .72 * Math.cos(e)) - r * .3), X = Math.sin(a * R) * q, Z = Math.cos(a * R) * q;
    if (s < 4 || i > n - 7) k.tube([[X * .08, 0, Z * .08], [X, y, Z]], .45, .3, '#a9d17f', '#6cab4c', 3);
    k.at({x: X, y, z: Z, yaw: a, tilt: e / R * .8}, () => frill(k, r * k.r(.9, 1.12), k.j(k.mix('#338c3a', '#206b2e', t * .9), .05), 7)); }
}};

// cupped glossy leaf pair etc. for basil
const basilLeaf = (k, y, yaw, len, pitch, c) => k.leaf({y, yaw, len, w: len * .74, pitch, bend: 78, fold: -26, c, c2: k.mix(c, '#c8f08c', .12), vein: k.mix(c, '#d8f7a0', .4), shape: 'oval', seg: 4});
PLANTS['バジル'] = {names: ['種まき', '発芽', '生長1', '生長2', '花穂が出る', '収穫期'], make(k, s) {
  if (s === 0) return k.sown({c: '#3a3a44', size: .5, n: 5});
  if (s === 1) return k.sprout({h: 2.6, len: 2.1, w: 2.8, c: '#74c44e', stem: '#cfe6b0', shape: 'heart'});
  const shoot = (h, L, m, first = 0, dark = 0) => { k.tube([[0, 0, 0], [0, h, 0]], .3 + h * .012, .28, '#86b95e', '#9ccc6c', 4); for (let i = first; i < m; i++) { const t = m > 1 ? i / (m - 1) : 1, y = h * (.3 + .7 * t), l = L * (1 - Math.abs(t - .35) * .75); for (const b of [0, 180]) basilLeaf(k, y, b + i * 90 + 45 + k.r(-10, 10), l, 26 + t * 34, k.j(k.mix(dark ? '#287a2c' : '#338a30', '#6cc244', t * .85), .05)); } };
  if (s === 2) return shoot(11, 7.5, 3);
  if (s === 3) { shoot(25, 11, 4); return k.ring(2, (i, a) => k.at({y: 7, yaw: a, tilt: 42}, () => shoot(11, 7.5, 2)), 45); }
  const nb = s === 4 ? 4 : 8, H = s === 4 ? 36 : 31;
  shoot(H, s === 4 ? 13 : 15, 4, s === 5 ? 1 : 0);
  k.ring(nb, (i, a) => k.at({y: 5 + (i % 2) * 5, yaw: a, tilt: s === 4 ? 32 : i % 2 ? 26 : 50}, () => shoot(s === 4 ? 23 : i % 2 ? 19 : 15, s === 4 ? 12 : 14.5, s === 4 ? 3 : 2, 0, 1)), 30);
  if (s === 4) { // white flower spikes
    const spike = h => { k.tube([[0, 0, 0], [0, h, 0]], .4, .25, '#8ab05c', '#a99a8a', 3); for (let i = 0; i < 4; i++) k.at({y: h * (.25 + i * .24), yaw: i * 60}, () => k.lathe([[.5, 0], [2.8 - i * .45, .5], [0, 1.9]], ['#8fbf60', '#ffffff', '#f3eef8'], {seg: 5, ribs: 0})); };
    k.at({y: H}, () => spike(12)); k.ring(nb, (i, a) => k.at({y: 5 + (i % 2) * 5, yaw: a, tilt: 32}, () => k.at({y: 23}, () => spike(9))), 30); }
}};

// broad shiso leaf with a saw-toothed edge and wrinkles between the veins
const shisoLeaf = (k, y, yaw, len, pitch, c, n = 6) => k.at({y, yaw}, () => {
  const p = arc(len, pitch, 62, n, 1.1), st = len * .2, a0 = pitch * R, v = [], f = [], C = [], pu = '#7a4468';
  k.tube([[0, 0, 0], [0, Math.sin(a0) * st, Math.cos(a0) * st]], .3, .25, '#9a7a72', '#8f9a62', 3);
  p.forEach(([py, pz, a], i) => { const t = i / n, h = len * .43 * Math.sin(Math.PI * (.05 + .95 * t) ** .78) ** .7 * (i % 2 ? 1.12 : .84) + (i === n ? 0 : .02), Y = py + Math.sin(a0) * st, Z = pz + Math.cos(a0) * st, u = -h * .16, back = i % 2 ? .06 * len : 0, e = [Y + Math.cos(a) * u + Math.sin(a) * back, Z - Math.sin(a) * u + Math.cos(a) * back], ec = i % 2 ? k.mix(c, '#b9ea7a', .15) : k.mix(c, pu, .16);
    v.push([-h, ...e], [0, Y, Z], [h, ...e]); C.push(ec, k.mix(c, '#d5efa8', .3), ec); if (i) { const b = i * 3; f.push([b - 3, b, b + 1], [b - 3, b + 1, b - 2], [b - 2, b + 1, b + 2], [b - 2, b + 2, b - 1]); } });
  k.mesh(v, f, C);
});
PLANTS['シソ'] = {names: ['種まき', '発芽', '生長1', '生長2', '葉が茂る', '収穫期'], make(k, s) {
  if (s === 0) return k.sown({c: '#8a6a4a', size: .5, n: 4});
  if (s === 1) { k.sprout({h: 2.8, len: 2, w: 2.3, c: '#7fc05c', stem: '#b98aa6', shape: 'round'}); for (const b of [110, 290]) shisoLeaf(k, 3.2, b, 1.5, 50, '#5caa48', 3); return; }
  const H = [0, 0, 16, 38, 60, 68][s], m = [0, 0, 3, 5, 6, 6][s], L = [0, 0, 9.5, 15, 21, 25][s], g = '#3a9238';
  k.tube([[0, 0, 0], [0, H * .5, .4], [0, H, 0]], .4 + H * .012, .4, '#8a6a70', '#93a566', 5);
  for (let i = 0; i < m; i++) { const t = i / (m - 1), l = L * (1.02 - Math.max(0, t - .25) * .72); for (const b of [0, 180]) shisoLeaf(k, H * (.24 + .76 * t), b + 20 + i * 90 + k.r(-7, 7), l, 14 + t * 26, k.j(k.mix(g, '#6cbc48', t * .8), .04), i < m - 1 ? 6 : 5); }
  const nb = [0, 0, 0, 0, 4, 4][s];
  for (let i = 0; i < nb; i++) k.at({y: H * (.2 + .1 * i), yaw: 65 + i * 90 + (i > 1 ? 45 : 0), tilt: 48}, () => { const h = H * .34; k.tube([[0, 0, 0], [0, h, 0]], .6, .35, '#8f7a6a', '#93a566', 3); for (const b of [90, 270]) shisoLeaf(k, h, b, L * .68, 30, k.j('#4aa23e', .05), 5); if (s === 5) spk(k, h, 12); });
  if (s === 5) spk(k, H, 17);
}};
// pale purple flower spike of shiso
const spk = (k, y, h) => { k.tube([[0, y, 0], [0, y + h, 0]], .5, .3, '#93a566', '#a98ab0', 3); for (let i = 0; i < 5; i++) { const q = 3 - i * .42; k.at({y: y + h * (.14 + i * .19), yaw: i * 45}, () => k.lathe([[.5, 0], [q, h * .05], [0, h * .13]], ['#8fae66', '#dcb8e6', '#f0def4'], {seg: 4})); } };
}

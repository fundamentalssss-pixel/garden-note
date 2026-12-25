// Flower-head brassicas, roots and tubers
{
const G = 137.5, RD = Math.PI / 180;
// centre line of a blade: returns P(u, t, lift) for u cm sideways, t 0..1 along (t < 0 goes on straight behind the start)
const blade = (len, pitch, bend, fold) => {
  const m = 8, q = [[0, 0]];
  for (let i = 0; i < m; i++) { const a = (pitch - bend * (i + .5) / m) * RD; q.push([q[i][0] + Math.cos(a) * len / m, q[i][1] + Math.sin(a) * len / m]); }
  return (u, t, up = 0) => {
    const i = Math.max(0, Math.min(m - 1, Math.floor(t * m))), f = t * m - i, a = (pitch - bend * Math.max(0, t)) * RD, h = up + Math.abs(u) * Math.sin(fold * RD);
    return [u * Math.cos(fold * RD), q[i][1] + (q[i + 1][1] - q[i][1]) * f + Math.cos(a) * h, q[i][0] + (q[i + 1][0] - q[i][0]) * f - Math.sin(a) * h];
  };
};
// heart / shield blade, 14 triangles. The stalk joins at the notch (x,y,z)
const HEART = [[.24, -.2], [.47, -.07], [.5, .2], [.37, .52], [.18, .8]];
const heart = (k, {x = 0, y = 0, z = 0, yaw = 0, len, w, pitch = 5, bend = 40, fold = 8, wave = 0, c, c2 = c, vein, out = HEART}) => k.at({x, y, z, yaw}, () => {
  const P = blade(len, pitch, bend, fold), v = [], C = [], f = [];
  vein = vein || k.mix(c, '#ffffff', .3);
  [0, .34, .67, 1].forEach((t, i) => { v.push(P(0, t)); C.push(k.mix(vein, c2, i / 3)); });
  for (const s of [1, -1]) {
    const b = v.length; out.forEach(([u, t], i) => { v.push(P(u * w * s, t, wave * (i % 2 ? 1 : -1) * s)); C.push(k.mix(c, c2, t)); });
    for (const [p, q, r] of [[0, b + 1, b], [0, b + 2, b + 1], [0, 1, b + 2], [1, b + 3, b + 2], [1, 2, b + 3], [2, b + 4, b + 3], [2, 3, b + 4]]) f.push(s > 0 ? [p, q, r] : [p, r, q]);
  }
  k.mesh(v, f, C);
});
// deeply cut leaf (daikon): blunt lobes along a pale rib, growing larger toward the tip
const cut = (k, {x = 0, y = 0, z = 0, yaw = 0, len, w, pitch, bend, n = 6, start = .25, fold = 14, c, c2, rib = '#d5e6ae', rw = len * .02}) => k.at({x, y, z, yaw}, () => {
  const P = blade(len, pitch, bend, fold), v = [], C = [], f = [], d = (1 - start) / (n + .9);
  for (const s of [1, -1]) for (let i = 0; i < n; i++) {
    const t = start + d * i, g = w / 2 * (.5 + .5 * Math.sin(Math.PI * Math.min(1, (i + 1) / n * .72))), b = v.length;
    v.push(P(0, t), P(0, t + d), P(s * g, t + d * 1.3), P(s * g * .86, t + d * .72)); C.push(c, c, c2, c2);
    f.push(...(s > 0 ? [[b, b + 1, b + 2], [b, b + 2, b + 3]] : [[b, b + 2, b + 1], [b, b + 3, b + 2]]));
  }
  let b = v.length; const t = start + d * n; // end lobe
  v.push(P(0, t), P(w * .4, t + (1 - t) * .4), P(0, 1), P(-w * .4, t + (1 - t) * .4)); C.push(c, c2, c2, c2); f.push([b, b + 2, b + 1], [b, b + 3, b + 2]);
  k.mesh(v, f, C);
  k.tube([0, .3, .62, .9].map(t => P(0, t, .1)), rw, rw * .3, rib, k.mix(rib, c, .5), 3);
});
// feathery leaf (carrot): thin spikes on a bare stalk
const feather = (k, {yaw = 0, y = 0, len, w, pitch, bend, n = 4, start = .34, c, c2, rib = '#9cc46a', rw = .28}) => k.at({y, yaw}, () => {
  const P = blade(len, pitch, bend, 12), v = [], C = [], f = [], tri = (s, a, b, d) => { const i = v.length; v.push(a, b, d); C.push(c, c, c2); f.push(s > 0 ? [i, i + 1, i + 2] : [i, i + 2, i + 1]); };
  for (const s of [1, -1]) for (let i = 0; i < n; i++) {
    const t = start + (1 - start) * i / n, g = w / 2 * (1 - .75 * i / n), e = .045;
    tri(s, P(0, t), P(0, t + e * 1.5), P(s * g, t + .13));
    tri(s, P(s * g * .3, t + .03), P(s * g * .5, t + .09), P(s * g * .66, t + .27, .02 * len));
    tri(s, P(s * g * .62, t + .06), P(s * g * .38, t + .035), P(s * g * .84, t - .03));
  }
  tri(1, P(-w * .05, .88), P(0, 1.06), P(w * .05, .88));
  k.mesh(v, f, C); k.tube([P(0, 0), P(0, start), P(0, .85)], rw, rw * .35, rib, c, 3);
});
// bumpy dome: broccoli and cauliflower heads
const dome = (k, y, R, rows, dark, mid, light, flat = .8, seg = 6) => k.at({y, sy: flat}, () => {
  k.lathe([[R * .35, -R * .55], [R * .86, -R * .12], [R * .86, R * .3], [0, R * .85]], dark, {seg: 9});
  for (const [n, tilt, b] of rows) k.ring(n, (i, a) => { const r = R * b * k.r(.9, 1.1), q = R * .8, T = tilt * RD, e = k.r(-.06, .06), l = e < 0 ? k.mix(light, dark, -e * 3) : k.mix(light, '#ffffff', e);
    k.at({x: Math.sin(T) * Math.sin(a * RD) * q, y: Math.cos(T) * q, z: Math.sin(T) * Math.cos(a * RD) * q, yaw: a, tilt}, () => k.lathe([[r * .95, -r * .25], [r * .88, r * .42], [0, r * .8]], [dark, mid, l], {seg})); }, n * 13, 5);
});

PLANTS['ブロッコリー'] = {names: ['種まき', '発芽', '生長1', '生長2', 'つぼみが出る', '収穫期'], make(k, s) {
  if (s === 0) return k.sown({c: '#5a3a26', size: .38});
  if (s === 1) { k.sprout({h: 3, len: 2.4, w: 2.4, c: '#79b572', shape: 'heart', stem: '#c3b0b4'}); return k.leaf({y: 3, len: 2, w: 1.4, yaw: 110, pitch: 65, bend: 20, c: '#5f9f80', seg: 3}); }
  const H = [0, 0, 9, 24, 30, 38][s], n = [0, 0, 6, 9, 10, 10][s], L = [0, 0, 14, 27, 32, 33][s];
  k.tube([[0, 0, 0], [.5, H * .5, 0], [0, H, 0]], [0, 0, .7, 1.5, 2.1, 2.9][s], [0, 0, .5, 1.1, 1.8, 3][s], '#a9bd92', '#a3c68c', 6);
  for (let i = 0; i < n; i++) { const t = i / (n - 1), g = 1 - t * (s > 3 ? .38 : .5); k.leaf({y: H * (.25 + .68 * t), yaw: i * G + 20, len: L * .8 * g, w: L * .52 * g, stalk: L * .3 * g, stalkR: L * .022, pitch: 12 + t * (s > 3 ? 38 : 58), bend: 48, fold: 14, wave: L * .022, c: k.j(k.mix('#356f66', '#5b9a80', t), .05), c2: k.mix('#4b8877', '#7bb294', t), vein: '#9fcab0', shape: 'round'}); }
  if (s === 4) dome(k, H + 2.5, 6, [[1, 0, .42], [5, 48, .4], [7, 88, .36]], '#2c5c35', '#3f7f42', '#6fab58');
  if (s === 5) { k.ring(6, (i, a) => k.at({y: H - 3, yaw: a}, () => k.tube([[0, 0, 1.5], [0, 7, 8]], 1.5, 1.8, '#a9ca8c', '#8fbd72', 4))); dome(k, H + 8.5, 15.5, [[1, 0, .36], [6, 31, .33], [9, 58, .32], [11, 86, .29]], '#1f4d2c', '#3a7d3f', '#78b257', .84, 5); }
}};

PLANTS['カリフラワー'] = {names: ['種まき', '発芽', '生長1', '生長2', 'つぼみが出る', '収穫期'], make(k, s) {
  if (s === 0) return k.sown({c: '#6b4a34', size: .38});
  if (s === 1) { k.sprout({h: 2.6, len: 2.6, w: 2.4, c: '#93c878', shape: 'heart'}); return k.leaf({y: 2.6, len: 2.2, w: 1.3, yaw: 70, pitch: 70, bend: 20, c: '#84bb72', seg: 3}); }
  const n = [0, 0, 6, 10, 11, 11][s], L = [0, 0, 15, 30, 37, 38][s], h = [0, 0, 2, 4, 6, 8][s], R = [0, 0, 0, 0, 6.5, 14.5][s];
  k.tube([[0, 0, 0], [0, h + 2, 0]], h * .4, h * .45, '#c2d3a0', '#cfe0ae', 6);
  for (let i = 0; i < n; i++) { const t = i / (n - 1), g = 1 - t * .28, a = i * G, o = R * .3; k.leaf({x: Math.sin(a * RD) * o, y: h * (.5 + .5 * t), z: Math.cos(a * RD) * o, yaw: a, len: L * g, w: L * .42 * g, pitch: (s === 5 ? 42 : 34) + t * (s > 3 ? 26 : 44), bend: 48 - t * 10, fold: 18, wave: L * .015, c: k.j(k.mix('#4b8558', '#74ab66', t), .05), c2: k.mix('#669d68', '#92c07c', t), vein: '#cfe3b4', shape: 'spoon', seg: 5}); }
  if (!R) return;
  k.ring(s === 5 ? 6 : 5, (i, a) => k.leaf({x: Math.sin(a * RD) * R * .55, y: h + 1, z: Math.cos(a * RD) * R * .55, yaw: a, len: R * 1.45, w: R * 1.15, pitch: 48, bend: s === 5 ? -28 : -75, fold: 20, c: k.j('#93c47c', .04), c2: '#c0dd9c', vein: '#edf4d8', shape: 'round', seg: 4}), 45);
  dome(k, h + R * .62, R, s === 5 ? [[1, 0, .42], [6, 40, .38], [9, 74, .34]] : [[1, 0, .46], [5, 55, .44]], '#d9cfa4', '#f3ecd0', '#fffcf0', .78);
}};

PLANTS['ダイコン'] = {names: ['種まき', '発芽', '生長1', '生長2', '根が太る', '収穫期'], make(k, s) {
  if (s === 0) return k.sown({c: '#b5713c', size: .55});
  if (s === 1) return k.sprout({h: 4.5, len: 3, w: 3.2, c: '#7cc25a', shape: 'heart', stem: '#e3d3d0'});
  const n = [0, 0, 5, 8, 10, 10][s], L = [0, 0, 17, 32, 42, 44][s], r = [0, 0, .7, 1.6, 4.4, 6.8][s], h = [0, 0, .6, 1, 7, 20][s];
  k.lathe([[r * .96, -1], [r, h * .5], [r * .97, h * .78], [r * .7, h * .97], [0, h * 1.03]], ['#fffdf4', '#fbfaea', '#c9e09a', '#93c25e', '#8aba58'], {seg: s > 3 ? 9 : 6});
  for (let i = 0; i < n; i++) { const t = i / (n - 1); cut(k, {y: h * .95, yaw: i * G + 10, len: L * k.r(.88, 1) * (1 - t * .15), w: L * .4, pitch: (s === 5 ? 54 : 42) + t * (s === 5 ? 28 : 38), bend: 66 - t * 16, n: s === 2 ? 4 : 5, start: .26, c: k.j(k.mix('#357a34', '#4f9a41', t), .05), c2: k.mix('#4b9440', '#7dbc56', t), rw: L * .019}); }
}};

PLANTS['カブ'] = {names: ['種まき', '発芽', '生長1', '生長2', '根が太る', '収穫期'], make(k, s) {
  if (s === 0) return k.sown({c: '#7a4a30', r: 4, size: .32});
  if (s === 1) return k.sprout({h: 2.5, len: 2.1, w: 2.2, c: '#8fd062', shape: 'heart'});
  const n = [0, 0, 5, 7, 8, 8][s], L = [0, 0, 11, 21, 27, 28][s], r = [0, 0, .5, 1.3, 4, 7.6][s], y = r * .62;
  if (s > 2) { k.lathe([[r * .45, y - r * .8], [r * .92, y - r * .4], [r, y], [r * .82, y + r * .5], [r * .32, y + r * .78], [0, y + r * .8]], ['#e9e6d2', '#fbfaf0', '#ffffff', '#ffffff', '#dcebb8', '#a8cf78'], {seg: 10}); }
  for (let i = 0; i < n; i++) { const t = i / (n - 1), a = i * G; k.leaf({x: Math.sin(a * RD) * r * .16, z: Math.cos(a * RD) * r * .16, y: s > 2 ? y + r * .72 : 0, yaw: a, len: L * .62 * (1 - t * .15), w: L * .3, stalk: L * .4, stalkR: L * .02, pitch: 52 + t * 30, bend: 58 - t * 15, fold: 14, wave: L * .012, c: k.j(k.mix('#58a83e', '#7cc552', t), .05), c2: '#9ad466', vein: '#e2f2bb', shape: 'oval', seg: 4}); }
}};

PLANTS['ニンジン'] = {names: ['種まき', '発芽', '生長1', '生長2', '根が太る', '収穫期'], make(k, s) {
  if (s === 0) return k.sown({c: '#a98a58', r: 3.5, n: 4, size: .28});
  if (s === 1) { k.sprout({h: 2.4, len: 3, w: .5, c: '#7cc25a', shape: 'strap'}); return feather(k, {y: 2.2, yaw: 100, len: 3, w: 2.4, pitch: 75, bend: 20, n: 2, c: '#6db550', c2: '#8ccb62', rw: .1}); }
  const n = [0, 0, 4, 6, 7, 7][s], L = [0, 0, 12, 25, 34, 35][s], r = [0, 0, 0, 0, 2.4, 4.6][s], h = [0, 0, 0, 0, 2.2, 9][s];
  if (r) k.lathe([[r * .97, -.5], [r, h * .7], [r * .6, h], [0, h * .9]], ['#e8691c', '#f98a2c', '#dd7a2c', '#7d9a3c'], {seg: 6});
  for (let i = 0; i < n; i++) { const t = i / (n - 1); feather(k, {y: h * .9, yaw: i * G, len: L * k.r(.9, 1.05), w: L * .8, pitch: 52 + t * 32, bend: 62 - t * 25, n: s === 2 ? 3 : 4, c: k.j(k.mix('#3f8a35', '#5ba544', t), .06), c2: k.mix('#5fae48', '#8fcd62', t), rw: L * .012}); }
}};

const BROAD = [[.26, -.2], [.5, -.06], [.54, .24], [.45, .58], [.24, .87]];
PLANTS['ゴボウ'] = {names: ['種まき', '発芽', '生長1', '生長2', '葉がしげる', '収穫期'], make(k, s) {
  if (s === 0) return k.sown({c: '#8f7a62', size: .6});
  if (s === 1) return k.sprout({h: 3.5, len: 4, w: 2.4, c: '#83b86a', shape: 'round', stem: '#c9a6a0'});
  const n = [0, 0, 3, 5, 9, 7][s], L = [0, 0, 13, 30, 44, 40][s], K = [0, 0, 9, 24, 42, 50][s], r = [0, 0, 0, .8, 1.6, 5.2][s], h = [0, 0, 0, 0, 0, 17][s];
  if (r) k.lathe([[r * .9, -1], [r, h * .35], [r * .88, h * .38], [r * .97, h * .72], [r * .72, h + .6], [0, h + 1]], ['#94704c', '#c39c6c', '#8a6646', '#c39c6c', '#a07a52', '#a07a52'], {seg: 8});
  for (let i = 0; i < n; i++) { const t = i / n, a = i * G + (s === 5 ? 173 : 30), p = ((s === 5 ? 60 : 50) + t * (s === 5 ? 24 : 32)) * RD, q = K * (1 - t * .12), g = 1 - t * .3, X = Math.sin(a * RD), Z = Math.cos(a * RD), o = Math.cos(p) * q, e = [X * o, h + Math.sin(p) * q, Z * o];
    k.tube([[X * r * .3, h, Z * r * .3], [X * o * .42, h + (e[1] - h) * .58, Z * o * .42], e], .4 + L * .022, .2 + L * .012, '#a4616a', '#a9bd84', 4);
    heart(k, {x: e[0], y: e[1], z: e[2], yaw: a, len: L * g, w: L * .92 * g, pitch: (s === 5 ? 14 : 8) + t * 22, bend: 48, fold: 12, wave: L * .04, out: BROAD, c: k.j(k.mix('#46743f', '#628f4c', t), .05), c2: k.mix('#5a8748', '#80a960', t), vein: '#a9c486'}); }
}};

PLANTS['サツマイモ'] = {names: ['苗の植えつけ', '根づき', '生長1', 'つるがのびる', 'つるがしげる', '収穫期'], make(k, s) {
  const lf = (x, y, z, yaw, L, o = {}) => heart(k, {x, y, z, yaw, len: L, w: L * .98, pitch: 12, bend: 35, fold: 10, c: k.j(s === 5 ? '#5d9440' : '#46913f', .07), c2: s === 5 ? '#a3b754' : '#6db355', vein: s === 5 ? '#8f9a50' : '#6f9a58', ...o});
  if (s < 2) { // a cut vine pushed into the soil at a slant
    k.lathe([[7, 0], [5, 1.3], [0, 1.9]], ['#6b4a30', '#7d5a3c', '#86623f'], {seg: 6});
    const up = s ? 1 : .45, P = [[-6, .6, -2], [0, 4, 0], [6, 4 + 7 * up, 1.5], [10, 4 + 13 * up, 3]]; k.tube(P, .75, .5, '#9a5470', '#86a95a', 5);
    const N = [[1, -40, 6], [2, 160, 7], [2, 20, 8], [3, 95, 8], [3, -60, 5]]; if (s) N.splice(1, 1);
    for (const [i, a, L] of N) { const p = P[i], X = Math.sin(a * RD) * 3.5, Z = Math.cos(a * RD) * 3.5, h = s ? 3 : .2; k.tube([p, [p[0] + X, p[1] + h, p[2] + Z]], .28, .22, '#9a6a78', '#86a95a', 3); lf(p[0] + X, p[1] + h, p[2] + Z, a, L, s ? {} : {pitch: -15, bend: 45, c: '#5b9548'}); }
    return;
  }
  const n = [0, 0, 3, 5, 6, 5][s], L = [0, 0, 17, 38, 46, 46][s], m = [0, 0, 3, 4, 6, 5][s], B = [0, 0, 9, 14, 17, 16][s];
  k.ring(n, (i, a) => k.at({yaw: a}, () => {
    const w = k.r(4, 7) * (i % 2 ? 1 : -1) * L / 45, P = t => [Math.sin(t * 5) * w, 1.2 + Math.sin(Math.min(1, t * 2.2) * Math.PI) * L * .1, 2 + L * t];
    k.tube([0, .25, .5, .75, 1].map(P), .85, .4, '#8e4a68', '#8aa85a', 3);
    for (let j = 0; j < m; j++) { const t = (j + .8) / (m - .2), p = P(t), d = j === m - 1 ? 0 : (j % 2 ? 1 : -1) * k.r(45, 80), g = B * (1.05 - t * .4) * k.r(.9, 1.1), o = d ? 5 : 1, X = Math.sin(d * RD) * o, Z = Math.cos(d * RD) * o * .5, y = p[1] + (s > 3 ? 6 : 4) * (1.2 - t * .8); k.tube([p, [p[0] + X, y, p[2] + Z]], .32, .25, '#9a6a78', '#86a95a', 3); lf(p[0] + X, y, p[2] + Z, d * .8, g); }
  }), s === 5 ? 81 : 20, 6);
  k.lathe([[3, -.5], [2.6, 1.6], [0, 3]], ['#7a4a52', '#9a5470', '#8aa05a'], {seg: 6});
  if (s === 3 || s === 4) k.ring(4, (i, a) => { const X = Math.sin(a * RD), Z = Math.cos(a * RD); k.tube([[0, 1, 0], [X * 3, 8, Z * 3]], .35, .25, '#9a6a78', '#86a95a', 3); lf(X * 3, 8, Z * 3, a, B * .9); });
  if (s === 5) for (const [a, q, R, len, lift] of [[45, 8, 6.4, 27, 6.5], [-12, 8, 5.4, 23, 4.5], [106, 7, 5.6, 25, 4.5]]) k.at({x: Math.sin(a * RD) * q, y: lift, z: Math.cos(a * RD) * q, yaw: a, tilt: 104}, () => { k.lathe([[0, -2], [R * .5, 0], [R * .95, len * .28], [R, len * .55], [R * .6, len * .82], [R * .15, len], [0, len * 1.12]], ['#6e2444', '#8a2f54', '#a63e66', '#9c375e', '#8a2f54', '#74284a', '#8a5a4a'], {seg: 8}); });
}};

PLANTS['サトイモ'] = {names: ['種いも', '芽が出る', '生長1', '生長2', '葉が大きく', '収穫期'], make(k, s) {
  const corm = (x, y, z, r, yaw = 0, tilt = 0, bud = '#e9c9c0') => k.at({x, y, z, yaw, tilt}, () => k.lathe([[r * .5, -r * .7], [r * .97, -r * .25], [r * .9, -r * .02], [r, r * .2], [r * .84, r * .5], [r * .72, r * .72], [r * .26, r * 1.12], [0, r * 1.4]], ['#55382a', '#7e5a40', '#4f3426', '#94704f', '#5a3d2c', '#94704f', '#a88464', bud], {seg: 8}));
  if (s === 0) { k.lathe([[9, 0], [6.5, 1.2], [0, 1.6]], ['#6b4a30', '#7d5a3c', '#86623f'], {seg: 9}); return corm(0, 3, 0, 4.6, 45, 14, '#f7dfe0'); }
  if (s === 1) { corm(0, .8, 0, 3.6); k.tube([[0, 4, 0], [0, 10, .3], [.8, 17, .8]], 1.1, .15, '#dcc4b8', '#8cc46a', 5); k.tube([[0, 4, 0], [2.5, 9, 1.5]], .55, .4, '#c9b89a', '#8cc46a', 4); return heart(k, {x: 2.5, y: 9, z: 1.5, yaw: 60, len: 7, w: 5.5, pitch: 10, bend: 30, c: '#6db85a', c2: '#8fd06c'}); }
  const n = [0, 0, 3, 5, 8, 7][s], L = [0, 0, 19, 36, 50, 47][s], K = [0, 0, 24, 58, 88, 98][s], SH = [[.2, -.3], [.44, -.17], [.5, .15], [.4, .5], [.2, .8]];
  for (let i = 0; i < n; i++) { const t = i / n, a = i * G + (s === 5 ? 173 : 45), X = Math.sin(a * RD), Z = Math.cos(a * RD), q = K * (.72 + .33 * t), o = q * ((s === 5 ? .36 : .46) - t * .24), b = 1 + K * .02, y = s > 3 ? 3 : 0;
    k.tube([[X * b, y, Z * b], [X * (b + o * .3), y + q * .5, Z * (b + o * .3)], [X * (b + o), y + q, Z * (b + o)]], .6 + K * .022, .35 + K * .009, s > 3 ? '#8b7a5e' : '#a8b080', '#9ccb74', 5);
    heart(k, {x: X * (b + o), y: y + q, z: Z * (b + o), yaw: a, len: L * (1 - t * .2), w: L * .8 * (1 - t * .2), pitch: (s === 5 ? 0 : -6) - 14 * (1 - t), bend: 36, fold: -7, c: k.j(k.mix('#2f8a50', '#4aa65a', t), .04), c2: k.mix('#4aa65c', '#74c468', t), vein: '#c3e6a4', out: SH}); }
  if (s === 4) corm(0, .5, 0, 5);
  if (s === 5) { corm(0, 6, 0, 11, 0, 0, '#8cbf6a'); k.ring(6, (i, a) => { const q = 17 + (i % 2) * 3, r = i % 2 ? 7 : 8.5; corm(Math.sin(a * RD) * q, r * .55, Math.cos(a * RD) * q, r, a, 22, '#d9b8a4'); }, 45, 6); }
}};

PLANTS['ショウガ'] = {names: ['種しょうが', '芽が出る', '生長1', '生長2', '葉がしげる', '収穫期'], make(k, s) {
  const Y = '#d9b160', YL = '#f0d592', P = '#ec8f9c', knob = (x, y, z, rx, ry, rz, a = Y, b = YL) => k.blob(x, y, z, rx, ry, rz, a, b, {seg: s < 2 ? 6 : 7, rings: 4});
  const cane = (x, z, y, H, lean, yaw, m, L) => { // one reed with leaves alternating left and right
    k.at({x, y, z, yaw}, () => { const Q = t => [0, H * t, lean * t * t]; k.tube([0, .1, .55, 1].map(Q), .35 + H * .011, .25, s > 3 ? P : '#f0c4b8', '#79b456', 4);
      for (let j = 0; j < m; j++) { const t = .26 + .7 * j / Math.max(1, m - 1), p = Q(t); k.leaf({x: 0, y: p[1], z: p[2], yaw: j % 2 ? 78 : -78, len: L * (1 - Math.abs(t - .6) * .5), w: L * .2, pitch: 34 + t * 18, bend: 48, fold: 12, c: k.j(s === 5 ? k.mix('#c4b750', '#6fa844', t + .25) : k.mix('#3f8f3c', '#62ae48', t), .06), c2: s === 5 ? '#d2c868' : '#8cc85c', shape: 'lance', seg: 3}); }
      k.leaf({x: 0, y: H * .98, z: lean, yaw: 0, len: L * .7, w: L * .14, pitch: 78, bend: 20, c: '#7cc052', c2: '#a5d86c', shape: 'lance', seg: 3}); });
  };
  if (s < 2) { k.lathe([[8, 0], [6, 1.1], [0, 1.5]], ['#6b4a30', '#7d5a3c', '#86623f'], {seg: 7}); knob(-2, 1.8, 0, 3.8, 2.6, 2.8); knob(2.4, 2, 1, 2.8, 2.2, 2.2);
    if (!s) return k.blob(3.4, 4, 1.4, 1, 1.5, 1, '#f3c9b8', P, {seg: 6, rings: 3});
    k.tube([[2.6, 3.6, 1], [2.6, 7, 1], [2.8, 13, 1.1]], .95, .1, P, '#8cc85c', 5); return k.tube([[-1.5, 3.6, 0], [-1.6, 8, .2]], .8, .1, P, '#a5d06c', 4); }
  const n = [0, 0, 2, 4, 7, 7][s], H = [0, 0, 20, 42, 60, 60][s], L = [0, 0, 13, 20, 24, 24][s], m = [0, 0, 5, 7, 6, 6][s], b = [0, 0, 1.2, 3, 5, 5.5][s];
  k.ring(n, (i, a) => { const q = i ? b : 0; cane(Math.sin(a * RD) * q, Math.cos(a * RD) * q, s === 5 ? 5 : 0, H * k.r(.78, 1.05), H * (i ? .26 : .05), a, m, L); }, 45);
  if (s === 4) k.ring(4, (i, a) => knob(Math.sin(a * RD) * 5, .4, Math.cos(a * RD) * 5, 2.6, 2, 2.4, Y, P), 20);
  if (s === 5) { knob(0, 3, 0, 7, 4.6, 6.5); k.ring(6, (i, a) => { const X = Math.sin(a * RD), Z = Math.cos(a * RD), q = i % 2 ? 9.5 : 11; knob(X * q, 2.8, Z * q, 4.9, 4, 4.7); if (i % 2 === 0) k.at({x: X * (q + 2.2), y: 4.2, z: Z * (q + 2.2), yaw: a, tilt: 40}, () => k.lathe([[1.9, 0], [1.6, 2], [0, 4.6]], ['#f0d592', P, '#e2707f'], {seg: 6})); }, 45, 6); }
}};

PLANTS['その他'] = {names: ['種まき', '発芽', '生長1', '生長2', '花が咲く', '収穫期'], make(k, s) {
  if (s === 0) return k.sown({c: '#e6d3a0', size: .55});
  if (s === 1) return k.sprout({h: 3.5, len: 3.2, w: 2.2, c: '#86cc62'});
  const H = [0, 0, 12, 27, 38, 38][s], n = [0, 0, 3, 4, 6, 6][s], L = [0, 0, 10, 17, 19, 19][s];
  k.tube([[0, 0, 0], [.4, H * .5, 0], [0, H, 0]], .5 + H * .018, .5, '#8fae5c', '#9ccc68', 5);
  for (let i = 0; i < n; i++) { const t = i / (n - 1), g = 1 - Math.abs(t - .3) * .55; for (const e of [0, 180]) k.leaf({y: H * (.14 + .84 * t), yaw: i * 90 + e + i * 12, len: L * g, w: L * .56 * g, stalk: L * .12, pitch: 22 + t * 38, bend: 48, fold: 14, c: k.j(k.mix('#4a9a4e', '#79c25c', t), .05), c2: k.mix('#68b45c', '#a3da74', t), vein: '#cfeaa8', seg: 4}); }
  if (s === 3) k.ring(4, (i, a) => { const X = Math.sin(a * RD), Z = Math.cos(a * RD); k.tube([[0, H * .35, 0], [X * 7, H * .62, Z * 7], [X * 10, H * .85, Z * 10]], .5, .35, '#8fae5c', '#9ccc68', 4); for (const e of [-55, 55, 0]) k.leaf({x: X * 10, y: H * .85, z: Z * 10, yaw: a + e, len: 9, w: 5.4, pitch: e ? 22 : 55, bend: 40, c: k.j('#6cba58'), c2: '#a3da74', vein: '#b9df92', seg: 3}); }, 20);
  if (s < 4) return;
  const top = [[0, H + 9, 0, 0]]; k.ring(5, (i, a) => top.push([Math.sin(a * RD) * 12, H + 2 - (i % 2) * 3, Math.cos(a * RD) * 12, a]), 45);
  top.forEach(([x, y, z, a], i) => { k.tube([[0, H * .8, 0], [x * .6, y - 5, z * .6], [x, y, z]], .55, .4, '#8fbf60', '#a3cf70', 4);
    if (s === 4) k.flower(x, y, z, 5.6, 6, i % 2 ? '#ffe3ec' : '#ffffff', '#f5bd34', {yaw: a, tilt: i ? 32 : 12, cup: 14, w: .72});
    else { k.blob(x, y + 2.6, z, 4.3, 4, 4.3, '#f0a63a', '#ffd968', {seg: 8, rings: 5}); k.ring(4, (j, b) => k.leaf({x, y, z, len: 5, w: 2.6, yaw: b, pitch: 5, bend: -70, c: '#7cb955', seg: 2}), 0, 0); } });
}};
}

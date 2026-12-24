// 実もの10種。Helpers are local to this block.
{
const D = Math.PI / 180, SIX = ['種まき', '発芽', '生長1', '生長2', '花が咲く', '実がなる'];
const add = (p, q) => p.map((v, i) => v + q[i]), pol = (yaw, r, y = 0) => [Math.sin(yaw * D) * r, y, Math.cos(yaw * D) * r];
// leaf with a hand-made outline: ws = width at each step from base to tip (used for toothed edges)
const blade = (k, {x = 0, y = 0, z = 0, yaw = 0, len, w, pitch = 30, bend = 40, fold = 14, ws, c, c2, vein}) => {
  const n = ws.length - 1, v = [], f = [], C = []; let px = 0, py = 0;
  c2 = c2 || k.mix(c, '#ffffff', .12); vein = vein || k.mix(c, '#ffffff', .25);
  ws.forEach((q, i) => {
    const t = i / n, a = (pitch - bend * t) * D; if (i) { px += Math.cos(a) * len / n; py += Math.sin(a) * len / n; }
    const h = q * w / 2, up = Math.sin(fold * D) * h, sd = Math.cos(fold * D) * h, nx = -Math.sin(a), ny = Math.cos(a), e = k.mix(c, c2, t);
    v.push([-sd, py + ny * up, px + nx * up], [0, py, px], [sd, py + ny * up, px + nx * up]); C.push(e, k.mix(vein, c2, t * .8), e);
    if (i) { const b = i * 3; f.push([b - 3, b, b + 1], [b - 3, b + 1, b - 2], [b - 2, b + 1, b + 2], [b - 2, b + 2, b - 1]); }
  });
  k.at({x, y, z, yaw}, () => k.mesh(v, f, C));
};
// hand-shaped leaf on a long stalk (okra)
const palm = (k, {x = 0, y = 0, z = 0, yaw = 0, pitch = 40, stalk = 10, sr = .5, r = 12, n = 5, spread = 50, deep = .42, fat = .24, droop = .18, tilt = 15, c, vein = '#a9cf7c', sc = '#8fb865'}) => k.at({x, y, z, yaw}, () => {
  const e = [0, Math.sin(pitch * D) * stalk, Math.cos(pitch * D) * stalk]; k.tube([[0, 0, 0], [0, e[1] * .55, e[2] * .5], e], sr, sr * .7, sc, vein, 4);
  k.at({y: e[1], z: e[2], tilt}, () => {
    const v = [[0, .04 * r, 0]], C = [vein], f = [], pt = (a, l, h, q) => { v.push([Math.sin(a * D) * l, h * r, Math.cos(a * D) * l]); C.push(q); return v.length - 1; }, edge = k.mix(c, '#ffffff', .1); let last = -1;
    for (let i = 0; i < n; i++) {
      const o = i - (n - 1) / 2, a = o * spread, l = r * (1 - .11 * Math.abs(o));
      const L = pt(a - spread * fat * 1.25, l * .62, -droop * .25, c), T = pt(a, l, -droop, edge), M = pt(a, l * .6, .02 - droop * .1, k.mix(vein, c, .45)), R = pt(a + spread * fat * 1.25, l * .62, -droop * .25, c);
      if (last >= 0) { const N = pt(a - spread / 2, r * deep, .05, k.mix(c, '#000000', .1)); f.push([0, last, N], [0, N, L]); }
      f.push([0, L, M], [0, M, R], [L, T, M], [M, T, R]); last = R;
    }
    k.mesh(v, f, C);
  });
});
// round body like k.lathe, with two shiny streaks
const shiny = (k, pf, cs, hi, {seg = 8, ribs = 0, rib = .1, amt = .55} = {}) => {
  const v = [], f = [], C = [], L = pf.length;
  pf.forEach(([r, y], i) => { for (let a = 0; a < seg; a++) { const t = a / seg * Math.PI * 2, q = r * (ribs ? 1 + rib * Math.cos(t * ribs) : 1), c = Array.isArray(cs) ? cs[i] : cs; v.push([Math.cos(t) * q, y, Math.sin(t) * q]); C.push(i && i < L - 2 && a % (seg >> 1) === 1 ? k.mix(c, hi, amt) : c); } });
  for (let i = 0; i < L - 1; i++) for (let a = 0; a < seg; a++) { const b = (a + 1) % seg, p = i * seg; if (pf[i][0]) f.push([p + a, p + seg + b, p + b]); if (pf[i + 1][0]) f.push([p + a, p + seg + a, p + seg + b]); }
  k.mesh(v, f, C);
};
// hang fn from p: a stalk that droops outward, then fn drawn pointing down (its +y is down)
const hang = (k, p, yaw, out, drop, r, c, fn, lean = 12) => k.at({x: p[0], y: p[1], z: p[2], yaw}, () => { k.tube([[0, 0, 0], [0, -drop * .2, out * .8], [0, -drop, out]], r, r, c, c, 4); k.at({y: -drop, z: out, tilt: 180 - lean, yaw: 0}, fn); });
// flower on a short stalk, facing out and a little up so it shows from above
const bloom = (k, p, yaw, r, n, c, eye, sc, o = {}) => k.at({x: p[0], y: p[1], z: p[2], yaw}, () => { k.tube([[0, 0, 0], [0, 2, 9]], .5, .4, sc, sc, 3); k.flower(0, 2, 9, r, n, c, eye, {tilt: 48, cup: 6, w: .8, ...o}); });
// forked plant: trunk, m branches opening like a cup. leaf(p, yaw, u, i) is called along each. returns where(branch, u)
const fork = (k, {H, h0, m, R, r, c, c2, per, leaf, start = 0, from = .2}) => {
  k.tube([[0, 0, 0], [.4, h0 * .5, 0], [0, h0, 0]], r, r * .8, c, c2, 6);
  const where = (b, u) => pol(start + b * 360 / m, R * u ** .75, h0 + (H - h0) * u * (b % 2 ? .93 : 1));
  for (let b = 0; b < m; b++) {
    k.tube([0, .3, .65, 1].map(u => where(b, u)), r * .7, r * .3, c2, c2, 4);
    for (let i = 0; i < per; i++) { const u = from + (1 - from) * i / Math.max(1, per - 1); leaf(where(b, u), start + b * 360 / m + (i === per - 1 ? 0 : (i % 2 ? 75 : -75)) + k.r(-14, 14), u, i); }
  }
  return where;
};

// ---- ミニトマト: slender and tall, long double-row trusses ripening from the top bead down
PLANTS['ミニトマト'] = {names: SIX, make(k, s) {
  if (s === 0) return k.sown({c: '#e6d6a4', n: 4, size: .4});
  if (s === 1) return k.sprout({h: 4.5, len: 2.8, w: 1, shape: 'lance', stem: '#b98fa0'});
  const H = [0, 0, 26, 88, 140, 172][s], n = [0, 0, 5, 9, 10, 8][s], L = [0, 0, 13, 29, 37, 38][s], pt = t => [Math.sin(t * 8) * 2.4 * t, H * t, Math.cos(t * 6) * 2.2 * t];
  k.tube([0, .2, .4, .6, .8, 1].map(pt), H * .006 + .5, .5, '#74a24c', '#8fc262');
  for (let i = 0; i < n; i++) { const t0 = s === 5 ? .3 : .13, t = t0 + (.98 - t0) * i / (n - 1), p = pt(t), g = 1 - Math.abs(t - .5) * .7; k.pinnate({x: p[0], y: p[1], z: p[2], yaw: i * 137.5, len: L * g, pitch: 42 + t * 20, bend: 70, n: 2, start: .42, ll: L * .56 * g, lw: L * .37 * g, c: k.j(k.mix('#458a3e', '#76b852', t), .05), shape: 'oval', seg: 3, rib: .4}); }
  for (let i = 0; i < (s === 4 ? 4 : s === 5 ? 4 : 0); i++) {
    const t = (s === 4 ? [.32, .5, .68, .86] : [.27, .44, .61, .79])[i], p = pt(t), a = 60 + i * 137.5;
    k.at({x: p[0], y: p[1], z: p[2], yaw: a}, () => {
      if (s === 4) { k.tube([[0, 0, 0], [0, 3, 8], [0, 0, 15], [0, -6, 19]], .5, .35, '#86b85a', '#86b85a', 3); for (const [x, y, z] of [[-3, 1, 10], [3, 0, 14], [-1, -6, 19]]) k.flower(x, y, z, 4.8, 5, '#ffe03a', '#f0b020', {tilt: 65, cup: -8, w: .5}); return; }
      const q = [[0, 0, 0], [0, 4, 8], [0, 1, 14], [0, -9, 17.5], [0, -20, 18.5], [0, -30, 18]]; k.tube(q, .6, .35, '#7fae52', '#7fae52', 3);
      for (let j = 0; j < 8; j++) { const u = j / 7, y = -1 - 31 * u, z = 14 + 4 * Math.sin(u * 2.2), x = j === 7 ? 0 : (j % 2 ? 1 : -1) * 4.1, ripe = 1.5 - u * .9 - i * .3, c = ripe > .55 ? k.mix('#f0702a', '#e02a1c', (ripe - .55) * 4) : k.mix('#a5cc5a', '#f0a030', ripe * 1.8); k.blob(x, y, z + (j % 2 ? 1 : -1), 4.3, 4.3, 4.3, k.mix(c, '#8a1408', .1), k.mix(c, '#ffffff', .14), {seg: 6, rings: 4}); }
    });
  }
}};

// ---- ナス: purple-black stems, big wavy leaves, heavy glossy fruit
PLANTS['ナス'] = {names: SIX, make(k, s) {
  const P = '#4a2350', V = '#7d4a86';
  if (s === 0) return k.sown({c: '#e8c987', n: 4, size: .42});
  if (s === 1) return k.sprout({h: 3.6, len: 2.9, w: 1.5, c: '#6fae5c', stem: '#8a4f92'});
  const lf = (p, yaw, L, pitch, seg = 5) => k.leaf({x: p[0], y: p[1], z: p[2], yaw, len: L, w: L * .7, stalk: L * .28, stalkR: L * .022 + .1, pitch, bend: 62, fold: 10, wave: L * .025, shape: 'oval', seg, c: k.j('#457f48', .06), c2: '#6fa35e', vein: '#6f7a78'});
  if (s === 2) { k.tube([[0, 0, 0], [.3, 8, 0], [0, 17, 0]], .7, .4, P, V); for (let i = 0; i < 6; i++) lf([0, 5 + i * 2.4, 0], i * 137.5, 15 - Math.abs(i - 2) * 1.6, 22 + i * 9); return; }
  const H = [0, 0, 0, 62, 96, 108][s], L4 = s === 3 ? 19 : 24; k.tube([[0, H * .2, 0], [0, H * .72, 0]], 1, .5, '#3c1c42', '#5d2f66', 4);
  const w = fork(k, {H, h0: H * .24, m: 3, R: H * .3, r: 1.7, c: '#3c1c42', c2: '#5d2f66', per: [0, 0, 0, 5, 7, 7][s], start: 15, from: s === 5 ? .24 : .14, leaf: (p, y, u) => lf(p, y, (s === 3 ? 24 : 29) * (1.12 - u * .42), 26 + u * 26)});
  for (let i = 0; i < 4; i++) lf([0, H * (.36 + i * .1), 0], i * 137.5 + 60, L4 * (1 - i * .1), 30 + i * 14, 4); lf([0, H * .22, 0], 75, s === 3 ? 20 : 23, 12); if (s < 5) lf([0, H * .17, 0], 200, 20, 10);
  if (s === 4) for (const [b, u, o] of [[0, .45, 30], [1, .5, -20], [2, .4, 10], [0, .8, -45], [1, .88, 50], [2, .8, 0]]) bloom(k, w(b, u), 15 + b * 120 + o, 7.5, 5, '#9d5fd8', '#ffd83a', V, {w: .95});
  if (s === 5) for (const [b, u, o, g] of [[0, .4, 30, 1.3], [1, .45, -15, 1.35], [2, .36, 15, 1.25], [0, .82, -30, 1.05], [1, .85, 40, 1], [2, .78, -20, 1.1]]) hang(k, w(b, u), 15 + b * 120 + o, 11, 4, .8, P, () => k.at({s: g}, () => {
    shiny(k, [[2.2, 0], [3.4, 3], [4.6, 8], [5.4, 13], [5, 17.5], [3, 20.5], [0, 21.4]], '#3b1552', '#c9aef5', {seg: 8, amt: .6});
    k.lathe([[0, -1.4], [2.6, -.6], [3.9, 2.4]], ['#6b3a70', '#5a2a60', '#43204a'], {seg: 6}); k.ring(5, (i, a) => k.leaf({y: 1.2, yaw: a, len: 5, w: 3, pitch: 62, bend: -28, z: 0, c: '#54285c', c2: '#74407c', seg: 2, shape: 'lance'}), 0, 0);
  }));
}};

// shared seedling / flower for the pepper family (habits, leaves and fruit differ below)
const seedling = (k, h, n, L, wr, c) => { k.tube([[0, 0, 0], [.2, h * .5, 0], [0, h, 0]], .55, .35, '#7da653', '#8cbc5c', 4); for (let i = 0; i < n; i++) k.leaf({y: h * (.35 + .65 * i / (n - 1)), yaw: i * 137.5, len: L * (1 - Math.abs(i / n - .4) * .5), w: L * wr, stalk: L * .25, pitch: 20 + i * 9, bend: 45, c: k.j(c, .05), shape: 'lance', seg: 4}); };
const white = (k, p, yaw, r) => bloom(k, p, yaw, r, 5, '#fdfdf6', '#c2c94a', '#86b45a');

// ---- ピーマン: sturdy, broad glossy leaves, blocky bells
PLANTS['ピーマン'] = {names: SIX, make(k, s) {
  if (s === 0) return k.sown({c: '#f0dfa6', n: 3, size: .55});
  if (s === 1) return k.sprout({h: 3.4, len: 3, w: 1.4, c: '#69b350', shape: 'lance'});
  const G = '#2f7a3a'; if (s === 2) return seedling(k, 15, 7, 12, .55, G);
  const H = [0, 0, 0, 46, 72, 80][s], L = [0, 0, 0, 17, 21, 21][s];
  const w = fork(k, {H, h0: H * .27, m: 4, R: H * .33, r: 1.4, c: '#5f8a42', c2: '#79a850', per: [0, 0, 0, 4, 6, 6][s], from: .25, leaf: (p, y, u) => k.leaf({x: p[0], y: p[1], z: p[2], yaw: y, len: L * (1.15 - u * .35), w: L * .58, stalk: L * .22, stalkR: .35, pitch: 32 + u * 25, bend: 58, fold: 18, c: k.j(k.mix(G, '#4a9a42', u), .05), shape: 'lance', seg: 4})});
  if (s === 4) for (let i = 0; i < 8; i++) white(k, w(i % 4, i < 4 ? .55 : .92), i * 90 + (i % 2 ? 25 : -25), 5.4);
  if (s === 5) for (let i = 0; i < 7; i++) hang(k, w(i % 4, i < 4 ? .42 : .85), i * 90 + (i % 2 ? 22 : -22), 10, 3, .8, '#8cc04a', () => k.at({s: i < 4 ? 1.1 : .9, yaw: i * 30}, () => {
    const c = '#5cb52a'; shiny(k, [[0, 1.4], [3, 0], [5.2, 1.6], [5.6, 6], [4.8, 11], [3, 13], [0, 11.6]], ['#3c8420', '#4a9a24', c, c, '#54ab28', '#489a24', '#38801e'], '#e2ffa8', {ribs: 4, rib: .13, amt: .5}); k.lathe([[0, -1], [2.4, -.2], [2.6, .9]], '#7fae44', {seg: 5});
  }));
}};

// ---- シシトウ: airy, small leaves, many thin wrinkled pods dangling below
PLANTS['シシトウ'] = {names: SIX, make(k, s) {
  if (s === 0) return k.sown({c: '#f4e6b8', n: 4, size: .45});
  if (s === 1) return k.sprout({h: 3.8, len: 2.6, w: 1, c: '#86c35c', shape: 'lance'});
  const G = '#4d9540'; if (s === 2) return seedling(k, 17, 8, 10, .42, G);
  const H = [0, 0, 0, 50, 72, 78][s], L = [0, 0, 0, 16, 18, 17][s];
  const w = fork(k, {H, h0: H * .34, m: 5, R: H * .42, r: 1.2, c: '#6a9548', c2: '#86b45a', per: [0, 0, 0, 5, 7, 6][s], from: .2, leaf: (p, y, u) => k.leaf({x: p[0], y: p[1], z: p[2], yaw: y, len: L * (1.1 - u * .2), w: L * .42, stalk: L * .2, stalkR: .3, pitch: 40 + u * 20, bend: 55, c: k.j(k.mix(G, '#72b550', u), .05), shape: 'lance', seg: 3})});
  if (s === 4) for (let i = 0; i < 10; i++) white(k, w(i % 5, i < 5 ? .5 : .92), i * 72 + (i % 2 ? 30 : -30), 4.6);
  if (s === 5) for (let i = 0; i < 14; i++) { const b = i % 5; hang(k, w(b, i < 5 ? .38 : i < 10 ? .68 : .95), b * 72 + [-28, 26, 0][i / 5 | 0] + k.r(-8, 8), 7, 2.5, .5, '#a5cf62', () => {
    const c = k.j('#8fd23a', .05), d = k.mix(c, '#2f6a18', .22), pts = [[1.3, 0], [2, 2.4], [1.7, 5], [2.05, 7.8], [1.75, 10.6], [2.05, 13.4], [1.75, 16.4], [0, 16.6]]; k.lathe(pts, [d, c, d, c, d, c, c, d], {seg: 5}); k.lathe([[0, -.8], [1.9, .7]], '#5d9a34', {seg: 5});
  }, k.r(4, 24)); }
}};

// ---- トウガラシ: compact, narrow dark leaves, red pods standing in bunches on top
PLANTS['トウガラシ'] = {names: SIX, make(k, s) {
  if (s === 0) return k.sown({c: '#eec878', n: 5, size: .42});
  if (s === 1) return k.sprout({h: 3, len: 2.4, w: 1.05, c: '#5da34e', shape: 'lance', stem: '#a9b890'});
  const G = '#33703a'; if (s === 2) return seedling(k, 13, 9, 9, .34, G);
  const H = [0, 0, 0, 38, 54, 58][s], L = [0, 0, 0, 11, 12.5, 12.5][s], m = s === 3 ? 5 : 6;
  const w = fork(k, {H, h0: H * .36, m, R: H * .42, r: 1.1, c: '#56803e', c2: '#6d9a4a', per: s === 3 ? 4 : 5, from: .3, leaf: (p, y, u) => k.leaf({x: p[0], y: p[1], z: p[2], yaw: y, len: L * (1.15 - u * .15), w: L * .32, stalk: L * .15, stalkR: .28, pitch: 34 + u * 6, bend: 42, c: k.j(k.mix(G, '#4c8d44', u), .05), shape: 'lance', seg: 3})});
  k.tube([[0, H * .34, 0], [0, H * .98, 0]], .7, .4, '#6d9a4a', '#6d9a4a', 4); k.ring(5, (i, a) => k.leaf({y: H * .9, yaw: a, len: L, w: L * .32, pitch: 35, bend: 45, c: k.j('#4c8d44', .05), shape: 'lance', seg: 3}));
  const tips = [[0, H * .97, 0]]; for (let b = 0; b < m; b++) tips.push(w(b, .97));
  if (s === 4) tips.forEach((p, i) => { for (const o of i ? [-55, 55] : [0]) k.flower(p[0] + pol(i * 60 + o, 3)[0], p[1] + 3, p[2] + pol(i * 60 + o, 3)[2], 3.5, 5, '#fbfbf2', '#9fb050', {yaw: i * 60 - 60 + o, tilt: 35, cup: 8, w: .7}); });
  if (s === 5) tips.forEach((p, i) => k.ring(5, (j, a) => { const o = [0, .13, .03, .18, .08][j], q0 = i ? w(i - 1, .98 - o) : [0, p[1] - o * 34, 0]; k.at({x: q0[0], y: q0[1], z: q0[2], yaw: a, tilt: j % 2 ? k.r(38, 50) : k.r(8, 22)}, () => {
    const green = i === 3 && j < 2, c = green ? '#8fb83a' : k.j('#e0201a', .06), q = k.r(10, 13.5); k.lathe([[.35, 0], [1.1, 3.2], [1.4, 4.4], [1.15, q * .75], [0, q + 2.5]], ['#7fae48', '#6f9a3a', c, k.mix(c, '#ff7a4a', .35), c], {seg: 5});
  }); }, i * 40, 10));
}};

// ---- ジャガイモ: from a seed potato to yellowing tops with the crop at the soil line
const soil = (k, r, h, seg = 9) => k.lathe([[r, -.3], [r * .72, h * .7], [r * .35, h], [0, h * 1.05]], ['#6b4a30', '#77543a', '#83603f', '#86623f'], {seg});
const spud = (k, x, y, z, r, yaw, o = {}) => k.at({x, y, z, yaw, tilt: k.r(-12, 12)}, () => { k.at({sx: 1.32, sy: .86}, () => k.lathe([[0, -r], [r * .74, -r * .7], [r, 0], [r * .84, r * .6], [r * .4, r * .95], [0, r]], ['#a87c42', '#bb8d4e', '#d6ab66', '#e4c07e', '#ebcb8c', '#ebcb8c'], {seg: o.seg || 8, ribs: 3, rib: .05})); for (const [a, h] of [[40, .55], [160, .5], [265, .6]]) k.at({yaw: a}, () => k.blob(0, r * h, r * (a === 160 ? .8 : .74), r * .13, r * .08, r * .07, '#8a6232', '#8a6232', {seg: 4, rings: 2})); });
PLANTS['ジャガイモ'] = {names: ['植えつけ', '芽が出る', '生長1', '生長2', '花が咲く', '収穫期'], make(k, s) {
  if (s === 0) { soil(k, 9, 1.6); spud(k, 0, 2.4, 0, 3.6, 25); for (const [x, z, h, t] of [[-1.6, .8, 1.9, -15], [.8, -.6, 2.6, 8], [2.2, 1, 1.7, 22]]) k.at({x, y: 5, z, tilt: t}, () => k.lathe([[.6, -.6], [.62, h * .5], [0, h]], ['#d8c0a8', '#b07aa8', '#7fb858'], {seg: 5})); return; }
  if (s === 1) { soil(k, 7, 1.3, 8); for (let i = 0; i < 3; i++) k.at({yaw: i * 120, z: 1.7, y: 1, tilt: 14}, () => { k.tube([[0, 0, 0], [0, 2.6, 0]], .55, .45, '#8a5f86', '#5d9a4a', 4); for (let j = 0; j < 3; j++) k.leaf({y: 2.3, yaw: j * 120, len: 2.9, w: 1.9, pitch: 52, bend: 45, c: k.j('#3f8046', .06), seg: 2, shape: 'round'}); }); return; }
  const n = [0, 0, 3, 5, 5, 5][s], H = [0, 0, 11, 34, 46, 34][s], L = [0, 0, 13, 22, 24, 21][s], per = [0, 0, 2, 3, 3, 2][s], old = s === 5, col = () => old ? k.j(k.mix('#8fa03e', '#dcc052', k.r()), .05) : k.j(s === 2 ? '#3d7f44' : '#44874a', .06);
  soil(k, [0, 0, 11, 17, 19, 27][s], [0, 0, 1.6, 3, 3.5, 3][s], 10);
  k.ring(n, (i, a) => {
    const R = H * (old ? .5 : .42), h = H * k.r(.88, 1.05), P = u => pol(a, 1.5 + R * u, 1.5 + h * (old ? Math.sin(u * 2.3) : Math.sin(u * 1.45)));
    k.tube([0, .5, 1].map(P), .3 + H * .018, .5, old ? '#a8a252' : '#6f9a58', old ? '#c2b45a' : '#7fae5c', 4);
    for (let j = 0; j < per; j++) { const p = P(per === 2 ? .6 + j * .4 : .4 + j * .3), g = 1 - j * .12; k.pinnate({x: p[0], y: p[1], z: p[2], yaw: a + [-48, 52, 0][per === 2 ? j * 2 : j], len: L * g, pitch: old ? 12 : 30 + j * 8, bend: old ? 85 : 55, n: 2, start: .32, lw: L * .33, ll: L * .4, taper: .2, c: col(), shape: 'round', seg: 2, rib: .35}); }
  });
  if (!old) k.pinnate({y: H * .95, yaw: 40, len: L * .8, pitch: 60, bend: 50, n: 2, lw: L * .3, ll: L * .36, c: col(), shape: 'round', seg: 2, rib: .3});
  if (s === 4) for (let i = 0; i < 4; i++) { const p = i ? pol(i * 120, 15, 45) : [0, 47, 0]; k.tube([[p[0] * .7, 36, p[2] * .7], [p[0], p[1] + 9, p[2]]], .5, .4, '#8fb868', '#8fb868', 3); k.ring(i ? 2 : 3, (j, a) => { const q = pol(a, 4); k.flower(p[0] + q[0], p[1] + 10 + j, p[2] + q[2], 5.2, 5, i % 2 ? '#d9b8ee' : '#fdfaff', '#f6b81f', {yaw: a, tilt: 38, cup: 2, w: .95}); }); }
  if (old) k.ring(7, (i, a) => { const q = pol(a, i % 2 ? 23 : 18.5); spud(k, q[0], 3.4, q[2], [5.6, 4.6, 6, 4.2, 5.4, 4.8, 4.4][i], a + 70, {seg: 7}); }, 20, 6);
}};

// ---- オクラ: one straight stem, big hand leaves, pale flowers with a dark eye, pods standing up
PLANTS['オクラ'] = {names: SIX, make(k, s) {
  if (s === 0) return k.sown({c: '#6f8f7c', n: 3, size: .75});
  if (s === 1) return k.sprout({h: 4.5, len: 3.2, w: 3.4, c: '#7fc05a', stem: '#c98a8a', shape: 'round'});
  const H = [0, 0, 18, 66, 112, 135][s], n = [0, 0, 5, 8, 10, 9][s], t0 = s === 5 ? .3 : .22;
  k.tube([[0, 0, 0], [.8, H * .35, .3], [-.5, H * .7, 0], [0, H, 0]], .5 + H * .013, .5 + H * .003, '#8a9a58', '#94c062', 6);
  for (let i = 0; i < n; i++) { const t = s === 5 && i > 4 ? .82 + (i - 5) * .06 : t0 + (1 - t0) * i / (s === 5 ? 9 : n - 1), g = Math.min(1, 1.4 - t), q = [0, 0, 9.5, 23, 29, 28][s] * g; palm(k, {y: H * t, yaw: i * 137.5, pitch: 22 + t * 45, stalk: q * (s === 2 ? .8 : .9), sr: .35 + H * .003, r: q, n: s === 2 ? 3 : 5, spread: s === 2 ? 60 : 50, deep: s === 2 ? .62 : .4, tilt: 26 - t * 22, c: k.j(k.mix('#3f8a3c', '#66ad4c', t), .05), sc: '#a88a5a'}); }
  const big = (y, yaw, r) => k.at({y, yaw}, () => { k.tube([[0, 0, 0], [0, 3, 8]], .7, .6, '#8fb85c', '#8fb85c', 4); k.at({y: 3, z: 8, tilt: 48}, () => { k.ring(5, (i, a) => k.leaf({len: r, w: r * 1.15, yaw: a, pitch: 34, bend: 34, fold: 4, c: '#f3e27a', c2: '#fdf6bc', vein: '#f0d860', shape: 'round', seg: 3}), 0, 0); k.blob(0, 1.2, 0, r * .34, r * .2, r * .34, '#6e1430', '#7a1838', {seg: 6, rings: 3}); k.blob(0, r * .36, 0, r * .09, r * .3, r * .09, '#f7d23c', '#fbe98a', {seg: 5, rings: 3}); }); });
  const pod = (y, yaw, g) => k.at({y, yaw}, () => { k.tube([[0, 0, 0], [0, 1.5, 4.5], [0, 4, 6]], .8, .8, '#8fb85c', '#8fb85c', 4); k.at({y: 4, z: 6, tilt: 13, s: g}, () => { k.lathe([[1.8, 0], [2, 2.4], [1.7, 9], [.95, 15], [0, 20]], ['#5d9634', '#a3dc5a', '#b8e870', '#c9f08c', '#e6f8b8'], {seg: 10, ribs: 5, rib: .17}); k.lathe([[0, -.8], [2.4, .3], [2, 1.2]], '#6da33c', {seg: 6}); }); });
  if (s === 4) { big(H * .62, 45, 8.5); big(H * .76, 165, 9); big(H * .9, 285, 8.5); big(H * .97, 30, 7); }
  if (s === 5) { for (let i = 0; i < 8; i++) pod(H * (.46 + i * .065), 20 + i * 137.5 + 68, 1.6 - i * .07); big(H * .99, 100, 7.5); }
}};

// ---- トウモロコシ: cane with arching strap leaves in two ranks, tassel, then ears with silk
PLANTS['トウモロコシ'] = {names: ['種まき', '発芽', '生長1', '生長2', '穂が出る', '実がなる'], make(k, s) {
  if (s === 0) return k.sown({c: '#f2b632', n: 3, size: .95});
  if (s === 1) { k.tube([[0, 0, 0], [0, 3, 0], [.2, 5, 0]], .5, .35, '#b9d08a', '#86c25a', 5); k.leaf({y: 3.6, yaw: 90, len: 6, w: 1.5, pitch: 70, bend: 75, fold: 28, c: '#79bd50', shape: 'strap', seg: 4}); k.leaf({y: 4, yaw: 265, len: 4.5, w: 1.3, pitch: 82, bend: 45, fold: 30, c: '#8fce60', shape: 'strap', seg: 4}); return; }
  const H = [0, 0, 16, 78, 158, 160][s], n = [0, 0, 5, 8, 11, 10][s], L = [0, 0, 24, 66, 82, 80][s], W = [0, 0, 3.4, 9, 11, 11][s];
  k.tube([[0, 0, 0], [0, H * .3, 0], [0, H * .65, 0], [0, H, 0]], .8 + H * .012, .5 + H * .004, '#8fae58', '#8cbf58', 6);
  if (s > 3) k.ring(5, (i, a) => k.tube([[0, 6, 0], pol(a, 6)], .6, .4, '#a8a060', '#8a6a44', 3));
  for (let i = 0; i < n; i++) { const t = (s > 3 ? .1 : .14) + (s > 3 ? .87 : .82) * i / (n - 1), g = 1 - Math.abs(t - .5) * .75; k.leaf({y: H * t, yaw: i * 180 + 135 + (i % 4 > 1 ? 1 : -1) * 28 + k.r(-10, 10), len: L * g, w: W * (1.15 - t * .35), pitch: 62 + t * 14, bend: 118 - t * 40, fold: 22, wave: W * .05, shape: 'strap', seg: 6, c: k.j(s === 5 && i < 2 ? '#b5b257' : k.mix('#3f8a3a', '#69b04a', t), .05), vein: '#b8dc8c'}); }
  if (s < 4) return void k.leaf({y: H * .92, yaw: 100, len: L * .5, w: W * .6, pitch: 86, bend: 25, fold: 40, c: '#86c65a', shape: 'strap', seg: 4});
  const tc = s === 4 ? '#ead27a' : '#cfa75a', T = H + 26; k.tube([[0, H, 0], [0, H + 12, 0], [0, T + 6, 0]], 1, .8, '#a8c060', tc, 4);
  k.ring(8, (i, a) => { const q = pol(a, 1), y = H + 8 + i * 1.3, R = 18 - i * .7; k.tube([[0, y, 0], [q[0] * R * .5, y + 13, q[2] * R * .5], [q[0] * R, y + 13, q[2] * R]], 1.5, .9, tc, k.mix(tc, '#fff2b8', .35), 3); }, 0, 12);
  const ear = (y, yaw, g, open) => k.at({y, yaw, z: 0}, () => k.at({z: 3, tilt: 24, s: g}, () => {
    k.tube([[0, -3, -1.5], [0, 2, 0]], 1.6, 2.4, '#8cbf58', '#8cbf58', 5);
    if (open) { const pf = [[3.4, 6], [4.5, 10], [4.4, 15], [4, 20], [2.8, 24.5], [0, 26.5]], v = [], C = [], f = [], g8 = 8; pf.forEach(([r, h], i) => { for (let a = 0; a < g8; a++) { const t = (a + (i % 2) * .5) / g8 * Math.PI * 2; v.push([Math.cos(t) * r, h, Math.sin(t) * r]); C.push((a + i) % 2 ? '#fff38a' : '#ffdf48'); } }); for (let i = 0; i < 5; i++) for (let a = 0; a < g8; a++) { const b = (a + 1) % g8, p = i * g8; f.push([p + a, p + g8 + a, p + b], [p + b, p + g8 + a, p + g8 + b]); } k.mesh(v, f, C); }
    k.lathe(open ? [[2, 0], [4.6, 4], [5.3, 9], [4.9, 13]] : [[1.5, 0], [3, 4], [3.2, 10], [2, 16], [.8, 19]], open ? ['#7fb04a', '#95c860', '#a5d470', '#c6e69a'] : ['#7fb04a', '#95c860', '#a5d470', '#b9dc88', '#cfe6a0'], {seg: 7});
    k.ring(open ? 4 : 2, (i, a) => k.leaf({y: open ? 9 : 8, yaw: a, z: 0, x: 0, len: open ? 17 : 11, w: open ? 7.5 : 3.4, pitch: open ? 66 : 80, bend: open ? 70 : 20, fold: -16, c: '#9ccf66', c2: '#c9e79c', shape: 'lance', seg: 3}), 45, 5);
    const yt = open ? 25.5 : 18, sc = open ? '#a8542c' : '#f0d490'; k.ring(6, (i, a) => { const q = pol(a, 1); k.tube([[0, yt, 0], [q[0] * 2.4, yt + 5, q[2] * 2.4], [q[0] * 5.5, yt + 3.5 - (i % 2) * 3, q[2] * 5.5]], .7, .45, sc, k.mix(sc, open ? '#5a2814' : '#f0a0a0', .4), 3); });
  }));
  if (s === 4) { ear(H * .42, 80, 1.2, false); ear(H * .52, 260, 1.05, false); } else { ear(H * .34, 75, 1.6, true); ear(H * .47, 250, 1.45, true); ear(H * .57, 5, 1.2, true); }
}};

// ---- モロヘイヤ: many upright reddish shoots of saw-edged lance leaves
PLANTS['モロヘイヤ'] = {names: ['種まき', '発芽', '生長1', '生長2', '葉が茂る', '収穫期'], make(k, s) {
  if (s === 0) return k.sown({c: '#3f6a66', n: 6, size: .32, r: 4.5});
  if (s === 1) return k.sprout({h: 3, len: 2, w: 1.7, c: '#8ccc5c', stem: '#d0a088', shape: 'round'});
  const TW = [.12, .72, .6, 1, .74, .8, .5, .5, 0], TS = [.15, .9, .75, .75, .4, 0];
  const lf = (p, yaw, L, pitch, c, bend = 48) => blade(k, {x: p[0], y: p[1], z: p[2], yaw, len: L, w: L * .46, pitch, bend, fold: 16, ws: s < 4 ? TW : TS.length && L > 12.5 ? [.12, .85, .68, .95, .62, .62, 0] : TS, c, c2: k.mix(c, '#d8f08a', .25), vein: k.mix(c, '#ffffff', .3)});
  if (s === 2) { k.tube([[0, 0, 0], [.4, 9, 0], [0, 19, 0]], .6, .35, '#b5735a', '#8fbf5a', 5); for (let i = 0; i < 8; i++) lf([0, 6 + i * 1.8, 0], i * 137.5, 12.5 - Math.abs(i - 3), 25 + i * 7, k.j('#58a83e', .05)); return; }
  const H = [0, 0, 0, 44, 74, 78][s], m = [0, 0, 0, 3, 5, 7][s], per = [0, 0, 0, 5, 8, 7][s], L = [0, 0, 0, 17, 22, 23][s];
  k.tube([[0, 0, 0], [.4, H * .5, 0], [0, H * .96, 0]], .8 + H * .012, .6, '#a8604a', '#a5b058', 5);
  for (let i = 0; i < (s === 3 ? 6 : 7); i++) lf([0, H * (.45 + .08 * i), 0], i * 137.5, L * (1 - i * .05), 28 + i * 7, k.j('#4f9f3a', .05));
  k.ring(m, (b, a) => {
    const R = H * (s === 5 ? .44 : .3), top = H * (b % 2 ? .82 : .97), y0 = H * (.14 + .05 * (b % 4)), P = u => pol(a, R * u ** .7, y0 + (top - y0) * u);
    k.tube([0, .35, .7, 1].map(P), .9, .45, '#b0664e', '#a5b85c', 4);
    for (let i = 0; i < per; i++) { const u = .14 + .86 * i / (per - 1); lf(P(u), a + (i % 2 ? 68 : -68) + k.r(-15, 15), L * (1.08 - u * .3), 22 + u * 28, k.j(k.mix('#438f36', '#6cb948', u), .05)); }
    if (s === 5) for (let j = 0; j < 3; j++) lf(P(1), a + j * 120, L * .6, 58, k.j('#b9ea58', .04), 25);
  }, 25);
  if (s === 5) for (let j = 0; j < 4; j++) lf([0, H * .97, 0], j * 90, L * .65, 62, k.j('#b4e35c', .04), 25);
}};

// ---- イチゴ: low rosette of three-part leaves; flowers, then berries tumbling outward
PLANTS['イチゴ'] = {names: ['苗を植える', '根づく', '生長1', '生長2', '花が咲く', '実がなる'], make(k, s) {
  const T = [.35, .95, 1.02, .4];
  const tri = (yaw, st, q, pitch, c, ws = T) => k.at({yaw}, () => { const e = [0, Math.sin(pitch * D) * st, Math.cos(pitch * D) * st + .8]; k.tube([[0, .4, .6], [0, e[1] * .6, e[2] * .45], e], .16 + q * .025, .14 + q * .02, '#b98a6a', '#a5cf78', 3); for (const a of [-82, 0, 82]) blade(k, {y: e[1], z: e[2], yaw: a, len: q, w: q * .92, pitch: a ? 12 : 16, bend: 38, fold: 15, ws, c: k.j(c, .04), c2: k.mix(c, '#a8d870', .3), vein: k.mix(c, '#d8f0a8', .45)}); });
  const S = [.35, 1, .95, .3];
  if (s === 0) { k.lathe([[5.5, 0], [4, .8], [0, 1.2]], ['#6b4a30', '#7d5a3c', '#86623f'], {seg: 8}); k.lathe([[.9, .6], [.8, 1.6], [0, 2.4]], '#a8745a', {seg: 5}); k.tube([[0, 1.4, 0], [-3, 2, 1], [-6.5, .4, 1.6]], .22, .2, '#c98474', '#d8a08a', 3); k.at({y: 1}, () => { tri(60, 3.4, 2.7, 55, '#66ab48', S); tri(190, 2.8, 2.3, 40, '#74b850', S); }); return; }
  if (s === 1) { k.at({}, () => { k.lathe([[.9, 0], [.8, 1.2], [0, 1.8]], '#a8745a', {seg: 5}); tri(30, 5.5, 3.6, 55, '#4f9c40', S); tri(150, 5, 3.4, 48, '#4f9c40', S); tri(270, 6, 3.2, 72, '#7cc052', S); }); return; }
  const n = [0, 0, 5, 9, 9, 8][s], q = [0, 0, 5.4, 8.4, 8.4, 8.4][s];
  k.lathe([[2, 0], [1.7, 1.6], [0, 2.6]], '#9a6a50', {seg: 6});
  for (let i = 0; i < n; i++) { const t = i / (n - 1); tri(i * 137.5, q * (s === 2 ? 1.2 : 1.35 + t * .3), q * (1 - t * .15), 34 + t * 44, k.mix('#22692f', '#6fbe4c', t)); }
  if (s === 4) k.ring(5, (i, a) => { const R = i % 2 ? 11 : 15, p = pol(a, R, i % 2 ? 20 : 16); k.tube([[0, 2, 0], [p[0] * .5, p[1] * .75, p[2] * .5], p], .35, .3, '#9ac46a', '#9ac46a', 3); k.flower(p[0], p[1], p[2], 4, 5, '#ffffff', '#f5c21c', {yaw: a, tilt: 30, cup: 8, w: 1}); }, 30);
  if (s === 5) k.ring(6, (i, a) => { const R = [18, 15, 19][i % 3], g = [1.35, 1.1, 1.25][i % 3], p = pol(a, R, 8.6); k.tube([[0, 2, 0], pol(a, R * .6, 11), p], .35, .3, '#9ac46a', '#b5cf7a', 3);
    k.at({x: p[0], y: p[1], z: p[2], yaw: a, tilt: 142, s: g}, () => { const c = i === 5 ? '#f5a08a' : '#e3202a'; k.lathe([[0, -.2], [2.6, .3], [3.3, 2], [2.5, 4.6], [0, 7.2]], [c, k.mix(c, '#ff9a80', .3), c, c, k.mix(c, '#8a0c18', .15)], {seg: 7}); { const v = [[0, -.5, 0]], f = []; for (let j = 0; j < 10; j++) { const g = pol(j * 36, j % 2 ? 1.5 : 4.3, j % 2 ? -.1 : .5); v.push(g); f.push([0, 1 + (j + 1) % 10, 1 + j]); } k.mesh(v, f, '#6abf40'); }
      for (let j = 0; j < 9; j++) { const y = 1.9 + (j % 3) * 1.5, r = [3.36, 2.95, 2.3][j % 3], b = j * 40 * D, u = (b + .11), d = b - .11; k.mesh([[Math.cos(d) * r, y, Math.sin(d) * r], [Math.cos(u) * r, y, Math.sin(u) * r], [Math.cos(b) * (r - .1), y + .75, Math.sin(b) * (r - .1)]], [[0, 2, 1]], '#ffe07a'); } }); }, 15);
}};
}

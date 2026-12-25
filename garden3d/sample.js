// Reference models. Shape language: rounded, slightly chunky, warm greens; real proportions, simplified detail.
PLANTS['トマト'] = {names: ['種まき', '発芽', '生長1', '生長2', '花が咲く', '実がなる'], make(k, s) {
  if (s === 0) return k.sown({c: '#e0cf9a'});
  if (s === 1) return k.sprout({h: 4, len: 3, w: 1.2, shape: 'lance'});
  const H = [0, 0, 28, 85, 130, 155][s], n = [0, 0, 5, 8, 10, 10][s], L = [0, 0, 15, 30, 36, 36][s], pt = t => [Math.sin(t * 7) * 2.2 * t, H * t, Math.cos(t * 5) * 2 * t];
  k.tube([0, .2, .4, .6, .8, 1].map(pt), H * .008 + .6, .5, '#6f9a48', '#86b85a');
  for (let i = 0; i < n; i++) { const t = .14 + .84 * i / (n - 1), p = pt(t), g = 1 - Math.abs(t - .45) * .75; k.pinnate({x: p[0], y: p[1], z: p[2], yaw: i * 137.5, len: L * g, pitch: 38 + t * 22, bend: 75, n: 2, start: .4, ll: L * .5 * g, lw: L * .38 * g, c: k.j(k.mix('#3c7f3a', '#5fa84a', t)), shape: 'lobed', seg: 4, rib: .45}); }
  const tr = s === 4 ? 4 : s === 5 ? 5 : 0;
  for (let i = 0; i < tr; i++) { const t = .2 + i * (s === 4 ? .2 : .155), p = pt(t), a = i * 137.5 + 68; k.at({x: p[0], y: p[1], z: p[2], yaw: a}, () => {
    k.tube([[0, 0, 0], [0, 1.5, 7], [0, -2, 12]], .5, .4, '#7ba650', '#7ba650', 4);
    if (s === 4) for (const [x, y, z] of [[-3, 0, 10], [2.5, -2, 13]]) k.flower(x, y, z, 4.2, 5, '#f7d532', '#e8a81c', {tilt: 70, cup: 5, w: .6});
    else { const ripe = 1 - i / 4.2, c = ripe > .5 ? k.mix('#e8742c', '#d8321f', ripe * 1.6 - .6) : k.mix('#8fbf55', '#e8a03c', ripe * 1.6); for (const [x, y, z] of [[-5, -4, 10], [5, -5, 12], [0, -13, 13]]) { k.blob(x, y, z, 5.4, 4.7, 5.4, k.mix(c, '#7a1408', .12), c, {seg: 8, rings: 5}); k.ring(3, (j, b) => k.leaf({x, y: y + 4.4, z, len: 4, w: 1.8, yaw: b, pitch: 15, bend: 40, c: '#4f8a3a', seg: 2, shape: 'lance'})); } }
  }); }
}};
PLANTS['キャベツ'] = {names: ['種まき', '発芽', '生長1', '生長2', '結球はじめ', '収穫期'], make(k, s) {
  if (s === 0) return k.sown({c: '#5a3a26', size: .35});
  if (s === 1) return k.sprout({h: 2.5, len: 2.4, w: 2.4, c: '#7dbb6a', shape: 'heart'});
  const n = [0, 0, 6, 11, 13, 13][s], L = [0, 0, 11, 20, 24, 27][s];
  k.tube([[0, 0, 0], [0, L * .15, 0]], L * .06, L * .06, '#b9d49a');
  for (let i = 0; i < n; i++) { const t = i / (n - 1), g = 1 - t * .35; k.leaf({y: L * .06 + t * L * .14, yaw: i * 137.5, len: L * g, w: L * .85 * g, pitch: 14 + t * 48, bend: s > 3 ? 20 - t * 45 : 38, fold: 16, wave: L * .025, c: k.j(k.mix('#4f8f6a', '#8cc070', t * (s > 3 ? 1 : .6)), .05), vein: '#d3e6c2', shape: 'round', seg: 5}); }
  if (s >= 4) { const r = s === 4 ? 6.5 : 12.5, y = r * .85 + 2; k.blob(0, y, 0, r, r * .88, r, '#8fc27a', '#c6e2a2', {seg: 10, rings: 6}); k.ring(4, (i, a) => k.leaf({y: y - r * .75, yaw: a, len: r * 1.9, w: r * 1.55, pitch: 78, bend: -62 + 130, fold: 22, c: k.j('#9ccb80', .04), c2: '#c3e0a0', vein: '#e2f0cf', shape: 'round', seg: 5, z: 0}), 20); }
}};
PLANTS['タマネギ'] = {names: ['種まき', '発芽', '生長1', '生長2', '玉がふくらむ', '収穫期'], make(k, s) {
  if (s === 0) return k.sown({c: '#2a2422', r: 3.5, size: .3});
  if (s === 1) return k.tube([[0, 0, 0], [0, 5, 0], [1.2, 6.5, 0], [2.2, 5, 0]], .16, .1, '#8cc46a', '#6aae5a', 4);
  const n = [0, 0, 3, 6, 7, 6][s], H = [0, 0, 15, 38, 50, 46][s], r = [0, 0, .5, 1.1, 3, 4.4][s], down = s === 5;
  if (r > 1) k.lathe([[r * .5, -r * .3], [r, r * .35], [r * .8, r * 1.0], [r * .3, r * 1.5], [r * .2, r * 2.1]], ['#a8642c', '#c98a4a', '#d39a58', '#c9b070', '#9cbc70'], {seg: 8});
  k.ring(n, (i, a) => { const h = H * k.r(.75, 1), y0 = r * 1.6, q = (down ? 60 + i * 22 : a) * Math.PI / 180, X = Math.sin(q), Z = Math.cos(q), o = down ? h * .7 : h * .28, g = r > 1 ? .7 + r * .16 : .4; k.tube(down ? [[0, y0, 0], [X * o * .15, y0 + 7, Z * o * .15], [X * o * .5, y0 + 5, Z * o * .5], [X * o, 1, Z * o]] : [[0, y0, 0], [X * o * .3, y0 + h * .45, Z * o * .3], [X * o, y0 + h, Z * o]], g, .15, down ? '#9dba66' : '#4f8f55', down ? '#cdb56a' : '#6fae6a', 4); });
}};

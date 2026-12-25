// Leafy crops. Each one is drawn with the part that identifies it exaggerated (white ribs, fat stalks, frills, lobes…).
{
  const R = Math.PI / 180, GA = 137.5;
  // side view curve of a leaf: ang(t) = direction in degrees (0 flat, 90 up, >90 back over the heart). Returns t => [out, up, normalOut, normalUp]
  const curve = (ang, len, r = 0, y = 0) => {
    const N = 16, p = [[r, y]];
    for (let i = 0; i < N; i++) { const a = ang((i + .5) / N) * R; p.push([p[i][0] + Math.cos(a) * len / N, p[i][1] + Math.sin(a) * len / N]); }
    return t => { const u = t * N, i = Math.max(0, Math.min(N - 1, Math.floor(u))), f = u - i, a = ang(Math.max(0, Math.min(1, t))) * R; return [p[i][0] + (p[i + 1][0] - p[i][0]) * f, p[i][1] + (p[i + 1][1] - p[i][1]) * f, -Math.sin(a), Math.cos(a)]; };
  };
  // point on a leaf: t along, b sideways, n lifted off the surface
  const on = (C, t, b = 0, n = 0) => { const q = C(t); return [b, q[1] + q[3] * n, q[0] + q[2] * n]; };
  const line = (a, b, p = 1) => t => a + (b - a) * t ** p;
  // grid of points -> surface
  const sheet = (k, rows, cols, out) => { // out = the outer (under) side is the one people see: heads and fat stalks
    const w = rows[0].length, f = [];
    for (let i = 1; i < rows.length; i++) for (let j = 1; j < w; j++) { const a = (i - 1) * w + j - 1, b = i * w + j - 1; f.push(...(out ? [[a, b + 1, b], [a, a + 1, b + 1]] : [[a, b, b + 1], [a, b + 1, a + 1]])); }
    k.mesh(rows.flat(), f, cols.flat());
  };
  // flat many-cornered piece, fan from the first point
  const fan = (k, v, c0, c1) => k.mesh(v, v.slice(2).map((_, i) => [0, i + 1, i + 2]), v.map((_, i) => i ? c1 : c0));
  // leaf with a crisp, broad pale rib. st = [[t, half width, shift of the edge along the leaf]…], rib = [half width at base, at tip]
  const ribLeaf = (k, {yaw = 0, C, st, fold = 20, wave = 0, cb, ct, rib, cr, cr2 = cr, out, outRib = out}) => k.at({yaw}, () => {
    const s = Math.sin(fold * R), co = Math.cos(fold * R), L = [[], []], M = [], cL = [], cM = [];
    st.forEach(([t, h, d = 0], i) => {
      const q = Math.min(h, rib[0] + (rib[1] - rib[0]) * t), wv = i ? wave * (i % 2 ? 1 : -1) * Math.min(1, t * 2) : 0, c = k.mix(cb, ct, t), e = [-1, 1].map(g => on(C, t + d, g * h * co, h * s + g * wv)), m = [-1, 1].map(g => on(C, t, g * q * co, q * s));
      L[0].push([e[0], m[0]]); L[1].push([m[1], e[1]]); M.push(m); const r = k.mix(cr, cr2, t); cM.push([r, r]); cL.push([c, k.mix(c, cr2, .12)]);
    });
    if (outRib === 'low') { sheet(k, M.slice(0, 4), cM.slice(0, 4), true); sheet(k, M.slice(3), cM.slice(3)); } else sheet(k, M, cM, outRib); const a = st.findIndex(q => q[1] > rib[0] + (rib[1] - rib[0]) * q[0] + .01), z = Math.max(0, a - 1);
    if (a >= 0) { sheet(k, L[0].slice(z), cL.slice(z), out); sheet(k, L[1].slice(z), cL.slice(z).map(q => [q[1], q[0]]), out); }
  });
  // simple V-shaped leaf: left edge, middle, right edge
  const vLeaf = (k, {yaw = 0, C, st, fold = 18, wave = 0, col, out}) => k.at({yaw}, () => {
    const s = Math.sin(fold * R), co = Math.cos(fold * R);
    sheet(k, st.map(([t, h, d = 0], i) => { const wv = wave * (i % 2 ? 1 : -1); return [on(C, t + d, -h * co, h * s + wv), on(C, t), on(C, t + d, h * co, h * s - wv)]; }), st.map(([t], i) => col(t, i)), out);
  });
  // cut leaf: thin rib with separate blunt lobes on both sides and a lobe at the end
  const cutLeaf = (k, {yaw = 0, C, t0 = .25, t1 = .8, n = 3, lobe, lw = .07, fwd = .08, grow = 1, tip, rw, c, c2, cr, lift = .2, notch = 0}) => k.at({yaw}, () => {
    sheet(k, [0, .4, .9].map(t => [on(C, t, -rw * (1 - t * .5)), on(C, t, rw * (1 - t * .5))]), [cr, k.mix(cr, c, .5), c].map(q => [q, q]));
    for (let i = 0; i < n; i++) { const t = n > 1 ? t0 + (t1 - t0) * i / (n - 1) : t0, b = lobe * (1 + (grow - 1) * i / Math.max(1, n - 1)); for (const g of [-1, 1]) {
      const v = [on(C, t - lw * .6, 0), on(C, t + fwd - lw, g * b * .85, b * lift), ...(notch ? [on(C, t + fwd * .8, g * b * .72, b * lift * .7)] : []), on(C, t + fwd + lw, g * b, b * lift), on(C, t + lw * 1.1, 0)]; fan(k, g < 0 ? v : [v[0], ...v.slice(1).reverse()], c, k.mix(c, c2, i / n)); } }
    const [tl, tw] = tip, z = 1 - tl; fan(k, [on(C, z - tl * .3, 0), on(C, z, -tw * .75, tw * lift), on(C, z + tl * .5, -tw, tw * lift), on(C, 1, -tw * .45, tw * .1), on(C, 1, tw * .45, tw * .1), on(C, z + tl * .5, tw, tw * lift), on(C, z, tw * .75, tw * lift)], c, c2);
  });
  // fan-shaped leaf with a ruffled rim (leaf lettuce)
  const frill = (k, {yaw = 0, C, w, amp, m = 12, c, c2, rim, cr}) => k.at({yaw}, () => {
    const rows = [[], [], []], cs = [[], [], []];
    for (let j = 0; j <= m; j++) { const u = j / m * 2 - 1, q = Math.cos(u * 1.35), z = Math.sin(j * Math.PI / 4), W = Math.sin(u * 1.35);
      rows[0].push(on(C, 0, u * w * .1, Math.abs(u) * w * .05)); rows[1].push(on(C, .2 + q * .58, W * w * .78, Math.abs(W) * w * .24 + z * amp * .4)); rows[2].push(on(C, .22 + q * .7 + Math.abs(z) * .12, W * w * (.93 + Math.abs(z) * .1), Math.abs(W) * w * .34 + z * amp));
      cs[0].push(cr); cs[1].push(k.mix(c, cr, .35 * (1 - Math.abs(u)))); cs[2].push(k.mix(rim, c2, j % 4 ? 0 : .3)); }
    sheet(k, rows, cs);
  });

  PLANTS['ハクサイ'] = {names: ['種まき', '発芽', '生長1', '生長2', '結球はじめ', '収穫期'], make(k, s) {
    if (s === 0) return k.sown({c: '#6b3f28', size: .38});
    if (s === 1) return k.sprout({h: 2.4, len: 2.6, w: 2.6, c: '#86c566', shape: 'heart'});
    const W = '#f6f7ea', ST = w => [[0, w * .24], [.22, w * .5], [.5, w * .95], [.75, w], [.93, w * .6], [1, w * .12]];
    const out = (n, len, w, a0, a1, r, o = {}) => { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0, L = len * (1 - t * .15) * k.r(.94, 1.06), p = a0 + (a1 - a0) * t; ribLeaf(k, {yaw: i * GA, C: curve(line(p + 12, p - 42), L, r * (1 - t * .5), .3 + t), st: ST(w * (1 - t * .15)), fold: 14, wave: w * .13, cb: k.j('#5f9c45', .05), ct: k.j('#86bb52', .05), rib: [w * .3, w * .05], cr: W, cr2: '#dcebc0', ...o}); } };
    if (s === 2) return out(6, 13, 4.6, 22, 58, 1);
    if (s === 3) return out(10, 27, 9, 24, 74, 2);
    const wrap = (n, len, w, r, y, st, flare, cb, ct) => k.ring(n, (i, a) => ribLeaf(k, {yaw: a, C: curve(t => t < .7 ? 42 + 68 * t ** .75 : 94 - flare * (t - .7) / .3, len * k.r(.96, 1.04), r, y), st: [[0, w * .4], [.2, w * .75], [.45, w], [.7, w * .98], [.9, w * .72], [1, w * .3]], fold: 27, wave: w * .06, cb, ct: k.j(ct, .04), rib: [w * .5, w * .07], cr: '#fdfdf5', cr2: '#e9f2cc', out: true}), st, 4);
    if (s === 4) { out(7, 29, 10, 20, 46, 4); k.lathe([[4, 0], [6.5, 6], [6.5, 14], [4, 19], [0, 21]], ['#f2f5df', '#e6efc4', '#d3e59a', '#dcea9c', '#e8f0ac'], {seg: 8}); wrap(5, 24, 8, 5, .5, 0, 45, '#93c65a', '#a8d064'); return wrap(4, 27, 6.8, 3, 1.5, 40, -20, '#b4d872', '#d4e88a'); }
    out(6, 27, 11, 24, 34, 7);
    k.lathe([[5, 0], [8.5, 5], [10.2, 14], [10, 25], [8.4, 32], [5, 36], [0, 37.5]], ['#f8f8ec', '#f6f7e6', '#e4efc0', '#d5e79a', '#dfec9e', '#ecf2ae', '#f0f4b8'], {seg: 9});
    wrap(5, 31, 10, 6.2, .5, 0, 22, '#a3d066', '#add46c'); wrap(5, 42, 9.5, 5.4, 1, 36, -75, '#bfe07e', '#eef4ac');
  }};

  PLANTS['レタス'] = {names: ['種まき', '発芽', '生長1', '生長2', '結球はじめ', '収穫期'], make(k, s) {
    if (s === 0) return k.sown({c: '#efe6cf', size: .4, n: 4});
    if (s === 1) return k.sprout({h: 1.6, len: 2, w: 1.7, c: '#a5d86a', shape: 'round'});
    const ST = w => [[0, w * .3], [.25, w * .72], [.52, w], [.78, w * .92], [.94, w * .55], [1, w * .2]], col = (a, b) => t => { const c = k.mix(a, b, t); return [c, k.mix(c, '#f5f8dc', .5 * (1 - t)), c]; };
    const rose = (n, len, w, p0, p1, bend, r = 1) => { for (let i = 0; i < n; i++) { const t = i / (n - 1), p = p0 + (p1 - p0) * t; vLeaf(k, {yaw: i * GA, C: curve(line(p + 18, p - bend), len * (1 - t * .3), r * (1 - t * .6), .3), st: ST(w * (1 - t * .25)), fold: 16, wave: w * .12, col: col(k.j('#8fce52', .04), k.j('#a6da60', .05))}); } };
    if (s === 2) return rose(6, 9, 3.8, 20, 60, 10);
    if (s === 3) return rose(12, 16, 7, 16, 76, 0);
    const cup = (n, r, y0, len, w, st, a, b, over, wv = .13) => k.ring(n, (i, q) => vLeaf(k, {yaw: q, C: curve(line(10, over), len * k.r(.95, 1.05), r, y0), st: ST(w), fold: 26, wave: w * wv, out: true, col: col(a, k.j(b, .05))}), st, 6);
    if (s === 4) { rose(8, 17, 8, 8, 32, 0, 3); k.blob(0, 6.5, 0, 6.5, 6, 6.5, '#b9e07a', '#d6ee98', {seg: 8}); cup(5, 2.5, .8, 18, 7.5, 0, '#a2d85f', '#b8e272', 125); return cup(4, 2, 1.5, 15, 6, 40, '#b4e070', '#cdeb8a', 120); }
    rose(10, 21, 10, 6, 34, 8, 5);
    k.blob(0, 10, 0, 11, 10, 11, '#b4de74', '#d9f0a0', {seg: 10, rings: 6});
    cup(5, 4, .4, 26, 11.5, 0, '#a2da5c', '#bbe874', 128, .17); cup(4, 3.5, .8, 33, 10, 30, '#b4e270', '#d8f29a', 160);
  }};

  PLANTS['リーフレタス'] = {names: ['種まき', '発芽', '生長1', '生長2', '葉がふえる', '収穫期'], make(k, s) {
    if (s === 0) return k.sown({c: '#4a4038', size: .4, n: 4});
    if (s === 1) return k.sprout({h: 1.6, len: 2, w: 1.7, c: '#9bcf62', shape: 'round'});
    const [n, L, w, amp, red] = [0, 0, [4, 8, 3.6, .5, .15], [6, 14, 8, 1.6, .35], [8, 19, 11, 2.3, .7], [10, 23, 13.5, 3, 1]][s];
    for (let i = 0; i < n; i++) { const t = i / (n - 1), p = 14 + 62 * t, g = 1 - t * .32; frill(k, {yaw: i * GA, C: curve(line(p + 30, p - 46), L * g, (1 - t) * L * .06, .3), w: w * g, amp: amp * (1 - t * .15), m: s === 2 ? 8 : 16, c: k.j('#7fc04a', .05), c2: '#98cf58', rim: k.mix('#98cf58', k.j('#a8323c', .1), red * (1 - t * .3)), cr: '#e4f0c0'}); }
  }};

  PLANTS['ホウレンソウ'] = {names: ['種まき', '発芽', '生長1', '生長2', '葉が立つ', '収穫期'], make(k, s) {
    if (s === 0) return k.sown({c: '#c9a27a', r: 4, size: .5});
    if (s === 1) { k.tube([[0, 0, 0], [0, 1.6, 0]], .2, .18, '#e08a9a', '#a8cf80', 4); for (const a of [20, 200]) k.leaf({y: 1.6, len: 5, w: .9, yaw: a, pitch: 48, bend: 40, c: '#5fa84c', shape: 'strap', seg: 3}); return; }
    const [n, L, w, p0, p1] = [0, 0, [4, 10, 2.8, 28, 50], [6, 17, 4.6, 8, 40], [8, 24, 5.4, 24, 66], [11, 30, 7, 44, 87]][s];
    k.lathe([[L * .045, 0], [L * .05, L * .05], [L * .025, L * .13]], ['#d8456f', '#e2688a', '#c8b48a'], {seg: 5});
    for (let i = 0; i < n; i++) { const t = i / (n - 1), p = p0 + (p1 - p0) * t, g = 1 - t * .12, h = w * g, c = k.j('#2c6b33', .06), c2 = k.mix(c, '#6aa84a', .28), st = '#9cc46c';
      vLeaf(k, {yaw: i * GA, C: curve(line(p + 12, p - 42, 1.6), L * g * k.r(.92, 1.05), L * .03 * (1 - t), .3), st: [[0, L * .022], [.48, L * .016], [.52, h, -.12], [.6, h * .62], [.8, h * .55], [1, .05]], fold: 16, col: (q, j) => j === 0 ? ['#dc6c86', '#e58a9c', '#dc6c86'] : j === 1 ? [st, st, st] : [c, k.mix('#8fc06a', c2, q - .3), c2]}); }
  }};

  PLANTS['シュンギク'] = {names: ['種まき', '発芽', '生長1', '生長2', '枝がふえる', '収穫期'], make(k, s) {
    if (s === 0) return k.sown({c: '#8a6a44', r: 4, size: .4, n: 4});
    if (s === 1) return k.sprout({h: 2, len: 2, w: 1.3, c: '#7fbf5e'});
    const [n, L, H] = [0, 0, [4, 8, 2], [7, 12, 5], [10, 14, 9], [12, 16, 14]][s], tops = s < 4 ? [[0, 0]] : s === 4 ? [[-3, -1], [3, 1]] : [[-4, -2], [4, -1.5], [0, 4]];
    tops.forEach(([x, z]) => k.tube([[x * .15, 0, z * .15], [x, H, z]], .6, .4, '#a5c97a', '#7fb060', 3));
    for (let i = 0; i < n; i++) { const t = i / (n - 1), [x, z] = tops[i % tops.length], p = 22 + 52 * t, g = 1 - t * .22, c = k.j(k.mix('#4a8a48', '#79b85a', t), .05), f = .1 + .85 * t; k.at({x: x * f, y: H * f, z: z * f, yaw: i * GA}, () => cutLeaf(k, {C: curve(line(p + 15, p - 35), L * g), t0: .3, t1: .7, n: s === 2 ? 2 : 3, lobe: L * .3 * g, lw: .085, fwd: .12, grow: 1.05, tip: [.24, L * .17 * g], rw: L * .03, c, c2: k.mix(c, '#b5dc80', .3), cr: '#a9cf80', lift: .15})); }
  }};

  PLANTS['コマツナ'] = {names: ['種まき', '発芽', '生長1', '生長2', '葉が立つ', '収穫期'], make(k, s) {
    if (s === 0) return k.sown({c: '#7a3f2a', r: 4, size: .4});
    if (s === 1) return k.sprout({h: 2.4, len: 2.2, w: 2.2, c: '#72bb58', shape: 'heart'});
    const [n, L, w, p0, p1] = [0, 0, [3, 9, 2.2, 38, 60], [6, 16, 3.6, 42, 72], [8, 23, 4.8, 48, 78], [13, 31, 6, 52, 89]][s];
    for (let i = 0; i < n; i++) { const t = i / (n - 1), p = p0 + (p1 - p0) * t, h = w * (1 - t * .15), c = k.j('#4a9a3e', .06), c2 = k.mix(c, '#a5d466', .3), q = '#c3e09a';
      vLeaf(k, {yaw: i * GA, C: curve(line(p + 4, p - 34, 2.4), L * k.r(.9, 1.04), L * .035 * (1 - t * .6), .1), st: [[0, L * .036], [.44, L * .02], [.56, h * .8], [.74, h], [.91, h * .72], [1, h * .16]], fold: 20, col: (u, j) => j < 2 ? [q, '#d7ebb6', q] : [c, k.mix('#c3e09a', c2, u - .35), c2]}); }
  }};

  PLANTS['ミズナ'] = {names: ['種まき', '発芽', '生長1', '生長2', '株がふえる', '収穫期'], make(k, s) {
    if (s === 0) return k.sown({c: '#5e3524', r: 4, size: .36, n: 4});
    if (s === 1) return k.sprout({h: 2.2, len: 1.9, w: 1.9, c: '#86c860', shape: 'heart'});
    const [n, L, w, p0, p1] = [0, 0, [5, 9, 1.3, 38, 62], [8, 18, 2.6, 38, 74], [13, 25, 3.3, 46, 82], [18, 33, 4.6, 40, 90]][s];
    for (let i = 0; i < n; i++) { const t = i / (n - 1), p = p0 + (p1 - p0) * t, h = w * k.r(.85, 1.1), c = k.j('#6fb545', .07), c2 = k.mix(c, '#c6e67c', .4), W = '#fafaf0', r = L * .02;
      const C = curve(line(p + 14, p - 78, 1.7), L * k.r(.86, 1.05), L * .035 * (1 - t), 0);
      k.at({yaw: i * GA}, () => {
        sheet(k, [[0, r], [.32, r]].map(([u, a]) => [on(C, u, -a), on(C, u, a)]), [[W, W], [W, W]], true);
        sheet(k, [[.32, r], [.56, r * 1.8], [.8, r * 1.6], [1, .1]].map(([u, a]) => [on(C, u, -a), on(C, u, a)]), [k.mix(W, c, .5), c, c, c2].map(q => [q, q]));
        for (const [u, g] of [[.33, .85], [.52, 1.05], [.72, .8]]) for (const z of [-1, 1]) { const v = [on(C, u, z * r * .8), on(C, u + .19, z * h * g, h * .15), on(C, u + .15, z * r)]; k.mesh(v, [z < 0 ? [0, 1, 2] : [0, 2, 1]], [c, c2, c]); }
      }); }
  }};

  PLANTS['チンゲンサイ'] = {names: ['種まき', '発芽', '生長1', '生長2', '株元がふくらむ', '収穫期'], make(k, s) {
    if (s === 0) return k.sown({c: '#6a3a2a', size: .38});
    if (s === 1) return k.sprout({h: 2.2, len: 2.3, w: 2.3, c: '#66b058', shape: 'heart'});
    const P = '#cfe8a8', G = '#3f8f45';
    const lf = (yaw, L, w, b, C) => { const c = k.j(G, .06); ribLeaf(k, {yaw, C, st: [[0, b * .75], [.2, b], [.4, b * .72], [.52, b * .5], [.6, w * .85], [.78, w], [.93, w * .68], [1, w * .2]], fold: 26, wave: w * .04, cb: c, ct: k.mix(c, '#8cc860', .35), outRib: s > 3 && 'low', rib: [b * 1.5, .1], cr: '#f0f8da', cr2: '#a8d68a'}); };
    if (s < 4) { const [n, L, w, b] = s === 2 ? [5, 10, 2.8, .9] : [8, 17, 4.8, 1.9]; for (let i = 0; i < n; i++) { const t = i / (n - 1), p = 24 + 44 * t; lf(i * GA, L * (1 - t * .15), w, b, curve(line(p + 14, p - 26), L * (1 - t * .15), L * .06, .2)); } return; }
    const [L, b, w, r] = s === 4 ? [21, 2.8, 5.2, 2] : [25, 5.4, 7.2, 4.6];
    k.lathe([[r * .9, 0], [r * 1.35, L * .1], [r * .8, L * .35], [0, L * .42]], ['#e6f2cc', P, '#b8da8a', '#8fc468'], {seg: 7});
    // each stalk swells outward at the base, narrows at the waist, then the blade opens
    const ring = (n, st, o, g) => k.ring(n, (i, a) => lf(a, L, w * g, b * g, curve(t => t < .5 ? (s === 4 ? 56 + 60 * t : 26 + 205 * t - 70 * t * t) : (s === 4 ? 86 : 111) - o * (t - .5) / .5, L * g * k.r(.95, 1.03), r * (g > .95 ? 1 : .6), 0)), st, 5);
    ring(5, 0, s === 4 ? 85 : 105, 1); ring(s === 4 ? 3 : 5, 36, 55, .97); if (s === 5) ring(3, 10, 25, .9);
  }};

  PLANTS['ルッコラ'] = {names: ['種まき', '発芽', '生長1', '生長2', '葉がふえる', '収穫期'], make(k, s) {
    if (s === 0) return k.sown({c: '#a8794a', r: 4, size: .36, n: 4});
    if (s === 1) return k.sprout({h: 1.8, len: 2, w: 2.2, c: '#79bd5a', shape: 'heart'});
    if (s === 2) return k.ring(4, (i, a) => k.leaf({yaw: a, len: 5, w: 2.8, stalk: 2.5, stalkR: .2, pitch: 34, bend: 35, c: '#4f9a44', shape: 'round', seg: 4}));
    const [n, L, m] = [0, 0, 0, [6, 12, 1], [9, 15, 2], [14, 18, 2]][s];
    for (let i = 0; i < n; i++) { const t = i / (n - 1), p = (s === 5 ? 22 : 8) + (s === 5 ? 56 : 40) * t, g = 1 - t * .2, c = k.j('#3f8a3c', .07); cutLeaf(k, {yaw: i * GA, C: curve(line(p + 22, p - 30), L * g, L * .03, .3), n: m, t0: .36, t1: .56, lobe: L * .17 * g, lw: .085, fwd: .04, grow: 1.3, tip: [.32, L * .2 * g], rw: L * .025, c, c2: k.mix(c, '#92c85c', .3), cr: '#c4d99a', lift: .15}); }
  }};

  PLANTS['セロリ'] = {names: ['種まき', '発芽', '生長1', '生長2', '茎が太る', '収穫期'], make(k, s) {
    if (s === 0) return k.sown({c: '#9a7a50', size: .26, n: 5});
    if (s === 1) return k.sprout({h: 1.8, len: 1.5, w: 1.1, c: '#8ccc62'});
    const [n, H, b, p0, p1, lf] = [0, 0, [4, 8, .45, 45, 70, 4], [7, 22, 1, 58, 82, 6.5], [8, 34, 1.9, 66, 86, 9], [11, 44, 3.5, 76, 89, 12]][s], light = s === 5 ? '#e3f0bf' : '#c2de94', dark = s === 5 ? '#b5d488' : '#8fbf60';
    for (let i = 0; i < n; i++) { const t = i / (n - 1), p = p0 + (p1 - p0) * t, L = H * k.r(.9, 1.05), C = curve(line(p + 6, p - 8), L, b * 1.8 * (1 - t), 0), c = k.j('#5da645', .06), c2 = k.mix(c, '#b2dc70', .35);
      k.at({yaw: i * GA}, () => {
        // ribbed gutter-shaped stalk
        for (let j = 0, m = s > 3 ? 4 : 2; j < m; j++) { const e = q => { const a = (q / m * 2 - 1); return u => { const h = b * (1.15 - u * .65); return on(C, u, a * h, a * a * h * .8); }; }, A = e(j), B = e(j + 1), q = j % 2 ? dark : light; sheet(k, [0, .5, 1].map(u => [A(u), B(u)]), [k.mix(q, '#fbfbec', s > 3 ? .55 : .2), q, k.mix(q, c, .45)].map(z => [z, z]), s > 3); }
        const top = C(1), D = (u, yaw, len, pit, g) => k.at({y: C(u)[1], z: C(u)[0], yaw}, () => { const K = curve(line(pit + 10, pit - 35), len), q = len * .42; fan(k, [on(K, 0), on(K, .35, -q * .9, q * .2), on(K, .5, -q * .5), on(K, .75, -q * .8, q * .1), on(K, 1), on(K, .75, q * .8, q * .1), on(K, .5, q * .5), on(K, .35, q * .9, q * .2)], c, k.j(c2, .05)); });
        D(.98, 0, lf * 1.15, 50); D(.96, 75, lf, 35); D(.96, -75, lf, 35); if (s > 2) { D(.8, 95, lf * .8, 25); D(.8, -95, lf * .8, 25); }
      }); }
  }};
}

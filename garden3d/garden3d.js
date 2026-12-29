// Isometric 3D garden. Knows nothing about the app's data: the app passes plain lists to G3.set().
// Units are cm. App (x, y) = scene (x, z), with the garden centred on the origin.
window.G3 = (() => {
  const T = THREE, D2R = Math.PI / 180, host = document.createElement('div'), ov = document.createElement('div');
  host.className = 'g3'; ov.className = 'g3-ov'; host.append(ov);
  let R, scene, cam, sun, hemi, data, on = {}, yaw = 45, zoom = 1, pan = [0, 0], fitS = 500, midY = 0, W = 0, H = 0, raf = 0, last = 0;
  let stat = null, statKey = '', dyn = null, fx = null, fxKey = '', back = [], tags = [], boxes = [];
  const U = {snow: {value: 0}, wet: {value: 0}}, geo = {}, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const rnd = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  // one material for everything solid: vertex colours, snow lying on what faces up, darker when wet
  const patch = m => { m.onBeforeCompile = s => { s.uniforms.uSnow = U.snow; s.uniforms.uWet = U.wet;
    s.vertexShader = 'varying float vUp,vSnow;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n#ifdef USE_INSTANCING\nvUp=normalize(mat3(instanceMatrix)*objectNormal).y;vSnow=.55;\n#else\nvUp=normalize(mat3(modelMatrix)*objectNormal).y;vSnow=1.;\n#endif');
    s.fragmentShader = 'uniform float uSnow,uWet;varying float vUp,vSnow;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=1.-uWet*.32;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.96,1.),uSnow*vSnow*smoothstep(.25,.85,abs(vUp)));'); }; return m; };
  const solid = patch(new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide})), ghost = patch(new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide, transparent: true, opacity: .42, depthWrite: false}));
  const toGeo = k => { const g = new T.BufferGeometry(), a = (n, v) => g.setAttribute(n, new T.BufferAttribute(new Float32Array(v), 3)); a('position', k.pos); a('normal', k.nor); a('color', k.col); g.setIndex(k.idx.length ? [...k.idx] : []); g.computeBoundingBox(); return g; };
  const make = (seed, fn) => { const k = new Kit(seed); fn(k); return toGeo(k); };
  const mesh = (g, m = solid, sh = true) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = sh; return o; };
  const plantGeo = (crop, s) => geo[crop + s] ||= toGeo(buildPlant(PLANTS[crop] ? crop : 'その他', s));
  const quad = (k, a, b, c, d, col) => k.mesh([a, b, c, d], [[0, 1, 2], [0, 2, 3]], col);
  // flat-topped block: bottom rectangle, top rectangle
  const block = (k, b, y0, t, y1, side, top) => { const P = (r, y) => [[r.x, y, r.y], [r.x, y, r.y + r.h], [r.x + r.w, y, r.y + r.h], [r.x + r.w, y, r.y]], p = P(b, y0), q = P(t, y1); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(k, p[i], p[j], q[j], q[i], side); } if (top) quad(k, ...q, top); };

  const homeRect = () => { if (!data.beds.length) return null; const f = data.beds.map(b => b.foot), M = 45, x = Math.min(...f.map(q => q.x)) - M, y = Math.min(...f.map(q => q.y)) - M; return {x, y, w: Math.max(...f.map(q => q.x + q.w)) + M - x, h: Math.max(...f.map(q => q.y + q.h)) + M - y}; };
  const seasonOf = d => { const m = d.getMonth() + 1; return m < 3 || m === 12 ? 'winter' : m < 6 ? 'spring' : m < 9 ? 'summer' : 'autumn'; };
  const LOOK = {spring: {grass: ['#a5cc72', '#8fbd5e'], tuft: '#7fb554'}, summer: {grass: ['#7db552', '#69a344'], tuft: '#5b983c'}, autumn: {grass: ['#b9b862', '#a3a653'], tuft: '#a9973f'}, winter: {grass: ['#c4b98a', '#b3a878'], tuft: '#a89a68'}};
  const SKY = {sun: {spring: ['#bfe3f2', '#f6f3e2'], summer: ['#7cc7ee', '#e2f4ee'], autumn: ['#a9d3ea', '#fbeed6'], winter: ['#b7d5ea', '#f0f2ee']}, cloud: ['#b4bfc6', '#e2e5e2'], rain: ['#8696a2', '#bcc7cb'], snow: ['#a9b8c8', '#e6ecf2']};

  function tree(k, m) { // m = month 1–12
    k.tube([[0, 0, 0], [4, 60, 2], [0, 120, 0]], 11, 7, '#6d5138', '#7d6046', 6);
    const tips = []; k.ring(6, (i, a) => { const q = a * D2R, r = 55 + k.r(0, 25), y = 165 + k.r(-10, 45); tips.push([Math.sin(q) * r, y, Math.cos(q) * r]); k.tube([[0, 95 + i * 5, 0], [Math.sin(q) * r * .5, 140, Math.cos(q) * r * .5], tips[i]], 5, 1.2, '#75593f', '#8b6d50', 4); }, 10);
    k.tube([[0, 118, 0], [3, 175, 3], [0, 225, 0]], 6, 1.2, '#75593f', '#8b6d50', 4); tips.push([0, 215, 0], [0, 165, 0]);
    if (m === 12 || m < 3) { for (const [x, y, z] of tips) for (let i = 0; i < 3; i++) k.tube([[x * .8, y - 12, z * .8], [x + k.r(-24, 24), y + k.r(10, 30), z + k.r(-24, 24)]], 1.4, .5, '#8b6d50', '#9b7d5e', 3); return; }
    const c = m < 4 || m === 4 ? ['#f0b2c6', '#fbdbe5'] : m < 6 ? ['#6fae4a', '#a3d072'] : m < 9 ? ['#3f8439', '#6cae4c'] : m < 10 ? ['#6f9a3f', '#a2bb55'] : m < 11 ? ['#c98a2c', '#e6b84a'] : ['#b9482a', '#e58a3a'];
    for (const [x, y, z] of tips) { const r = k.r(38, 50); k.blob(x, y, z, r, r * .8, r, k.j(c[0], .06), k.j(c[1], .06), {seg: 8, rings: 5}); }
  }
  function buildStatic(d) {
    const g = new T.Group(), gd = d.garden, s = seasonOf(d.date), mo = d.date.getMonth() + 1, L = LOOK[s], M = 60, X0 = -M, Y0 = -M, X1 = gd.w + M, Y1 = gd.h + M; back = [];
    g.add(mesh(make('ground', k => {
      const n = Math.min(44, Math.max(16, Math.round((X1 - X0) / 58))), m = Math.min(44, Math.max(12, Math.round((Y1 - Y0) / 58))), v = [], f = [], c = [];
      for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { v.push([X0 + (X1 - X0) * i / n, 0, Y0 + (Y1 - Y0) * j / m]); c.push(k.mix(L.grass[0], L.grass[1], rnd(i * 7 + j * 31))); if (i < n && j < m) { const a = j * (n + 1) + i; f.push([a, a + n + 1, a + n + 2], [a, a + n + 2, a + 1]); } }
      k.mesh(v, f, c); const r = {x: X0, y: Y0, w: X1 - X0, h: Y1 - Y0}; block(k, r, -12, r, 0, k.mix(L.grass[1], '#4a3a22', .35)); block(k, r, -48, r, -12, '#8a6446'); block(k, r, -62, r, -48, '#6e4e36');
      for (const p of d.no) { const sh = new T.Shape(p.map(([x, y]) => new T.Vector2(x, y))), q = new T.ShapeGeometry(sh), a = q.attributes.position; k.mesh(Array.from({length: a.count}, (_, i) => [a.getX(i), .6, a.getY(i)]), Array.from({length: q.index.count / 3}, (_, i) => [q.index.getX(i * 3), q.index.getX(i * 3 + 2), q.index.getX(i * 3 + 1)]), '#b3b0a6'); }
    })));
    const beds = make('beds', k => { for (const b of d.beds) {
      if (b.round) { const h = 24, R = b.w / 2; k.at({x: b.x + R, z: b.y + R}, () => k.lathe([[0, 0], [R * .74, 0], [R, h], [R * .88, h], [R * .86, h - 2], [0, h - 2]], ['#a85a38', '#a85a38', '#c06a44', '#d98a62', '#6a4a32', '#6a4a32'], {seg: 20})); continue; }
      if (b.kind === 'pot') { const h = 24, i = {x: b.x + 3, y: b.y + 3, w: b.w - 6, h: b.h - 6}, foot = {x: b.x + 4, y: b.y + 4, w: b.w - 8, h: b.h - 8}; block(k, foot, 0, b, h, '#c06a44'); const P = r => [[r.x, r.y], [r.x, r.y + r.h], [r.x + r.w, r.y + r.h], [r.x + r.w, r.y]], o = P(b), q = P(i); for (let e = 0; e < 4; e++) { const n = (e + 1) % 4; quad(k, [o[e][0], h, o[e][1]], [o[n][0], h, o[n][1]], [q[n][0], h, q[n][1]], [q[e][0], h, q[e][1]], '#d98a62'); } quad(k, ...q.map(([x, y]) => [x, h - 2, y]), '#6a4a32'); continue; }
      const f = b.foot, sd = b.mulch ? '#4b4c50' : '#8f6a48', tp = b.mulch ? '#3a3b3f' : '#7a5538'; block(k, f, 0, b, 16, sd, tp);
      if (!b.mulch) { const hz = b.w >= b.h, n = Math.round((hz ? b.w : b.h) / 14); for (let i = 0; i < n; i++) { const a = (i + .5) / n, z = rnd(i + b.x + b.y * 3), x = b.x + (hz ? a : z) * b.w, y = b.y + (hz ? z : a) * b.h; if (x > b.x + 4 && x < b.x + b.w - 4 && y > b.y + 4 && y < b.y + b.h - 4) k.blob(x, 16, y, 2 + z * 2.5, 1.4, 2 + z * 2, z > .5 ? '#93704f' : '#684528', undefined, {seg: 5, rings: 3}); } }
      for (const [x, y] of b.holes || []) k.lathe && k.at({x, y: 16.2, z: y}, () => k.lathe([[4, 0], [0, .2]], '#7a5538', {seg: 8}));
    } });
    g.add(mesh(beds));
    // grass tufts where there is no bed
    const tg = make('tuft' + s, k => k.ring(4, (i, a) => k.leaf({len: 9, w: 2.4, yaw: a, pitch: 72, bend: 35, c: L.tuft, shape: 'lance', seg: 2}), 0, 25)), spots = [];
    const want = Math.min(900, Math.round((X1 - X0) * (Y1 - Y0) / 2900)); for (let i = 0; i < want * 2 && spots.length < want; i++) { const x = X0 + 6 + rnd(i) * (X1 - X0 - 12), y = Y0 + 6 + rnd(i + 999) * (Y1 - Y0 - 12); if (!d.beds.some(b => { const f = b.foot; return x > f.x - 5 && x < f.x + f.w + 5 && y > f.y - 5 && y < f.y + f.h + 5; })) spots.push([x, y, rnd(i + 55)]); }
    const tm = new T.InstancedMesh(tg, solid, spots.length), m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0); tm.receiveShadow = true;
    spots.forEach(([x, y, r], i) => tm.setMatrixAt(i, m4.compose(new T.Vector3(x, 0, y), q.setFromAxisAngle(up, r * 6), new T.Vector3(.7 + r * .7, .7 + r * .7, .7 + r * .7)))); g.add(tm);
    // low fence and a tree: only the sides away from the viewer are shown
    const fence = (x0, y0, x1, y1, nx, ny) => { const o = mesh(make('fence', k => { const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(len / 110)); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; k.tube([[x, 0, y], [x, 52, y]], 4, 3.6, '#a98560', '#c09c74', 4); } for (const h of [20, 40]) k.tube([[x0, h, y0], [x1, h, y1]], 2.4, 2.4, '#b8946c', '#b8946c', 4); })); o.userData.n = [nx, ny]; back.push(o); g.add(o); };
    const e = 10; fence(X0 + e, Y0 + e, X1 - e, Y0 + e, 0, -1); fence(X0 + e, Y1 - e, X1 - e, Y1 - e, 0, 1); fence(X0 + e, Y0 + e, X0 + e, Y1 - e, -1, 0); fence(X1 - e, Y0 + e, X1 - e, Y1 - e, 1, 0);
    const tr = make('tree', k => tree(k, mo)), sc = Math.min(1, Math.max(gd.w, gd.h) / 700);
    for (const [x, y, nx, ny] of [[X0 + 34, Y0 + 34, -1, -1], [X1 - 34, Y0 + 34, 1, -1], [X0 + 34, Y1 - 34, -1, 1], [X1 - 34, Y1 - 34, 1, 1]]) { const o = mesh(tr); o.position.set(x, 0, y); o.scale.setScalar(sc); o.userData.n = [nx * .72, ny * .72]; o.userData.tree = 1; back.push(o); g.add(o); }
    return g;
  }

  // ---- things set up over the beds
  const tex = {}; const grid = (n, col, lw) => tex[n] ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.strokeStyle = col; x.lineWidth = lw; x.strokeRect(0, 0, 64, 64); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; })();
  const sheetMat = {
    vinyl: () => new T.MeshLambertMaterial({color: '#e8f6fb', transparent: true, opacity: .36, side: T.DoubleSide, depthWrite: false}),
    mesh: () => new T.MeshLambertMaterial({color: '#ffffff', transparent: true, opacity: .5, side: T.DoubleSide, depthWrite: false}),
    fleece: () => new T.MeshLambertMaterial({color: '#fbfaf4', transparent: true, opacity: .82, side: T.DoubleSide, depthWrite: false}),
    trellis: () => new T.MeshBasicMaterial({map: grid('t', '#4f9a62', 5), transparent: true, side: T.DoubleSide, depthWrite: false}),
    bird: () => new T.MeshBasicMaterial({map: grid('b', '#3f7fa8', 5), transparent: true, opacity: .75, side: T.DoubleSide, depthWrite: false})}, sm = {};
  const uvGeo = (v, uv, f) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(v.flat()), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv.flat()), 2)); g.setIndex(f.flat()); g.computeVertexNormals(); return g; };
  function gearObj(q) {
    const g = new T.Group(), r = q.area, hz = r.w >= r.h, L = hz ? r.w : r.h, B = hz ? r.h : r.w, h = q.h, y0 = q.y0; g.position.set(r.x + r.w / 2, y0, r.y + r.h / 2); if (!hz) g.rotation.y = Math.PI / 2;
    const sheet = (v, uv, f, k) => { const o = new T.Mesh(uvGeo(v, uv, f), sm[k] ||= sheetMat[k]()); o.renderOrder = 5; o.castShadow = k === 'fleece'; g.add(o); }, POLE = '#3f8a55', frame = fn => g.add(mesh(make(q.kind, fn)));
    const local = (q.pts || []).map(([x, y]) => { const a = x - r.x - r.w / 2, b = y - r.y - r.h / 2; return hz ? [a, b] : [-b, a]; });
    if (q.kind.startsWith('tunnel')) {
      const n = Math.max(2, Math.round(L / 50)), A = 10, arch = t => [Math.sin(t * Math.PI) ** .8 * h, -Math.cos(t * Math.PI) * (B / 2 + 3)];
      frame(k => { for (let i = 0; i <= n; i++) { const x = -L / 2 + L * i / n; k.tube(Array.from({length: A + 1}, (_, j) => { const [y, z] = arch(j / A); return [x, y - (j % A ? 0 : 12), z]; }), 1.1, 1.1, '#e9efe9', '#e9efe9', 4); } });
      const v = [], uv = [], f = [], st = [[-L / 2 - h * .55, .06], [-L / 2 - h * .16, .75], ...Array.from({length: n + 1}, (_, i) => [-L / 2 + L * i / n, 1.02]), [L / 2 + h * .16, .75], [L / 2 + h * .55, .06]];
      st.forEach(([x, s], i) => { for (let j = 0; j <= A; j++) { const [y, z] = arch(j / A); v.push([x, y * s + .5, z * s]); uv.push([x / 6, j]); if (i && j) { const a = i * (A + 1) + j, b = a - A - 1; f.push([b - 1, a - 1, a], [b - 1, a, b]); } } });
      sheet(v, uv, f, {tunnelV: 'vinyl', tunnelN: 'mesh', tunnelF: 'fleece'}[q.kind]);
      if (q.kind === 'tunnelN') frame(k => { for (const t of [.2, .5, .8]) { const [y, z] = arch(t); k.tube([[-L / 2, y + 1.5, z], [L / 2, y + 1.5, z]], .5, .5, '#c9d6dc', '#c9d6dc', 3); } });
    } else if (q.kind === 'poles') frame(k => { const P = local.length ? local : Array.from({length: Math.max(1, Math.round(L / 50))}, (_, i, n = Math.max(1, Math.round(L / 50))) => [-L / 2 + L * (i + .5) / n, 0]); for (const [x, z] of P) k.tube([[x + 3, -10, z - 3], [x + 3, h, z - 3]], 1.3, 1.3, POLE, POLE, 5); });
    else if (q.kind === 'gassho') frame(k => { const n = Math.max(2, Math.round(L / 50)), z = B * .38; for (let i = 0; i <= n; i++) { const x = -L / 2 + 5 + (L - 10) * i / n; k.tube([[x, -10, -z], [x, h, z * .22]], 1.3, 1.3, POLE, POLE, 5); k.tube([[x + 2, -10, z], [x + 2, h, -z * .22]], 1.3, 1.3, POLE, POLE, 5); } k.tube([[-L / 2 - 6, h * .9, 0], [L / 2 + 6, h * .9, 0]], 1.4, 1.4, POLE, POLE, 5); });
    else if (q.kind === 'trellis') { frame(k => { const n = Math.max(1, Math.round(L / 120)); for (let i = 0; i <= n; i++) { const x = -L / 2 + 3 + (L - 6) * i / n; k.tube([[x, -10, 0], [x, h, 0]], 1.6, 1.6, POLE, POLE, 5); } k.tube([[-L / 2, h - 3, 0], [L / 2, h - 3, 0]], 1.4, 1.4, POLE, POLE, 5); }); const c = 12; sheet([[-L / 2 + 3, 6, 0], [L / 2 - 3, 6, 0], [L / 2 - 3, h - 3, 0], [-L / 2 + 3, h - 3, 0]], [[0, 0], [L / c, 0], [L / c, h / c], [0, h / c]], [[0, 1, 2], [0, 2, 3]], 'trellis'); }
    else if (q.kind === 'bird') { const x = L / 2 + 5, z = B / 2 + 5, c = 14, C = [[-x, -z], [x, -z], [x, z], [-x, z]]; frame(k => { for (const [a, b] of C) k.tube([[a, -12, b], [a, h, b]], 1.4, 1.4, POLE, POLE, 5); }); const v = [], uv = [], f = []; const face = (a, b, d, e, w, t) => { const n = v.length; v.push(a, b, d, e); uv.push([0, 0], [w / c, 0], [w / c, t / c], [0, t / c]); f.push([n, n + 1, n + 2], [n, n + 2, n + 3]); }; C.forEach(([a, b], i) => { const [d, e] = C[(i + 1) % 4]; face([a, -12, b], [d, -12, e], [d, h, e], [a, h, b], Math.hypot(d - a, e - b), h + 12); }); face(...C.map(([a, b]) => [a, h, b]), x * 2, z * 2); sheet(v, uv, f, 'bird'); }
    return g;
  }

  function buildDyn(d) {
    const g = new T.Group(), by = {}, m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), p = new T.Vector3(), sc = new T.Vector3(); boxes = [];
    for (const b of d.beds) boxes.push({t: 'bed', id: b.id, box: {min: new T.Vector3(b.foot.x, 0, b.foot.y), max: new T.Vector3(b.foot.x + b.foot.w, b.top, b.foot.y + b.foot.h)}});
    for (const x of d.plants) { (by[x.crop + '|' + x.stage + '|' + (x.pend ? 1 : 0)] ||= []).push(x); const a = x.area, h = plantGeo(x.crop, x.stage).boundingBox.max.y * x.scale; x.hgt = h; boxes.push({t: 'plant', id: x.id, box: {min: new T.Vector3(a.x, 0, a.y), max: new T.Vector3(a.x + a.w, x.y0 + Math.max(4, h * .8), a.y + a.h)}}); }
    for (const [k, xs] of Object.entries(by)) { const [crop, s, pe] = k.split('|'), n = xs.reduce((a, x) => a + x.pts.length, 0), im = new T.InstancedMesh(plantGeo(crop, +s), +pe ? ghost : solid, n); let i = 0; im.castShadow = !+pe; im.receiveShadow = true;
      for (const x of xs) x.pts.forEach(([a, b], j) => { const r = rnd(j * 3.7 + a), z = x.scale * (.92 + r * .16); im.setMatrixAt(i++, m4.compose(p.set(a, x.y0 - .3, b), q.setFromAxisAngle(up, (rnd(j + b) - .5) * 1.1), sc.set(z, z, z))); }); im.frustumCulled = false; g.add(im); }
    for (const x of d.gear) g.add(gearObj(x));
    return g;
  }

  // ---- falling things: rain, snow, petals, leaves
  const dot = () => tex.dot ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.beginPath(); x.arc(16, 16, 14, 0, 7); x.fill(); return new T.CanvasTexture(c); })();
  function buildFx(kind) {
    if (!kind) return null; const n = {rain: 420, snow: 380, petal: 46, leaf: 34}[kind], a = data.garden, w = a.w + 120, h = a.h + 120, Hh = 420, v = Array.from({length: n}, (_, i) => [rnd(i) * w - 60, rnd(i + 500) * Hh, rnd(i + 900) * h - 60, rnd(i + 77)]);
    const pos = new Float32Array(n * (kind === 'rain' ? 6 : 3)), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
    const o = kind === 'rain' ? new T.LineSegments(g, new T.LineBasicMaterial({color: '#e4f0f8', transparent: true, opacity: .62})) : new T.Points(g, new T.PointsMaterial({color: {snow: '#ffffff', petal: '#f7b9cd', leaf: '#d9762c'}[kind], map: dot(), alphaTest: .3, size: kind === 'snow' ? 3.4 : 4.4, sizeAttenuation: false, transparent: true, opacity: .95}));
    o.frustumCulled = false; o.renderOrder = 9;
    o.userData.step = dt => { const sp = {rain: 620, snow: 55, petal: 38, leaf: 46}[kind]; v.forEach((p, i) => { p[1] -= sp * (.75 + p[3] * .5) * dt; if (kind !== 'rain') { p[0] += Math.sin(p[1] * .03 + i) * 16 * dt + (kind === 'snow' ? 4 : 14) * dt; if (p[0] > w - 60) p[0] -= w; } if (p[1] < 0) { p[1] += Hh; } if (kind === 'rain') pos.set([p[0], p[1], p[2], p[0] - 1.5, p[1] + 26, p[2]], i * 6); else pos.set([p[0], p[1], p[2]], i * 3); }); g.attributes.position.needsUpdate = true; };
    o.userData.step(0); return o;
  }

  function init() {
    try { R = new T.WebGLRenderer({antialias: true, alpha: true, powerPreference: 'low-power'}); } catch (e) { return false; }
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.shadowMap.autoUpdate = false; R.setPixelRatio(Math.min(devicePixelRatio, 2)); host.prepend(R.domElement);
    scene = new T.Scene(); cam = new T.OrthographicCamera(-1, 1, 1, -1, 1, 12000); hemi = new T.HemisphereLight('#fff', '#a89878', 1.9); sun = new T.DirectionalLight('#fff2d8', 2.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0; sun.shadow.bias = -.0012; sun.shadow.intensity = .8; scene.add(hemi, sun, sun.target);
    new ResizeObserver(() => { if (host.clientWidth && (host.clientWidth !== W || host.clientHeight !== H)) { size(); draw(); } }).observe(host); bind(); return true;
  }
  const size = () => { W = host.clientWidth; H = host.clientHeight; R.setSize(W, H); };
  const dirOf = () => { const p = 34 * D2R, a = yaw * D2R; return [Math.sin(a) * Math.cos(p), Math.sin(p), Math.cos(a) * Math.cos(p)]; };
  // zoom 1 = the home view (the beds, when the garden is much larger than they are), zMin = the whole block
  let zMin = 1, home = null;
  function camera() {
    const g = data.garden, d = dirOf(), a = yaw * D2R, sp = Math.sin(34 * D2R), cp = Math.cos(34 * D2R), r = [Math.cos(a), 0, -Math.sin(a)], u = [-Math.sin(a) * sp, cp, -Math.cos(a) * sp];
    // everything must fit whichever way the garden is turned: the size and the middle never depend on yaw, so turning does not move the picture nearer or further
    const frame = (x, z, pts, slack) => { let q = 0, y0 = 1e9, y1 = -1e9; for (const p of pts) { const n = Math.hypot(p[0] - x, p[2] - z); q = Math.max(q, n); y0 = Math.min(y0, p[1] * cp - n * sp); y1 = Math.max(y1, p[1] * cp + n * sp); } const s = Math.max(q * 1.03 * H / W, (y1 - y0) / 2 * 1.05); return {s, x, z, y: (y0 + y1) / 2 - Math.max(0, s - (y1 - y0) / 2) * slack}; };
    const M = 60, xs = [-M, g.w + M], zs = [-M, g.h + M], ts = Math.min(1, Math.max(g.w, g.h) / 700), tall = [...data.plants.map(p => [p.area.x + p.area.w / 2, p.y0 + (p.hgt || 0), p.area.y + p.area.h / 2]), ...data.gear.map(p => [p.area.x + p.area.w / 2, p.y0 + p.h, p.area.y + p.area.h / 2])];
    const all = frame(g.w / 2, g.h / 2, [...xs.flatMap(x => zs.flatMap(z => [[x, 0, z], [x, -62, z]])), ...tall, [-26, 250 * ts, -26]], .8), R0 = data.whole ? null : homeRect();
    home = R0 ? frame(R0.x + R0.w / 2, R0.y + R0.h / 2, [...[R0.x, R0.x + R0.w].flatMap(x => [R0.y, R0.y + R0.h].map(z => [x, 0, z])), ...tall], .4) : all; if (home.s > all.s * .62) home = all;
    zMin = home.s / all.s; if (zoom < zMin) zoom = zMin; fitS = home.s;
    // o = the point on the ground the garden turns round, py = how far above it the picture is centred
    const s = fitS / zoom, k = zoom < 1 ? (1 - zoom) / (1 - zMin) : 0, mix = n => home[n] + (all[n] - home[n]) * k, o = [mix('x'), 0, mix('z')], py = mix('y') * (home === all && zoom > 1 ? 1 / zoom : 1) + pan[1], t = [0, 1, 2].map(i => o[i] + r[i] * pan[0] + u[i] * py), far = Math.max(4000, Math.hypot(g.w, g.h) * 1.5);
    Object.assign(cam, {left: -s * W / H, right: s * W / H, top: s, bottom: -s, far: far * 2 + 2000}); cam.position.set(...t.map((v, i) => v + d[i] * far)); cam.lookAt(...t); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    for (const o of back) o.visible = o.userData.n[0] * d[0] + o.userData.n[1] * d[2] < (o.userData.tree ? -.75 : -.2);
  }
  const proj = (x, y, z) => { const v = new T.Vector3(x, y, z).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
  // marks first: those with no room are gathered into one "n件" mark. Then the names
  function place() {
    const cl = (x, w) => Math.min(W - w / 2 - 2, Math.max(w / 2 + 2, x));
    const done = [], walls = [[62, 0, 124, 46], [98, H - 50, 196, 50]].map(([x, y, w, h]) => ({x, y, w, h})), hit = (x, y, w, h) => [...walls, ...done].find(o => Math.abs(o.x - x) < (o.w + w) / 2 - 1 && y < o.y + o.h - 1 && o.y < y + h - 1), ppc = H * zoom / (2 * fitS), show = (t, x, y, w) => { const vis = x > 4 && x < W - 4 && y > -20 && y < H - 8; t.el.style.visibility = vis ? '' : 'hidden'; t.el.style.transform = `translate(${Math.round(Math.min(W - w / 2 - 2, Math.max(w / 2 + 2, x)) - w / 2)}px,${Math.round(Math.max(2, y))}px)`; };
    for (const t of tags) { t.x0 = proj(...t.at); if (t.pin && t.el.classList.contains('many')) { t.el.classList.remove('many'); t.el.querySelector('.g3-k').remove(); } t.grp = [t]; t.w ||= t.el.offsetWidth; t.hh ||= t.el.offsetHeight; }
    const inside = t => t.x0[0] > -10 && t.x0[0] < W + 10 && t.x0[1] > -10 && t.x0[1] < H + 40;
    // a gathered mark is wider than a single one, so lay them out again once it is known which ones gather
    const wide = new Set(); for (let n = 0, more = true; more && n < 6; n++) {
      done.length = 0; for (const t of tags) { if (!t.pin) continue; t.grp = [t]; if (!inside(t)) { t.el.style.visibility = 'hidden'; continue; } const w = wide.has(t) ? 42 : t.w, h = t.hh, x = t.x0[0], y = t.x0[1] - h - 4, c = [[0, 0], [.5, -.2], [-.5, -.2], [0, -1]].map(([a, b]) => [cl(x + a * w, w), Math.max(2, y + b * h)]).find(([a, b]) => !hit(a, b, w, h));
        if (c) done.push({x: c[0], y: c[1], w, h, t}); else if (!done.length) done.push({x: cl(x, w), y: Math.max(48, y), w, h, t}); else { const o = done.reduce((m, q) => Math.hypot(q.x - x, q.y - y) < Math.hypot(m.x - x, m.y - y) ? q : m); o.t.grp.push(t); t.el.style.visibility = 'hidden'; } }
      more = false; for (const o of done) if (o.t.grp.length > 1 && !wide.has(o.t)) { wide.add(o.t); more = true; }
    }
    for (const o of done) { if (o.t.grp.length > 1) { const b = document.createElement('button'), at = o.t.grp.map(t => t.at); b.type = 'button'; b.className = 'g3-k'; b.textContent = o.t.grp.length + '件'; b.setAttribute('aria-label', `お知らせ${o.t.grp.length}件。押すと大きくなります`); b.onclick = e => { e.stopPropagation(); G3api.look(at); }; o.t.el.classList.add('many'); o.t.el.append(b); } show(o.t, o.x, o.y, o.t.grp.length > 1 ? 40 : o.t.w); }
    // names: all of them or none. Each may move a little to find room; if one still has none, every name is hidden
    const ns = []; let fit = true;
    for (const t of tags) { if (t.pin) continue; const w = t.w, h = t.hh, x = t.x0[0], y = t.x0[1] - h / 2; t.el.style.visibility = 'hidden'; if (x < 4 || x > W - 4 || y < 2 || y > H - h - 2) continue;
      const c = fit && [[0, 0], [0, .9], [0, -.9], [.4, .5], [-.4, .5], [.4, -.5], [-.4, -.5], [0, 1.5]].map(([a, b]) => [cl(x + a * w, w), Math.min(H - h - 2, Math.max(2, y + b * h))]).find(([a, b]) => !hit(a, b, w + 4, h)); if (c) { done.push({x: c[0], y: c[1], w: w + 4, h}); ns.push([t, ...c]); } else fit = false; }
    if (fit) for (const [t, x, y] of ns) show(t, x, y, t.w);
  }
  function draw() { if (!R || !data || !W) return; camera(); R.render(scene, cam); place(); }
  function loop(t) { raf = 0; if (!fx || !host.isConnected || document.hidden) return; if (t - last > 32) { fx.userData.step(Math.min(.1, (t - last) / 1000)); last = t; R.render(scene, cam); } raf = requestAnimationFrame(loop); }
  const run = () => { if (fx && !calm && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  document.addEventListener('visibilitychange', () => !document.hidden && run());

  function set(d) {
    if (!R && !init()) return false; data = d; const s = seasonOf(d.date), mo = d.date.getMonth() + 1, g = d.garden, wx = d.wx;
    const kill = o => { if (!o) return; scene.remove(o); o.traverse(m => { if (m.geometry && !Object.values(geo).includes(m.geometry)) m.geometry.dispose(); if (m.isInstancedMesh) m.dispose(); }); };
    const key = JSON.stringify([g, d.beds, d.no, s, mo]); if (key !== statKey) { kill(stat); stat = buildStatic(d); scene.add(stat); statKey = key; }
    kill(dyn); dyn = buildDyn(d); scene.add(dyn);
    const fk = wx === 'rain' || wx === 'snow' ? wx : mo === 4 ? 'petal' : mo === 11 ? 'leaf' : '', k2 = fk + g.w + 'x' + g.h; if (k2 !== fxKey) { kill(fx); fx = buildFx(fk); if (fx) scene.add(fx); fxKey = k2; }
    U.snow.value = wx === 'snow' ? .92 : 0; U.wet.value = wx === 'rain' ? 1 : 0;
    const clear = wx === 'sun', low = {winter: 1.05, spring: 1.75, autumn: 1.4, summer: 2.6}[s], q0 = homeRect(), near = q0 && Math.max(q0.w, q0.h) < Math.max(g.w, g.h) * .62, sr = near ? q0 : {x: 0, y: 0, w: g.w, h: g.h}, sx = sr.x + sr.w / 2, sy = sr.y + sr.h / 2, S = Math.max(sr.w, sr.h) + (near ? 200 : 0); sun.intensity = clear ? {winter: 2.3, spring: 2.6, summer: 3, autumn: 2.6}[s] : wx === 'rain' ? .5 : .8; sun.color.set(clear ? {winter: '#fff0dc', spring: '#fff6e2', summer: '#fffaf0', autumn: '#ffe2b4'}[s] : '#e8eef4'); hemi.intensity = clear ? 1.75 : wx === 'rain' ? 1.75 : 2.3; hemi.color.set(clear ? '#f4faff' : '#e9f0f6');
    sun.position.set(sx - S * .35, S * low, sy + S * .95); sun.target.position.set(sx, 0, sy); sun.shadow.radius = clear ? 1.5 : 5; const c = S * .95; Object.assign(sun.shadow.camera, {left: -c, right: c, top: c, bottom: -c, near: 1, far: S * 6}); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.intensity = clear ? .8 : .35; R.shadowMap.needsUpdate = true;
    const sky = wx === 'sun' ? SKY.sun[s] : SKY[wx]; host.style.background = `linear-gradient(${sky[0]},${sky[1]})`;
    ov.replaceChildren(); tags = [];
    for (const p of d.plants) { const a = p.area, cx = a.x + a.w / 2, cz = a.y + a.h / 2;
      if (p.marks?.length) { const el = document.createElement('div'); el.className = 'g3-m'; for (const m of p.marks) { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = m.html; b.setAttribute('aria-label', m.label); b.dataset.g3m = m.k; b.dataset.id = p.id; b.onclick = e => { e.stopPropagation(); on.mark?.(p.id, m.k); }; el.append(b); } ov.append(el); tags.push({el, at: [cx, p.y0 + p.hgt * .9, cz], pin: true}); } }
    if (d.names) for (const p of d.plants) { const el = document.createElement('span'); el.className = 'g3-n'; el.textContent = p.name; ov.append(el); const a = p.area; tags.push({el, at: [a.x + a.w / 2, p.y0, a.y + a.h / 2], len: Math.max(a.w, a.h)}); tags.sort((a, b) => (b.len || 0) - (a.len || 0)); }
    if (host.isConnected) { if (!W || W !== host.clientWidth) size(); draw(); } run(); return true;
  }

  // ---- fingers: 1 = turn (or move when zoomed in), 2 = pinch and move. Vertical swipes scroll the page unless zoomed in
  function bind() {
    const P = new Map(), el = R.domElement; let st = null;
    const setZ = z => { zoom = Math.min(9, Math.max(zMin, z)); if (zoom < 1.05) { if (zoom > .95) zoom = 1; pan = [0, 0]; } el.style.touchAction = zoom > 1 ? 'none' : 'pan-y'; const m = fitS; pan = pan.map(v => Math.max(-m, Math.min(m, v))); }; setZ(1);
    const cm = () => 2 * fitS / zoom / H;
    el.onpointerdown = e => { P.set(e.pointerId, [e.clientX, e.clientY]); el.setPointerCapture(e.pointerId); st = {x: e.clientX, y: e.clientY, moved: P.size > 1, t: Date.now()}; };
    el.onpointermove = e => { const o = P.get(e.pointerId); if (!o) return; const n = [e.clientX, e.clientY], dx = n[0] - o[0], dy = n[1] - o[1]; if (st && Math.hypot(n[0] - st.x, n[1] - st.y) > 7) st.moved = true; if (!st?.moved) return;
      if (P.size === 2) { const q = [...P].find(([i]) => i !== e.pointerId)[1], a = Math.hypot(o[0] - q[0], o[1] - q[1]), b = Math.hypot(n[0] - q[0], n[1] - q[1]); setZ(zoom * b / (a || 1)); pan[0] -= dx / 2 * cm(); pan[1] += dy / 2 * cm(); }
      else if (zoom > 1) { pan[0] -= dx * cm(); pan[1] += dy * cm(); setZ(zoom); } else yaw = (yaw - dx * .45 + 360) % 360;
      P.set(e.pointerId, n); draw(); };
    const end = e => { const was = P.delete(e.pointerId); if (e.type === 'pointerup' && was && st && !st.moved && Date.now() - st.t < 700) tap(e); if (!P.size) st = null; }; el.onpointerup = el.onpointercancel = end;
    G3api.zoom = f => { if (f) setZ(zoom * f); else { const w = zoom <= zMin + .01 && zMin < 1; yaw = 45; pan = [0, 0]; camera(); setZ(w ? 1 : zMin); } draw(); };
    // zoom to a few places at once
    G3api.look = at => {
      const c = at[0].map((_, i) => at.reduce((s, p) => s + p[i], 0) / at.length), mine = tags.filter(t => t.pin && at.includes(t.at)), z0 = zoom, go = z => { pan = [0, 0]; setZ(z); pan = [0, 0]; camera(); if (zoom === 1) return place(); const [x, y] = proj(...c); pan = [(x - W / 2) * cm(), (H / 2 - y) * cm()]; setZ(zoom); camera(); place(); };
      // closer little by little, only until every one of them stands alone; from the whole block, first the home view
      let z = z0; do { z = z < 1 ? 1 : z * 1.1; go(z); } while (z < 9 && mine.some(t => t.el.style.visibility === 'hidden' || t.el.classList.contains('many'))); draw();
    };
    // turn round the place in the middle of the picture, so that it stays in view when zoomed in
    const middle = () => { camera(); const d = dirOf(), t = cam.position.y / d[1]; return [cam.position.x - d[0] * t, 0, cam.position.z - d[2] * t]; };
    const face = (y, c) => { yaw = (y % 360 + 360) % 360; if (zoom > 1) { camera(); const [px, py] = proj(...c); pan = [pan[0] + (px - W / 2) * cm(), pan[1] + (H / 2 - py) * cm()]; } draw(); };
    let turning = 0;
    G3api.turn = () => { const c = middle(), from = yaw, to = (Math.round((yaw - 45) / 90) + 1) * 90 + 45, t0 = performance.now(), me = ++turning, go = t => { if (me !== turning) return; const u = Math.min(1, Math.max(0, (t - t0) / 350)), e = 1 - (1 - u) ** 3; face(from + (to - from) * e, c); if (u < 1) requestAnimationFrame(go); }; if (calm) face(to, c); else requestAnimationFrame(go); };
    // the turn button: a tap is a quarter turn, a sideways swipe turns freely for as long as the finger moves
    G3api.dial = b => { let g = null, slid = false; b.style.touchAction = 'none';
      b.onpointerdown = e => { b.setPointerCapture(e.pointerId); turning++; g = {x: e.clientX, y0: yaw, c: middle()}; slid = false; };
      b.onpointermove = e => { if (!g) return; const dx = e.clientX - g.x; if (!slid && Math.abs(dx) < 6) return; slid = true; b.classList.add('on'); face(g.y0 - dx * .9, g.c); };
      b.onpointerup = b.onpointercancel = () => { g = null; b.classList.remove('on'); }; b.onclick = () => { if (slid) slid = false; else G3api.turn(); }; };
  }
  function tap(e) { const r = host.getBoundingClientRect(), rc = new T.Raycaster(), v = new T.Vector3(); rc.setFromCamera(new T.Vector2((e.clientX - r.left) / W * 2 - 1, 1 - (e.clientY - r.top) / H * 2), cam); let best = null, bd = 1e9; for (const b of boxes) { const h = rc.ray.intersectBox(b.box, v); if (h) { const d = v.distanceTo(cam.position) - (b.t === 'plant' ? 3 : 0); if (d < bd) { bd = d; best = b; } } } if (best) on.tap?.(best.t, best.id); }
  // the screen position of a crop, for checks
  const G3api = {host, set, on, draw, zoom() {}, turn() {}, dial() {}, mid: () => { const d = dirOf(), t = cam.position.y / d[1]; return [cam.position.x - d[0] * t, cam.position.z - d[2] * t]; }, // a small picture of data d, without names and marks
    shot(d) { const was = data, v = [yaw, zoom, pan]; if (!set({...d, names: false, plants: d.plants.map(p => ({...p, marks: null}))})) return ''; if (!W) { W = 343; H = 258; R.setSize(W, H); } yaw = 45; zoom = 1; pan = [0, 0]; camera(); if (fx) fx.visible = false; R.setClearColor('#cfe3ea', 1); R.render(scene, cam); const u = R.domElement.toDataURL('image/jpeg', .8); R.setClearColor('#000', 0); if (fx) fx.visible = true; [yaw, zoom, pan] = v; if (was && host.isConnected) set(was); return u; },
    home: () => { zoom = 1; pan = [0, 0]; yaw = 45; R.domElement.style.touchAction = 'pan-y'; draw(); }, info: () => ({nameAll: tags.filter(t => !t.pin && t.x0 && t.x0[0] >= 4 && t.x0[0] <= W - 4 && t.x0[1] - t.hh / 2 >= 2 && t.x0[1] - t.hh / 2 <= H - t.hh - 2).length, W, H, zMin, names: tags.filter(t => !t.pin && t.el.style.visibility !== 'hidden').length, zoom, yaw, scale: fitS / zoom, tri: R?.info.render.triangles, calls: R?.info.render.calls, boxes: boxes.map(b => [b.t, b.id, ...proj((b.box.min.x + b.box.max.x) / 2, b.box.max.y, (b.box.min.z + b.box.max.z) / 2)])})};
  return G3api;
})();

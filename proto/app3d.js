// Connects the app (index.html) to the 3D garden (garden3d.js). build.py puts it inside the app's own script, so it can see the app's functions.
let g3On = true, g3Day = null, g3Wx = 'auto', g3Play = 0;
const GEAR = {tunnelV: ['トンネル（ビニール）', 60, '寒さよけ'], tunnelN: ['トンネル（防虫ネット）', 60, '虫よけ'], tunnelF: ['トンネル（不織布）', 50, '寒さ・霜よけ'], poles: ['まっすぐな支柱', 180, '1株に1本'], gassho: ['合掌の支柱', 180, '2列を上で交差'], trellis: ['きゅうりネット', 180, 'つるものを登らせる'], bird: ['鳥よけネット', 100, '畝をおおう']};
const G3WX = {auto: '自動', sun: '晴れ', cloud: 'くもり', rain: '雨', snow: '雪'}, G3SEA = ['冬', '冬', '春', '春', '春', '夏', '夏', '夏', '秋', '秋', '秋', '冬'];
const g3Use = () => g3On && !mode && fY === YEAR();
const g3D = () => g3Day || todayS();
const gears = () => S.gear || [];
// a bed keeps its root when a later year gets its own shape, so what is set up stays with it
const g3Root = id => bedOf(id)?.o || id, g3On1 = (g, beds) => beds.find(b => b.id === g.bed) || beds.find(b => g3Root(b.id) === g3Root(g.bed));
// planted as a tuber, clove, slip or runner: starts from stage 0 even when "planted"
const G3SET = new Set(['ジャガイモ', 'サトイモ', 'ショウガ', 'サツマイモ', 'ニンニク', 'ラッキョウ', 'ワケギ', 'イチゴ']);

// ---- how far a crop has grown on day D: stage 0–5 and a size within the stage
let g3Memo = {};
function g3Grow(q, D) {
  const m = g3Memo[q.id + q.from + q.crop] ||= (() => { const c = CM[q.crop], hv = (c && (() => { try { return harvDate({id: q.id, crop: q.crop, planted: q.from}); } catch (e) { return null; } })()) || (q.to && q.to > addD(q.from, 20) ? q.to : addD(q.from, 90)); return {hv, base: c?.b || 'その他', sow: q.kind === 'sow' || G3SET.has(c?.b)}; })();
  const n = (parse(D) - parse(q.from)) / 864e5, L = Math.max(10, (parse(m.hv) - parse(q.from)) / 864e5), t = n / L, cut = m.sow ? [0, .05, .16, .42, .7, 1] : [0, 0, 0, .3, .64, 1];
  let s = m.sow ? 0 : 2; for (let i = s + 1; i < 6; i++) if (t >= cut[i]) s = i;
  const a = cut[s], b = cut[s + 1] ?? 1, u = s === 5 ? .7 : Math.min(1, Math.max(0, (t - a) / (b - a || 1)));
  return {crop: PLANTS[m.base] ? m.base : 'その他', stage: s, scale: s < 1 ? 1 : .8 + .28 * u};
}
// looking ahead: a crop is taken as cleared some time after its harvest starts (assumed: 45 days, 90 for crops picked many times)
const g3Gone = (p, D) => { const h = harvDate(p); return h && D > addD(h > todayS() ? h : todayS(), CM[p.crop]?.mh ? 90 : 45); };
// a sown row: thick when it sprouts, thinned to its usual spacing as it grows
const g3Row = (ar, s = 5, k = 7) => ar.pts.length ? ar.pts : ar.lines.flatMap(([a, b, c, d]) => { const L = Math.hypot(c - a, d - b), gap = s < 2 ? 4 : s < 3 ? 6 : Math.max(8.5, k), n = Math.max(1, Math.min(160, Math.floor(L / gap))); return Array.from({length: n}, (_, i) => [a + (c - a) * (i + .5) / n, b + (d - b) * (i + .5) / n]); });
// ---- beds within the year. The app keeps beds by year only, so every change is noted with its date:
// S.bedLog = [{g, until, beds}] the beds as they were before the day `until`; S.bedNow = {y, m: {garden: beds}} the latest; S.bedFrom = the day the noting began
const g3Slim = b => ({id: b.id, name: b.name, kind: b.kind, x: b.x, y: b.y, w: b.w, h: b.h, ...(b.mulch ? {mulch: {...b.mulch}} : {})});
function g3Track() {
  g3Sync();
  if (!S || !S.beds || !S.bedY) return; const Y = YEAR(), t = todayS(), m = {}; for (const g of S.gardens) m[g.id] = yBeds(Y).filter(b => b.g === g.id).map(g3Slim).sort((a, b) => a.id < b.id ? -1 : 1);
  S.bedFrom ||= t; const old = S.bedNow; if (old && old.y === Y) for (const g in m) { const was = old.m[g], J = JSON.stringify; if (!was || J(was) === J(m[g])) continue; const L = S.bedLog ||= [], e = L.find(x => x.g === g && x.until === t); if (!e) L.push({g, until: t, beds: was}); else if (J(e.beds) === J(m[g])) S.bedLog = L.filter(x => x !== e); }
  S.bedNow = {y: Y, m};
}
// things to set up or take down on a day still to come: g.wu / g.wd = 1 until marked done. Each keeps one entry in S.tasks, rebuilt at every save
function g3Sync() {
  if (!S || !S.tasks || !S.gear) return; const t = todayS(), out = [];
  for (const g of S.gear) {
    if (g.from > t) g.wu = 1; if (g.to > t) g.wd = 1; else if (!g.to) delete g.wd;
    const p = g.plant && (S.plants.find(x => x.id === g.plant) || (S.past || []).find(x => x.id === g.plant)), live = !g.plant || S.plants.some(x => x.id === g.plant), n = GEAR[g.kind][0];
    const add = (k, due, txt) => { const y = Math.max(YEAR(), +due.slice(0, 4)), b = S.beds.find(b => g3Root(b.id) === g3Root(g.bed) && bedOn(b, y)); if (b || (p && k === 'gd')) out.push({id: k + g.id, gear: g.id, type: 'work', title: (b ? b.name : '') + txt, due, ref: p ? g.plant : ''}); };
    if (g.wu && live) add('gu', g.from, `に${n}を設置`); if (g.wd) add('gd', g.to, `の${n}を片付け`);
  }
  if (out.length || S.tasks.some(k => k.gear)) S.tasks = [...S.tasks.filter(k => !k.gear), ...out];
}
// marked done: the real day takes the place of the planned one
function g3Done(k) { const g = k.gear && gears().find(g => g.id === k.gear); if (!g) return; if (k.id === 'gu' + g.id) { g.from = todayS(); delete g.wu; } else { g.to = todayS(); delete g.wd; } }
// from the lists of coming work: the entry is changed on the screen of the thing itself
function g3OpenTask(k) { const g = gears().find(g => g.id === k.gear); if (!g) return; const o = S.gid; S.gid = g.g; g3At(Math.max(YEAR(), +k.due.slice(0, 4)), () => gearForm(g)); if (o !== g.g) g3Close(() => { S.gid = o; save(); render(); }); }
const g3Up = (g, D) => !(g.wu && D <= todayS()) && g.from <= D && !(g.to && D >= g.to && !(g.wd && D <= todayS()));
const g3Log = () => (S.bedLog || []).filter(x => x.g === S.gid).sort((a, b) => a.until < b.until ? -1 : 1);
function g3Beds(D) {
  if (D >= todayS()) return gBeds(+D.slice(0, 4)); const L = g3Log(), old = (S.snaps || []).filter(x => x.g === S.gid && x.date < (S.bedFrom || '9')).map(x => ({until: addD(x.date, 1), beds: x.beds.map((b, i) => ({...b, id: S.beds.find(o => o.g === S.gid && o.name === b.name)?.id || 'sn' + i}))}));
  return [...L, ...old].filter(x => x.until > D).sort((a, b) => a.until < b.until ? -1 : 1)[0]?.beds || gBeds(YEAR());
}
// days on which the beds changed, this year and at the start of the next
function g3Changes() {
  const L = g3Log(), Y = YEAR(), seq = [...L.map(x => ({d: x.until, a: x.beds})), {d: Y + 1 + '-01-01', a: gBeds(Y)}];
  return seq.map((x, i) => { const a = x.a, b = seq[i + 1]?.a || (i === seq.length - 1 ? gBeds(Y + 1) : gBeds(Y)), k = q => [q.x, q.y, q.w, q.h].join(); return {d: x.d, add: b.filter(q => !a.some(o => o.id === q.id)).length, del: a.filter(q => !b.some(o => o.id === q.id)).length, mv: b.filter(q => a.some(o => o.id === q.id && k(o) !== k(q))).length}; }).filter(x => x.d >= Y + '-01-01' && x.add + x.del + x.mv);
}
const g3Diff = c => '畝の' + [c.add && `追加${c.add}`, c.del && `撤去${c.del}`, c.mv && `形の変更${c.mv}`].filter(Boolean).join('・');

function g3Data() {
  const D = g3D(), now = D === todayS(), G = S.garden, news = now ? mapNews() : {}, plants = [], lay = g3Beds(D), top = b => b?.kind === 'pot' ? 22 : 16; let beds = lay;
  const on = (a, L = beds) => { const x = a.x + a.w / 2, y = a.y + a.h / 2; return L.find(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h); };
  const add = (q, ar, a, x = {}) => { const g = {...g3Grow(q, D), ...x}; plants.push({id: q.id, name: nameB(q), full: q.crop, nm: q.name || '', bed: q.bed, area: a, pts: g3Row(ar, g.stage, q.k).map(([u, v]) => [a.x + u, a.y + v]), ...g}); };
  for (const p of S.plants) { const b = lay.find(b => b.id === p.bed) || bedOf(p.bed), g = bedOf(p.bed)?.g; if (!b || g !== S.gid || !p.area) continue; const pend = now && p.pend && pVis(p, YEAR()); if (D < p.planted && !pend) continue; if (D > todayS() && g3Gone(p, D)) continue; const n = news[p.id], q = {id: p.id, crop: p.crop, name: p.name, bed: p.bed, from: p.planted, k: p.k, kind: startKind(p)}; add(q, arrP(p), absA(b, p.area), pend ? {pend: true, stage: 2, scale: 1} : {marks: n && [n.job && {k: 'job', label: label(p) + '：やることがあります', html: '<b>！</b>'}, n.hv && {k: 'hv', label: label(p) + '：収穫できます', html: vegPic(p.crop)}].filter(Boolean)}); }
  for (const q of S.past || []) if (q.g === S.gid && q.from <= D && D < q.to) { const sp = spOf(q.crop) || {k: 40, j: 40}; add({id: q.id, crop: q.crop, name: q.name, bed: q.bed, from: q.from, to: q.to, k: sp.k, kind: defStyle(CM[q.crop] || CROPS[0]) === 'direct' ? 'sow' : 'plant'}, arrange(q.w, q.h, sp.k, sp.j, sp.row), {x: q.x, y: q.y, w: q.w, h: q.h}); }
  // a crop from before the noting began, on a bed that is gone: draw soil where it grew, in place of empty beds that came later
  const lost = {}; for (const p of plants) if (!on(p.area)) { const o = lost[p.bed], a = p.area; lost[p.bed] = o ? {...o, x: Math.min(o.x, a.x), y: Math.min(o.y, a.y), w: Math.max(o.x + o.w, a.x + a.w) - Math.min(o.x, a.x), h: Math.max(o.y + o.h, a.y + a.h) - Math.min(o.y, a.y)} : {id: 'was' + p.bed, name: '', kind: 'plot', ...a}; }
  const L = Object.values(lost); if (L.length) beds = [...beds.filter(b => !L.some(o => hit(fp(o), fp(b))) || plants.some(p => on(p.area, [b]))), ...L];
  for (const p of plants) p.y0 = top(on(p.area));
  const gear = gears().filter(g => g.g === S.gid && g3Up(g, D)).map(g => { const p = g.plant && plants.find(x => x.id === g.plant), b = p ? on(p.area) : g3On1(g, beds); if (!b || (g.plant && !p)) return null; return {...g, area: p ? p.area : {x: b.x, y: b.y, w: b.w, h: b.h}, y0: top(b), pts: (p ? [p] : plants.filter(x => on(x.area, [b]))).flatMap(x => x.pts)}; }).filter(Boolean);
  return {garden: {w: G.w, h: G.h}, date: parse(D), wx: g3WxOf(D).k, names: true, plants, gear, no: noOf(G).map(z => z.p), beds: beds.map(b => ({id: b.id, kind: b.kind, x: b.x, y: b.y, w: b.w, h: b.h, mulch: !!b.mulch, foot: fp(b), top: top(b), holes: holed(b) ? holeGrid(b).rows.flatMap(q => q.xs.map(x => holeGrid(b).hz ? [b.x + x, b.y + q.t] : [b.x + q.t, b.y + x])) : []}))};
}

// top left of the garden picture: which view
const g3Top = () => `<div class="g3tp"><div class="g3sg" role="group" aria-label="見取り図の見せ方"><button type="button" data-g3v="1" aria-pressed="${g3On}">立体</button><button type="button" data-g3v="0" aria-pressed="${!g3On}">真上</button></div></div>`;
const g3Go = t => { frm.querySelector('.primary span').textContent = t; };
// ---- bring back earlier beds (from 畝). Shapes come from the dated changes, and from the app's older S.snaps for the time before the noting began
const g3K = b => [b.kind, b.x, b.y, b.w, b.h].join(), g3Same = (a, b) => a.length === b.length && a.map(g3K).sort().join('|') === b.map(g3K).sort().join('|');
const g3At = (y, f) => { const o = fY; fY = y; try { return f(); } finally { fY = o; } };
function g3Shapes() {
  const L = g3Log(), out = []; let from = S.bedFrom || todayS(); for (const x of L) { if (x.until > from) out.push({from, to: addD(x.until, -1), beds: x.beds}); from = x.until > from ? x.until : from; }
  out.push({from, to: '', beds: gBeds(YEAR()).map(g3Slim)}); for (const p of out) p.names = [];
  for (const s of (S.snaps || []).filter(s => s.g === S.gid)) { const p = out.find(p => p.names && s.date >= p.from && (!p.to || s.date <= p.to) && g3Same(p.beds, s.beds)); if (p) p.names.push(s); else out.push({from: s.date, to: s.date, beds: s.beds, names: [s], one: 1}); }
  for (const p of out) { const a = {}, add = (c, n, z) => { const k = cropShort(c) === 'その他' && n || cropShort(c); a[k] = (a[k] || 0) + z; }, to = p.to || todayS(); for (const h of PAST()) if (h.g === S.gid && h.from <= to && h.to > p.from) add(h.crop, h.name, h.w * h.h); for (const q of S.plants) if (!q.pend && q.area && bedOf(q.bed)?.g === S.gid && q.planted <= to) add(q.crop, q.name, q.area.w * q.area.h); p.crops = Object.entries(a).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]); p.brief = !p.names.length && p.to && diff(p.to, p.from) < 13; p.key = p.names[0]?.date || (p.to ? addD(p.from, Math.floor(diff(p.to, p.from) / 2)) : todayS()); }
  return out.filter(p => p.beds.length).sort((a, b) => a.key < b.key ? 1 : -1);
}
const g3YMD = d => (parse(d).getFullYear() === YEAR() ? '' : parse(d).getFullYear() + '/') + md(d);
const g3Term = p => p.one ? g3YMD(p.from) + 'の畝' : p.to ? `${g3YMD(p.from)}〜${g3YMD(p.to)}の畝` : `${g3YMD(p.from)}から今の畝`;
const g3Title = p => p.names.map(s => s.memo).filter(Boolean).join('・') || (p.crops.length ? p.crops.slice(0, 2).join('・') + 'の頃' : g3Term(p));
const g3Pic = p => `<svg viewBox="0 0 ${S.garden.w} ${S.garden.h}" aria-hidden="true"><rect width="100%" height="100%" fill="var(--grass)"/>${p.beds.map(b => `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" fill="${b.kind === 'pot' ? 'var(--pot)' : 'var(--soil)'}"/>`).join('')}</svg>`;
function g3Pick() {
  const ps = g3Shapes(), now = gBeds(fY), card = (p, i) => `<div class="g3cd"><div class="g3th" data-i="${i}">${g3Pic(p)}</div><div><b>${esc(g3Title(p))}</b><small>${g3Term(p)}・${p.beds.length}か所</small><div class="g3cb">${g3Same(p.beds, now) ? '<em>今と同じ形</em>' : `<button type="button" class="primary" data-g3r="${i}">この形に戻す</button>`}<button type="button" class="ghost" data-g3l="${i}">見る</button></div></div></div>`;
  const yr = p => parse(p.key).getFullYear(), group = f => [...new Set(ps.filter(f).map(yr))].map(y => `<h4>${y}年</h4>${ps.map((p, i) => f(p) && yr(p) === y ? card(p, i) : '').join('')}`).join(''), nb = ps.filter(p => p.brief).length;
  open(`<h3>前の畝を復元<small>${fY}年の畝へ</small></h3><p class="hint" style="margin:0">畝を変えるたびに、前の形を自動で控えています。戻したい形を選ぶと、どう変わるかを確かめられます。</p><div class="g3ls">${group(p => !p.brief)}${nb ? `<details><summary>2週間より短かった形も見る（${nb}件）</summary>${group(p => p.brief)}</details>` : ''}</div>`, () => {}, () => {
    frm.querySelector('.pe-ib.primary')?.remove(); const q = (k, f) => frm.querySelectorAll(`[data-${k}]`).forEach(b => b.onclick = () => f(ps[+b.dataset[k]]));
    q('g3r', p => { dlg.close(); g3Back(p, fY); });
    q('g3l', p => { dlg.close(); mode = ''; fY = YEAR(); g3On = true; g3Day = p.key === todayS() ? null : p.key; render(); view.querySelector('.hq')?.scrollIntoView(); scrollBy(0, -56); });
    // real pictures one by one, so that the list opens at once
    const th = [...frm.querySelectorAll('.g3th')], step = () => { const e = th.shift(); if (!e || !e.isConnected || !dlg.open) return; try { const D = ps[+e.dataset.i].key, o = [g3Day, g3Wx], fy = fY; g3Day = D; g3Wx = 'sun'; fY = YEAR(); let u = ''; try { u = G3.shot(g3Data()); } finally { [g3Day, g3Wx] = o; fY = fy; } if (u) e.innerHTML = `<img src="${u}" alt="">`; else return; } catch (x) { return; } setTimeout(step, 30); }; setTimeout(step, 250);
  });
}
// what happens when shape p becomes the beds of year y: put = back now, wait = back when the crops in the way are cleared, gone = empty beds taken away
function g3Plan(p, y) {
  return g3At(y, () => { const GB = gBeds(), G = S.garden, same = GB.filter(b => p.beds.some(q => g3K(q) === g3K(b))), rest = GB.filter(b => !same.includes(b)), keep = rest.filter(b => bedLock(b) || bedLive(b).length), gone = rest.filter(b => !keep.includes(b)), put = [], wait = [], skip = [];
    for (const q of p.beds) { if (same.some(b => g3K(b) === g3K(q))) continue; const F = fp(q); if (F.x < 0 || F.y < 0 || F.x + F.w > G.w || F.y + F.h > G.h || noHit(F).length) skip.push(q); else (keep.some(k => hit(F, fp(k))) ? wait : put).push(q); }
    return {same, keep, gone, put, wait, skip}; });
}
const g3Name = (n, L) => { let r = n || '畝', i = 2; while (L.some(b => b.name === r)) r = (n || '畝') + '-' + i++; return r; };
function g3Back(p, y) {
  const c = g3Plan(p, y), G = S.garden, sw = Math.max(G.w, G.h) / 130, fs = Math.max(G.w, G.h) / 26, Y = YEAR(), names = a => a.map(b => esc(b.name)).join('、');
  const box = (b, f, st, t = '', x = '') => `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="6" fill="${f}" stroke="${st}" stroke-width="${sw}"${x}/>${t && Math.max(b.w, b.h) > fs * 4 ? `<text transform="translate(${b.x + b.w / 2} ${b.y + b.h / 2})${b.h > b.w * 1.3 ? ' rotate(90)' : ''}" y="${fs * .35}" text-anchor="middle" font-size="${fs}" font-weight="700" fill="#fff">${t}</text>` : ''}`;
  const li = (k, n, t, a) => n ? `<li><i class="${k}"></i><span><b>${t}　${n}か所</b><small>${a}</small></span></li>` : '';
  open(`<h3>${esc(g3Title(p))}<small>${g3Term(p)}</small></h3><div class="g3sg g3yr" role="group" aria-label="どの年の畝にするか">${[Y, Y + 1].map(v => `<button type="button" data-y="${v}" aria-pressed="${v === y}">${v}年の畝にする</button>`).join('')}</div>
  <svg class="g3pv" viewBox="0 0 ${G.w} ${G.h}" role="img" aria-label="戻した後の見取り図"><rect width="100%" height="100%" fill="var(--grass)"/>${c.gone.map(b => box(b, 'rgb(0 0 0/.08)', 'rgb(0 0 0/.25)')).join('')}${[...c.same, ...c.keep].map(b => box(b, '#7a5a42', '#5f4633', c.keep.includes(b) ? '野菜あり' : '')).join('')}${c.put.map(b => box(b, '#a9793f', '#f5c400', '戻す')).join('')}${c.wait.map(b => box(b, 'none', '#e0402a', '', ` stroke-dasharray="${sw * 2.6} ${sw * 1.8}"`)).join('')}</svg>
  <ul class="g3li">${li('p', c.put.length, '戻す', names(c.put))}${li('w', c.wait.length, '野菜が片付いたら戻す', names(c.wait) + '。場所が空いたら「畑」の画面でお知らせします。')}${li('k', c.same.length + c.keep.length, 'そのまま残す', c.keep.length ? '形が同じ畝と、野菜がある畝です。' : '形が同じ畝です。')}${li('g', c.gone.length, 'なくす', names(c.gone) + '（野菜がない畝です）')}${li('s', c.skip.length, '戻せない', names(c.skip) + '。畝を作れない場所にかかるか、見取り図からはみ出します。')}</ul>`,
    () => { fY = y; const n = c.put.length; mutate(n ? `${y}年の畝を${n}か所戻しました` : '野菜が片付いたら戻すことにしました', () => {
      const old = c.gone.map(b => bedOf(b.id)); // a bed of the same name stays the same bed, with a new shape
      for (const q of c.put) { const {id, ...n} = g3Slim(q), i = old.findIndex(b => b.name === n.name); if (i >= 0) { const b = bedFork(old.splice(i, 1)[0]); delete b.mulch; Object.assign(b, n); } else S.beds.push({...n, id: uid(), g: S.gid, name: g3Name(n.name, gBeds()), y0: y}); }
      for (const b of old) bedDrop(b);
      S.bedWait = [...(S.bedWait || []).filter(w => !(w.g === S.gid && w.y === y)), ...c.wait.map(q => { const {id, ...b} = g3Slim(q); return {id: uid(), g: S.gid, y, bed: b}; })]; bedSettle(); }); },
    () => { const pr = frm.querySelector('.pe-ib.primary'); if (c.put.length || c.wait.length || c.gone.length) g3Go('戻す'); else pr.remove(); frm.querySelectorAll('[data-y]').forEach(b => b.onclick = () => { if (+b.dataset.y !== y) { dlg.close(); g3Back(p, +b.dataset.y); } }); });
}
// beds waiting for the crops in their way
const g3Waits = y => (S.bedWait || []).filter(w => w.g === S.gid && w.y === y);
const g3Free = w => g3At(w.y, () => !gBeds().some(b => (bedLock(b) || bedLive(b).length) && hit(fp(w.bed), fp(b))));
const g3BedTools = () => { const W = g3Waits(fY); return `<div class="g3rb"><button type="button" class="ghost" id="g3rest">前の畝を復元</button>${gBeds().length ? '<button type="button" class="ghost danger" id="bedclear">畝を全て撤去</button>' : ''}</div>${W.length ? `<p class="g3wt"><span>野菜が片付いたら戻す畝：${W.map(w => esc(w.bed.name)).join('、')}</span><button type="button" class="ghost" id="g3wx">取りやめる</button></p>` : ''}`; };
const g3Ready = () => { const W = g3Waits(YEAR()).filter(g3Free); return W.length ? `<h2 class="hq">戻せるようになった畝</h2><div class="list">${W.map(w => `<div class="task"><div class="t"><b>${esc(w.bed.name)}</b><span>重なっていた野菜が片付きました</span></div><button type="button" class="ghost" data-g3no="${w.id}">やめる</button><button type="button" class="done" data-g3ok="${w.id}">戻す</button></div>`).join('')}</div>` : ''; };
function g3BindBeds() {
  const $ = s => view.querySelector(s), keep = f => { const y = scrollY; f(); scrollTo(0, y); }, drop = id => { S.bedWait = S.bedWait.filter(w => w.id !== id); };
  if ($('#g3gear')) $('#g3gear').onclick = () => gearForm(); view.querySelectorAll('[data-g3g]').forEach(b => b.onclick = () => gearForm(gears().find(g => g.id === b.dataset.g3g)));
  if ($('#g3rest')) $('#g3rest').onclick = g3Pick; if ($('#g3wx')) $('#g3wx').onclick = () => keep(() => mutate('取りやめました', () => { S.bedWait = S.bedWait.filter(w => !(w.g === S.gid && w.y === fY)); }));
  view.querySelectorAll('[data-g3no]').forEach(b => b.onclick = () => keep(() => mutate('戻すのをやめました', () => drop(b.dataset.g3no))));
  view.querySelectorAll('[data-g3ok]').forEach(b => b.onclick = () => keep(() => { const w = S.bedWait.find(w => w.id === b.dataset.g3ok); mutate(`「${w.bed.name}」を戻しました`, () => { for (const o of gBeds()) if (hit(fp(w.bed), fp(o))) bedDrop(o); S.beds.push({...w.bed, id: uid(), g: w.g, name: g3Name(w.bed.name, gBeds()), y0: w.y}); drop(w.id); bedSettle(); }); }));
}

// weather of the day: the app's own Open-Meteo data when it has it, else fine weather
function g3WxOf(D) { if (g3Wx !== 'auto') return {k: g3Wx}; const w = S.loc && WX.loc === locKey() && WX.days[D], k = w && (D === todayS() && new Date().getHours() < 12 ? w.am || w.pm : w.pm || w.am); return k ? {k, real: 1} : {k: 'sun', none: 1}; }

// ask for the month's weather once; draw again if it arrived
const g3Got = {};
function g3Load(D) { if (!S.loc || g3Wx !== 'auto' || g3Play) return; const k = locKey() + D.slice(0, 7); if (g3Got[k]) return; g3Got[k] = 1; const d = parse(D); loadWx(d.getFullYear(), d.getMonth()).then(() => { if (WX.days[g3D()]) g3Draw(); }); }

let g3Seen = '';
function g3Html() {
  const Y = YEAR(), n = Math.round((parse(g3D()) - parse(Y + '-01-01')) / 864e5), max = Math.round((parse(Y + 1 + '-12-31') - parse(Y + '-01-01')) / 864e5);
  const pc = d => Math.min(1, (parse(d) - parse(Y + '-01-01')) / 864e5 / max) * 100;
  return `<div class="map g3box"><div id="g3at"></div>${g3Top()}<div class="g3-c"><button type="button" data-g3z="1.5" aria-label="大きくする">＋</button><button type="button" data-g3z=".667" aria-label="小さくする">−</button><button type="button" data-g3z="0" aria-label="全体を見る">全体</button><button type="button" id="g3turn" aria-label="向きを変える。横になぞると回し続けます">${G3PIC.turn}</button></div></div>
  <div class="g3p"><div class="g3d"><button type="button" class="ghost" id="g3play" aria-label="早送り">${G3PIC.play}</button><div class="g3dd"><div class="g3dt"><span id="g3dl"></span><button type="button" id="g3now">今日に戻る</button></div><input type="range" id="g3day" min="0" max="${max}" value="${n}" aria-label="日にちを動かす"><span class="g3t" aria-hidden="true"><span>${g3Changes().map(c => `<i style="left:${pc(c.d)}%"></i>`).join('')}</span></span></div></div>
  <div class="g3n" id="g3n"></div>
  <div class="chips g3w" role="group" aria-label="天気">${Object.entries(G3WX).map(([k, t]) => `<button type="button" class="chip" data-g3w="${k}" aria-pressed="${k === g3Wx}">${t}</button>`).join('')}</div>
  <p class="hint g3h">横になぞると回り、二本指か「＋」で大きくなります。大きくしている間は、<b>回るボタンを横になぞる</b>と回ります（押すだけなら90度）。名前が重なる時は全部隠れ、大きくすると出ます。野菜を押すと栽培日記が開きます。トンネルや支柱は、上の「畝」を押してから、畝を押すと設置できます。</p></div>`;
}
const G3PIC = {turn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.6-5.9M20 3v4.5h-4.5"/></svg>', play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l12-7.5z"/></svg>', stop: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>'};
const g3Where = g => { const b = bedOf(g.bed), p = g.plant && (S.plants.find(x => x.id === g.plant) || (S.past || []).find(x => x.id === g.plant)); return (b?.name || '') + (p ? '・' + nameB(p) : '全体'); };

function g3Draw() { const at = view.querySelector('#g3at'); if (!at) return; if (G3.host.parentNode !== at) at.append(G3.host); if (!G3.set(g3Data())) { g3On = false; render(); toast('この端末では立体を表示できないため、真上からの図にしました。', false); return; }
  const D = g3D(), d = parse(D), w = g3WxOf(D), t = todayS(); g3Load(D); view.querySelector('#g3dl').innerHTML = `<b>${d.getFullYear() !== YEAR() ? d.getFullYear() + '年' : ''}${d.getMonth() + 1}月${d.getDate()}日</b> ${D === t ? '今日' : D < t ? 'この日の畑' : '予定どおり育った場合'} ・ ${G3SEA[d.getMonth()]}${w.none ? '' : '・' + G3WX[w.k]}`;
  view.querySelector('#g3now').hidden = D === t;
  const ch = g3Changes().find(c => D >= c.d && D < addD(c.d, 14));
  view.querySelector('#g3n').innerHTML = ch ? `<em>${md(ch.d)}：${g3Diff(ch)}</em>` : '<small>橙の印＝畝が変わった日</small>'; }
function g3Bind() {
  const $ = s => view.querySelector(s), keep = f => { const y = scrollY; f(); render(); scrollTo(0, y); };
  view.querySelectorAll('[data-g3v]').forEach(b => b.onclick = () => keep(() => { g3On = b.dataset.g3v === '1'; g3Stop(); }));
  if ($('#g3other')) $('#g3other').onclick = g3Swap;
  g3BindBeds();
  if (!$('#g3at')) { G3.host.remove(); g3Stop(); return; }
  g3Memo = {}; g3Draw(); if (!g3On) return;
  const vk = S.gid; if (g3Seen !== vk) { g3Seen = vk; G3.home(); }
  G3.on.tap = (t, id) => { if (t === 'plant') goCult(id); };
  G3.on.mark = (id, k) => k === 'hv' ? logForm(null, {ref: id, type: 'harvest'}) : goCult(id);
  view.querySelectorAll('[data-g3z]').forEach(b => b.onclick = () => G3.zoom(+b.dataset.g3z)); G3.dial($('#g3turn'));
  const go = n => { g3Day = addD(YEAR() + '-01-01', +n); if (g3Day === todayS()) g3Day = null; g3Draw(); };
  $('#g3day').oninput = e => { g3Stop(); go(e.target.value); }; $('#g3now').onclick = () => keep(() => { g3Stop(); g3Day = null; });
  $('#g3play').onclick = () => { if (g3Play) return g3Stop(); const r = $('#g3day'); let n = g3Day ? +r.value : 0, l = 0; if (n >= +r.max) n = 0; $('#g3play').innerHTML = G3PIC.stop; const f = t => { if (!r.isConnected) { g3Play = 0; return; } if (t - l > 60) { l = t; n += 1.5; if (n > +r.max) return g3Stop(); r.value = Math.floor(n); go(Math.floor(n)); } g3Play = requestAnimationFrame(f); }; g3Play = requestAnimationFrame(f); };
  view.querySelectorAll('[data-g3w]').forEach(b => b.onclick = () => { g3Wx = b.dataset.g3w; view.querySelectorAll('[data-g3w]').forEach(x => x.setAttribute('aria-pressed', x === b)); g3Draw(); });
}
function g3Stop() { if (g3Play) cancelAnimationFrame(g3Play); g3Play = 0; const b = view.querySelector('#g3play'); if (b) b.innerHTML = G3PIC.play; }

// ---- what is set up: managed with the beds, like the mulch
// materials for one thing: {n: name, q: amount, w: what for, o: 1 = handy but not needed}. Amounts follow the way the picture builds it
const g3M = v => v >= 100 ? +(Math.ceil(v / 10) / 10).toFixed(1) + 'm' : Math.ceil(v / 5) * 5 + 'cm';
function g3Mats(kind, a, h, pts) {
  const L = Math.max(a.w, a.h), B = Math.min(a.w, a.h), stick = '地上' + h + 'cm＋土に差す分', tie = w => ({n: '園芸用のひも（麻ひもなど）', w});
  if (kind.startsWith('tunnel')) {
    const A = 40, P = Array.from({length: A + 1}, (_, i) => [Math.sin(i / A * Math.PI) ** .8 * h, -Math.cos(i / A * Math.PI) * (B / 2 + 3)]), arc = P.slice(1).reduce((t, p, i) => t + Math.hypot(p[0] - P[i][0], p[1] - P[i][1]), 0);
    return [{n: {tunnelV: '農業用ビニール', tunnelN: '防虫ネット', tunnelF: '不織布'}[kind], q: `幅${g3M(arc)}以上 × 長さ${g3M(L + h * 1.1)}以上`, w: '裾を留める分は別に足す'}, {n: 'トンネル支柱（ダンポールなど）', q: Math.max(2, Math.round(L / 55)) + 1 + '本', w: `1本の長さは${g3M(arc)}＋土に差す分`}, {n: '固定ピン', w: '裾を土に留める'}, {n: 'パッカー（留め具）', w: 'シートを支柱に留める', o: 1}, ...(kind === 'tunnelV' ? [{n: 'マイカ線（押さえひも）', w: '風でめくれないよう上から押さえる', o: 1}] : [])]; }
  if (kind === 'poles') return [{n: '支柱', q: (pts || Math.max(1, Math.round(L / 50))) + '本', w: stick}, tie('茎を支柱に結ぶ')];
  if (kind === 'gassho') return [{n: '支柱', q: 2 * (Math.max(2, Math.round(L / 50)) + 1) + '本', w: stick + '。2本ずつ交差させる'}, {n: '横に渡す支柱', q: '長さ' + g3M(L + 12) + '分', w: '交差した所に載せる'}, tie('交差した所と茎を結ぶ')];
  if (kind === 'trellis') return [{n: 'きゅうりネット', q: `高さ${g3M(h)} × 長さ${g3M(L)}`, w: 'つるを登らせる'}, {n: '支柱', q: Math.max(1, Math.round(L / 120)) + 1 + '本', w: stick}, {n: '横に渡す支柱', q: '長さ' + g3M(L) + '分', w: 'ネットの上を吊る'}, tie('ネットを支柱に留める')];
  return [{n: '防鳥ネット', q: `${g3M(B + 10 + 2 * h)} × ${g3M(L + 10 + 2 * h)}以上`, w: '上と四方をおおう'}, {n: '支柱', q: '4本', w: stick + '。四隅に立てる'}, {n: '固定ピン', w: '裾を土に留める'}, tie('ネットを支柱に留める')];
}
const g3MulchMats = (m, w, h) => [{n: m.t === 'hole' ? `穴あきマルチ（${m.n}条・株間${m.k}cm・条間${m.j}cm${m.zz ? '・千鳥' : ''}）` : 'マルチ（穴なし）', q: `幅${g3M(Math.min(w, h) + 2 * SLOPE)}以上 × 長さ${g3M(Math.max(w, h) + 2 * SLOPE)}以上`, w: '裾を土に埋める分は別に足す'}, {n: 'マルチ押さえ（固定ピン）', w: '風でめくれないよう留める'}, ...(m.t === 'hole' ? [] : [{n: '穴あけ器', w: '植える所に穴をあける', o: 1}])];
// the right side of each row is left free for a shop button later
const g3MatHtml = L => `<b>必要な資材</b><ul>${L.map(x => `<li><span>${x.n}${x.o ? '<i>あると便利</i>' : ''}${x.q ? `<em>${x.q}</em>` : ''}${x.w ? `<small>${x.w}</small>` : ''}</span></li>`).join('')}</ul><p class="hint">数と大きさは、図の組み方で計算した目安です。</p>`;
const g3Close = f => { dlg.addEventListener('close', f, {once: true}); };
const g3GRow = (g, where) => `<button type="button" data-g3g="${g.id}"><span>${GEAR[g.kind][0]}</span><small>${esc(where)}${g.wu ? md(g.from) + 'に設置する予定' : md(g.from) + 'から'}${g.wd ? '、' + md(g.to) + 'に片付ける予定' : ''}</small></button>`;
// what stands in the year on show and is not taken down yet
const g3Live = () => gears().filter(g => g.g === S.gid && (!g.to || g.to > todayS() || g.wd) && (g.wu || g.from <= fY + '-12-31') && g3On1(g, gBeds()));
const g3GearList = () => { if (fY < YEAR() || !gBeds().length) return ''; const gs = g3Live(); return `<div class="g3g"><b>設置しているもの</b>${gs.length ? gs.map(g => g3GRow(g, g3Where(g) + ' ・ ')).join('') : '<p class="hint" style="margin:0">まだありません。</p>'}<button type="button" class="g3ad" id="g3gear">＋ トンネル・支柱・ネットを設置</button></div>`; };
// the same things on the plan seen from above: on the view, the bed tools and the planting tools. This year = as it stands today; what is only planned is dashed in the bed tools
function g3Flat(G, beds, o, fs, sw) {
  if (G !== S.garden || o.dark || o.faint || o.smallLab || o.mode === 'no' || fY < YEAR()) return '';
  const now = fY === YEAR(), t = todayS(), u = Math.max(G.w, G.h) / 400;
  const seen = new Set(), out = gears().filter(g => g.g === S.gid).map(g => {
    const up = now ? g3Up(g, t) : g.from <= fY + '-12-31' && (!g.to || g.to >= fY + '-01-01'), plan = now && g.wu; if (!up && !(plan && o.mode === 'beds')) return '';
    const p = g.plant && S.plants.find(x => x.id === g.plant && x.area && pVis(x)), b = p ? beds.find(b => b.id === p.bed) : g3On1(g, beds); if (!b || !b.id || (g.plant && !p)) return ''; seen.add(b);
    const a = p ? absA(b, p.area) : b, hz = a.w >= a.h, L = hz ? a.w : a.h, B = hz ? a.h : a.w, x0 = -L / 2, y0 = -B / 2, k = g.kind, P = '#2f7a48';
    const ln = (d, c, w, x = '') => `<path d="${d}" fill="none" stroke="rgb(0 0 0/.35)" stroke-width="${w + u * 1.2}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"${x}/>`, dot = (x, y, r = u * 2.6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${P}" stroke="#fff" stroke-width="${r * .3}"/>`, across = (n, f) => Array.from({length: n + 1}, (_, i) => f(x0 + L * i / n)).join('');
    let h = '';
    if (k.startsWith('tunnel')) { const c = {tunnelV: '#eaf6ff', tunnelN: '#bfe6d2', tunnelF: '#ffffff'}[k]; h = `<rect x="${x0 - u * 2}" y="${y0 - u * 2}" width="${L + u * 4}" height="${B + u * 4}" rx="${u * 5}" fill="${c}" fill-opacity="${k === 'tunnelF' ? .5 : .32}" stroke="${c}" stroke-width="${u * 1.6}"/>` + ln(across(Math.max(2, Math.round(L / 55)), x => `M${x} ${y0 - u * 2}V${-y0 + u * 2}`), c, u * 1.5); }
    else if (k === 'poles') { const q = (p ? [p] : S.plants.filter(x => x.bed === b.id && x.area && pVis(x))).flatMap(x => { const A = absA(b, x.area); return g3Row(arrP(x), 3, x.k).map(([m, n]) => [A.x + m, A.y + n]); }), near = q.length > 1 ? Math.min(...q.slice(1, 60).map(([x, y]) => Math.hypot(x - q[0][0], y - q[0][1]))) : 99, R = Math.min(u * 2.6, near * .2); return `<g pointer-events="none" data-flat="${g.id}"${up ? '' : ' opacity=".55"'}>${q.length ? q.map(([x, y]) => dot(x, y, R)).join('') : `<g transform="translate(${a.x + a.w / 2} ${a.y + a.h / 2})${hz ? '' : ' rotate(90)'}">${Array.from({length: Math.max(1, Math.round(L / 50))}, (_, i, n = Math.max(1, Math.round(L / 50))) => dot(x0 + L * (i + .5) / n, 0)).join('')}</g>`}</g>`; }
    else if (k === 'gassho') { const n = Math.max(2, Math.round(L / 50)); const X = Array.from({length: n + 1}, (_, i) => x0 + 5 + (L - 10) * i / n); h = `<path d="${X.map(x => `M${x} ${-B * .4}V${B * .4}`).join('')}M${x0} 0H${-x0}" fill="none" stroke="${P}" stroke-opacity=".55" stroke-width="${u * 1.3}"/>` + X.map(x => dot(x, -B * .4) + dot(x, B * .4)).join(''); }
    else if (k === 'trellis') { const n = Math.max(1, Math.round(L / 120)), z = u * 3, Y = B * .3, m = Math.max(4, Math.round(L / (z * 2))); h = ln('M' + Array.from({length: m + 1}, (_, i) => `${x0 + L * i / m} ${Y + (i % 2 ? z : -z)}`).join('L') + 'M' + Array.from({length: m + 1}, (_, i) => `${x0 + L * i / m} ${Y + (i % 2 ? -z : z)}`).join('L'), '#d7f0dc', u * .9) + across(n, x => dot(x, Y)); }
    else { const X = x0 - u * 3, Y = y0 - u * 3, st = Math.max(14, u * 9); let d = ''; for (let x = X; x <= -X; x += st) d += `M${x} ${Y}V${-Y}`; for (let y = Y; y <= -Y; y += st) d += `M${X} ${y}H${-X}`; h = `<path d="${d}" stroke="#fff" stroke-opacity=".55" stroke-width="${u * .7}"/>` + ln(`M${X} ${Y}H${-X}V${-Y}H${X}z`, '#eef3e6', u * 1.3) + [[X, Y], [-X, Y], [X, -Y], [-X, -Y]].map(q => dot(...q)).join(''); }
    return `<g pointer-events="none" data-flat="${g.id}"${up ? '' : ` opacity=".55" stroke-dasharray="${u * 5} ${u * 4}"`} transform="translate(${a.x + a.w / 2} ${a.y + a.h / 2})${hz ? '' : ' rotate(90)'}">${h}</g>`; }).join('');
  // the red dots for resizing stay on top
  return out + (o.mode === 'beds' ? [...seen].filter(b => !bedLock(b)).map(b => `<circle data-h="${b.id}" cx="${b.x + b.w}" cy="${b.y + b.h}" r="${fs * .45}" fill="var(--tomato)" stroke="#fff" stroke-width="${sw * 2}"/>`).join('') : '');
}
// inside the bed screen: materials for the mulch, and the things set up on this bed. Unsaved entries are kept while the other screen is open
function g3BedForm(b) {
  const el = (id, cls) => { const e = document.createElement('div'); e.id = id; e.className = cls; return e; }, F = n => frm.elements[n], mw = frm.querySelector('#b-mw');
  if (mw) { const m = el('b-mm', 'g3m'), up = () => { const mu = mulchOf(Object.fromEntries(new FormData(frm))); m.hidden = !mu; if (mu) m.innerHTML = g3MatHtml(g3MulchMats(mu, +F('w').value || 20, +F('h').value || 20)); }; mw.append(m); up(); for (const n of ['kind', 'w', 'h', 'mt', 'mn', 'mk', 'mj', 'mz']) F(n).addEventListener('input', up); }
  const box = el('b-gear', 'g3g'), at = mw || frm.querySelector('#b-sl'); at.after(box);
  if (!b) { box.innerHTML = '<p class="hint" style="margin:0">トンネル・支柱・ネットは、追加したあとにこの畝を押すと設置できます。</p>'; return; }
  const gs = g3Live().filter(g => g3On1(g, gBeds())?.id === b.id);
  box.innerHTML = `<b>設置物</b>${gs.map(g => g3GRow(g, g.plant ? g3Where({...g, bed: ''}).slice(1) + ' ・ ' : '')).join('')}<button type="button" class="g3ad" id="b-ga">＋ トンネル・支柱・ネットを設置</button>`;
  const read = () => JSON.stringify([...new FormData(frm)].filter(([k]) => k !== 'at')), first = read();
  const go = g => { const v = [...new FormData(frm)], mz = F('mz')?.checked, dirty = read() !== first, was = JSON.stringify(gears());
    g3Close(() => { gearForm(g, b.id); g3Close(() => { const now = () => g3On1({bed: b.id}, gBeds()), B = now(); if (!B) return; bedForm(B); for (const [k, x] of v) if (F(k) && k !== 'mz') F(k).value = x; if (F('mz')) F('mz').checked = mz; F('kind').onchange(); mw && F('mt').dispatchEvent(new Event('input', {bubbles: true})); const here = () => frm.querySelector('#b-gear')?.scrollIntoView({block: 'center'});
      // the thing was saved: save the bed's own changes (mulch and so on) with it, as one step to undo
      if (dirty && JSON.stringify(gears()) !== was) { const u = undoSnap, y = scrollY; frm.onsubmit({preventDefault() {}}); if (dlg.open) return; undoSnap = u; scrollTo(0, y); g3Close(() => { bedForm(now()); here(); toast('畝の変更と設置物を保存しました'); }); return; }
      here(); }); }); dlg.close(); };
  frm.querySelector('#b-ga').onclick = () => go(); box.querySelectorAll('[data-g3g]').forEach(e => e.onclick = () => go(gears().find(g => g.id === e.dataset.g3g)));
}
// a crop pressed in the bed tools opens "take this part away"; from there the bed itself can be opened too
function g3CutForm(b) { const e = document.createElement('button'); e.type = 'button'; e.className = 'ghost'; e.id = 'g3bed'; e.textContent = 'この畝の設定・設置物を開く'; e.style.width = '100%'; frm.querySelector('.pe-hd').after(e); e.onclick = () => { g3Close(() => bedForm(bedOf(b.id))); dlg.close(); }; }
function gearForm(g, bed) {
  const isNew = !g, beds = gBeds(); if (!beds.length) return toast('先に畝やプランターを追加してください', false); g = g ? {...g, bed: g3On1(g, beds)?.id || g.bed} : {kind: 'tunnelN', bed: bed || beds[0].id, plant: '', h: 60, from: fY > YEAR() ? fY + '-01-01' : todayS(), to: ''};
  const val = x => x.bed + '|' + (x.plant || ''), ps = b => S.plants.filter(p => p.bed === b.id && p.area && (pVis(p) || p.id === g.plant)), has = beds.some(b => b.id === g.bed && (!g.plant || ps(b).some(p => p.id === g.plant))); // the place it has now always stays among the choices
  open(`<h3>${isNew ? '設置する' : '設置しているもの'}</h3><label>場所<select name="at">${has ? '' : `<option value="${val(g)}" selected>${esc(g3Where(g) || '今の場所')}</option>`}${beds.map(b => `<optgroup label="${esc(b.name)}"><option value="${b.id}|"${val(g) === b.id + '|' ? ' selected' : ''}>${esc(b.name)}の全体</option>${ps(b).map(p => `<option value="${b.id}|${p.id}"${val(g) === b.id + '|' + p.id ? ' selected' : ''}>${esc(b.name)}の${esc(nameB(p))}の所だけ</option>`).join('')}</optgroup>`).join('')}</select></label>
  <div class="gk">${Object.entries(GEAR).map(([k, [n, , s]]) => `<label><input type="radio" name="kind" value="${k}"${k === g.kind ? ' checked' : ''}><b>${n}</b><small>${s}</small></label>`).join('')}</div>
  <label>高さ（cm）<input name="h" type="number" inputmode="numeric" min="20" max="300" step="5" value="${g.h}" required></label><div class="g3m" id="gm"></div>
  <div class="two"><label>設置する日<input name="from" type="date" value="${g.from}" required></label><label>片付ける日<input name="to" type="date" value="${g.to || ''}"></label></div><p class="hint" style="margin:0">先の日付にすると、その日の予定に出ます。片付ける日が決まっていなければ空欄にします。</p>${g.wu && g.from <= todayS() || g.wd && g.to <= todayS() ? '<p class="hint" style="margin:0">まだ「済」になっていない予定があります。終わっていれば「今日やること」の「済」を押すか、実際の日付に直してください。</p>' : ''}<div class="warn" id="gw"></div>${isNew ? '' : TB('g3del', 'trash', '削除', ' danger')}`,
    fd => { const v = Object.fromEntries(fd), [b, p] = v.at.split('|'); if (v.to && v.to < v.from) { frm.querySelector('#gw').textContent = '片付ける日が、設置する日より前になっています。'; return false; } const o = {id: g.id || uid(), g: g.g || S.gid, bed: b, plant: p, ...(g.wu && v.from === g.from ? {wu: 1} : {}), ...(g.wd && v.to === g.to ? {wd: 1} : {}), kind: v.kind, h: Math.min(300, Math.max(20, +v.h || 60)), from: v.from, to: v.to}, y = scrollY; mutate(GEAR[v.kind][0] + (!isNew ? 'を直しました' : v.from > todayS() ? 'の設置を予定に入れました' : 'を設置しました'), () => { S.gear = [...gears().filter(x => x.id !== o.id), o]; }); scrollTo(0, y); },
    () => { const F = frm.elements, D = g3Data().plants, mats = () => { const [b, p] = F.at.value.split('|'), B = bedOf(b), q = p && (S.plants.find(x => x.id === p)?.area || (S.past || []).find(x => x.id === p)), ids = p || !B ? [p] : ps(B).map(x => x.id); frm.querySelector('#gm').innerHTML = g3MatHtml(g3Mats(F.kind.value, q || B || {w: 100, h: 60}, Math.min(300, Math.max(20, +F.h.value || 60)), D.filter(x => ids.includes(x.id)).reduce((n, x) => n + x.pts.length, 0))); };
      frm.querySelectorAll('[name=kind]').forEach(r => r.onchange = () => { F.h.value = GEAR[r.value][1]; mats(); }); F.at.onchange = F.h.oninput = mats; mats();
      if (!isNew) frm.querySelector('#g3del').onclick = () => { const y = scrollY; mutate('設置の記録を削除しました', () => { S.gear = gears().filter(x => x.id !== g.id); }); scrollTo(0, y); dlg.close(); }; });
}

// ---- picture book (kept, but no button opens it now: its place is not decided yet): the six stages of every vegetable, turned by finger
let zooR = null;
function zooForm() {
  const names = [...new Set(CROPS.map(c => c.b))].filter(n => PLANTS[n]); let cur = names.find(n => n === 'トマト') || names[0], yaw = 40, big = -1;
  open(`<h3>野菜の生長図鑑</h3><label>野菜<select id="zs">${names.map(n => `<option${n === cur ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label><div class="zoo" id="zoo"></div><div class="zb"><button type="button" class="ghost" id="zp">前の野菜</button><button type="button" class="ghost" id="zn">次の野菜</button></div><p class="hint">指で左右になぞると回ります。1つを押すと大きく表示します。大きさは段階ごとに枠に合わせています。</p>`, () => true, () => {
    const box = frm.querySelector('#zoo'), T = THREE; frm.querySelector('.pe-ib.primary')?.remove(); try { zooR ||= new T.WebGLRenderer({antialias: true}); } catch (e) { box.textContent = 'この端末では表示できません。'; return; }
    const cv = zooR.domElement, mat = new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide}); zooR.setPixelRatio(Math.min(2, devicePixelRatio)); zooR.shadowMap.enabled = true; let sc = [];
    const build = () => { sc.forEach(x => x.g.dispose()); sc = PLANTS[cur].names.map((_, s) => { const k = buildPlant(cur, s), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(k.pos, 3)); g.setAttribute('normal', new T.BufferAttribute(k.nor, 3)); g.setAttribute('color', new T.BufferAttribute(k.col, 3)); g.setIndex(new T.BufferAttribute(k.idx, 1)); g.computeBoundingBox(); const b = g.boundingBox, z = Math.max(b.max.x - b.min.x, b.max.z - b.min.z, b.max.y * 1.05, 6) * .66, S3 = new T.Scene(); S3.background = new T.Color('#e4ecd6'); const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; const gr = new T.Mesh(new T.CircleGeometry(z * 1.02, 32), new T.MeshLambertMaterial({color: '#8a6446'})); gr.rotation.x = -Math.PI / 2; gr.position.y = -.02; gr.receiveShadow = true; const d = new T.DirectionalLight('#fff2d8', 2.4); d.position.set(z * 1.2, z * 2.6, z * .6); d.castShadow = true; Object.assign(d.shadow.camera, {left: -z * 1.5, right: z * 1.5, top: z * 1.5, bottom: -z * 1.5, far: z * 8}); d.shadow.bias = -.002; S3.add(m, gr, d, new T.HemisphereLight('#fff', '#a89878', 1.9)); return {S3, m, z, cy: b.max.y * .42, g}; }); };
    const paint = () => { const W = box.clientWidth, c = big < 0 ? 3 : 1, r = big < 0 ? 2 : 1, w = W / c, h = big < 0 ? w * 1.12 : Math.min(W, 380), H = h * r; zooR.setSize(W, H); zooR.setScissorTest(true); box.querySelectorAll('span').forEach(e => e.remove()); sc.forEach((x, s) => { if (big >= 0 && s !== big) return; const i = big < 0 ? s % 3 : 0, j = big < 0 ? Math.floor(s / 3) : 0, cam = new T.OrthographicCamera(-x.z * w / h, x.z * w / h, x.z, -x.z, -2000, 4000); cam.position.set(100, 82 + x.cy, 100); cam.lookAt(0, x.cy, 0); x.m.rotation.y = yaw * Math.PI / 180; zooR.setViewport(i * w, H - (j + 1) * h, w, h); zooR.setScissor(i * w, H - (j + 1) * h, w, h); zooR.render(x.S3, cam); const e = document.createElement('span'); e.textContent = PLANTS[cur].names[s]; e.style.cssText = `left:${i * w + 6}px;top:${j * h + 4}px`; box.append(e); }); };
    box.append(cv); build(); requestAnimationFrame(paint); let p = null;
    cv.style.touchAction = 'pan-y'; cv.onpointerdown = e => { p = {x: e.clientX, x0: e.clientX}; cv.setPointerCapture(e.pointerId); }; cv.onpointermove = e => { if (p) { yaw += (e.clientX - p.x) * .7; p.x = e.clientX; paint(); } }; cv.onpointercancel = () => { p = null; }; cv.onpointerup = e => { if (p && Math.abs(e.clientX - p.x0) < 6) { const r = cv.getBoundingClientRect(); big = big >= 0 ? -1 : Math.floor((e.clientX - r.left) / r.width * 3) + 3 * Math.floor((e.clientY - r.top) / r.height * 2); paint(); } p = null; };
    const sel = frm.querySelector('#zs'), pick = n => { cur = n; sel.value = n; build(); paint(); }; sel.onchange = () => pick(sel.value); const st = d => pick(names[(names.indexOf(cur) + d + names.length) % names.length]); frm.querySelector('#zp').onclick = () => st(-1); frm.querySelector('#zn').onclick = () => st(1);
  });
}
// a few things already set up in the sample, so there is something to see
function g3Sample() { if (S.gear || !S.sample) return; const P = n => S.plants.find(p => CM[p.crop]?.b === n), Y = YEAR(), out = [], put = (n, kind, from) => { const p = P(n); if (p) out.push({id: uid(), g: bedOf(p.bed).g, bed: p.bed, plant: p.id, kind, h: GEAR[kind][1], from, to: ''}); }; put('キャベツ', 'tunnelN', Y + '-11-05'); put('ソラマメ', 'tunnelF', Y + '-12-10'); put('ブロッコリー', 'bird', Y + '-11-20');
  for (const q of S.past || []) { const b = CM[q.crop]?.b, k = {トマト: 'poles', ミニトマト: 'poles', キュウリ: 'trellis', ゴーヤ: 'trellis', エンドウ: 'trellis', インゲン: 'gassho', ナス: 'poles'}[b]; if (k && q.from >= Y - 1 + '-10-01'&& q.to >= Y + '-01-01') out.push({id: uid(), g: q.g, bed: q.bed, plant: q.id, kind: k, h: GEAR[k][1], from: addD(q.from, 10), to: q.to}); }
  S.gear = out; }

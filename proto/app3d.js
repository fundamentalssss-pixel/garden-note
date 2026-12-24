// Connects the app (index.html) to the 3D garden (garden3d.js). build.py puts it inside the app's own script, so it can see the app's functions.
let g3On = true, g3Day = null, g3Wx = 'auto', g3Names = true, g3Play = 0;
const GEAR = {tunnelV: ['トンネル（ビニール）', 60, '寒さよけ'], tunnelN: ['トンネル（防虫ネット）', 60, '虫よけ'], tunnelF: ['トンネル（不織布）', 50, '寒さ・霜よけ'], poles: ['まっすぐな支柱', 180, '1株に1本'], gassho: ['合掌の支柱', 180, '2列を上で交差'], trellis: ['つるもの用ネット', 180, '支柱2本以上に張る'], bird: ['鳥よけネット', 100, '畝をおおう']};
const G3WX = {auto: '自動', sun: '晴れ', cloud: 'くもり', rain: '雨', snow: '雪'}, G3SEA = ['冬', '冬', '春', '春', '春', '夏', '夏', '夏', '秋', '秋', '秋', '冬'];
const g3Use = () => g3On && !mode && fY === YEAR();
const g3D = () => g3Day || todayS();
const gears = () => S.gear || [];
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
  if (!S || !S.beds || !S.bedY) return; const Y = YEAR(), t = todayS(), m = {}; for (const g of S.gardens) m[g.id] = yBeds(Y).filter(b => b.g === g.id).map(g3Slim).sort((a, b) => a.id < b.id ? -1 : 1);
  S.bedFrom ||= t; const old = S.bedNow; if (old && old.y === Y) for (const g in m) { const was = old.m[g], J = JSON.stringify; if (!was || J(was) === J(m[g])) continue; const L = S.bedLog ||= [], e = L.find(x => x.g === g && x.until === t); if (!e) L.push({g, until: t, beds: was}); else if (J(e.beds) === J(m[g])) S.bedLog = L.filter(x => x !== e); }
  S.bedNow = {y: Y, m};
}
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
  const gear = gears().filter(g => g.g === S.gid && g.from <= D && (!g.to || D < g.to)).map(g => { const p = g.plant && plants.find(x => x.id === g.plant), b = p ? on(p.area) : beds.find(b => b.id === g.bed); if (!b || (g.plant && !p)) return null; return {...g, area: p ? p.area : {x: b.x, y: b.y, w: b.w, h: b.h}, y0: top(b), pts: (p ? [p] : plants.filter(x => on(x.area, [b]))).flatMap(x => x.pts)}; }).filter(Boolean);
  return {garden: {w: G.w, h: G.h}, date: parse(D), wx: g3WxOf(D).k, names: g3Names, plants, gear, no: noOf(G).map(z => z.p), beds: beds.map(b => ({id: b.id, kind: b.kind, x: b.x, y: b.y, w: b.w, h: b.h, mulch: !!b.mulch, foot: fp(b), top: top(b), holes: holed(b) ? holeGrid(b).rows.flatMap(q => q.xs.map(x => holeGrid(b).hz ? [b.x + x, b.y + q.t] : [b.x + q.t, b.y + x])) : []}))};
}

// ---- bookmarks: the app's own S.snaps, so they are the same ones as in the view from above
const g3Snaps = () => snapsOf(YEAR());
const g3SnapOf = (D, d = g3Data()) => ({g: S.gid, date: D, w: S.garden.w, h: S.garden.h, beds: g3Beds(D).map(b => { const {id, ...x} = g3Slim(b); return x; }), items: d.plants.map(p => ({crop: p.full, name: p.nm, pend: !!p.pend, ...p.area}))});
const g3SnapBar = () => `<div class="g3k" role="group" aria-label="しおり"><button type="button" class="chip" id="g3keep" aria-label="この時点をしおりに残す">＋ しおり</button>${g3Snaps().map(x => `<button type="button" class="chip" data-g3s="${x.id}"><b>${md(x.date)}</b>${x.memo ? ' ' + esc(x.memo) : ''}</button>`).join('')}</div>`;
function g3Keep() {
  const D = g3D(); if (D > todayS()) return toast('先の日にちは残せません。今日か、それより前の日にちにしてください。', false); if (g3Snaps().length >= SNAP_MAX) return toast(`しおりは${SNAP_MAX}枚までです。いらないものを開いて削除してください。`, false);
  open(`<h3>この時点を残す<small>${md(D)}</small></h3><p class="hint" style="margin:0">${D === todayS() ? '今' : 'この日'}の「${esc(S.garden.name)}」の畝と作付けをしおりに残します。「真上から」の図の◯にも出ます。</p><label>メモ（任意）<input name="memo" maxlength="30" placeholder="例：春の植え付け後"></label>`, fd => { const memo = String(fd.get('memo') || '').trim(), y = scrollY; mutate('しおりを残しました', () => { (S.snaps ||= []).push({id: uid(), memo, ...g3SnapOf(D)}); }); scrollTo(0, y); });
}

// weather of the day: the app's own Open-Meteo data when it has it, else fine weather
function g3WxOf(D) { if (g3Wx !== 'auto') return {k: g3Wx}; const w = S.loc && WX.loc === locKey() && WX.days[D], k = w && (D === todayS() && new Date().getHours() < 12 ? w.am || w.pm : w.pm || w.am); return k ? {k, real: 1} : {k: 'sun', none: 1}; }

// ask for the month's weather once; draw again if it arrived
const g3Got = {};
function g3Load(D) { if (!S.loc || g3Wx !== 'auto' || g3Play) return; const k = locKey() + D.slice(0, 7); if (g3Got[k]) return; g3Got[k] = 1; const d = parse(D); loadWx(d.getFullYear(), d.getMonth()).then(() => { if (WX.days[g3D()]) g3Draw(); }); }

let g3Seen = '';
function g3Html() {
  const Y = YEAR(), n = Math.round((parse(g3D()) - parse(Y + '-01-01')) / 864e5), max = Math.round((parse(Y + 1 + '-12-31') - parse(Y + '-01-01')) / 864e5), gs = gears().filter(g => g.g === S.gid && !g.to);
  const pc = d => Math.min(1, (parse(d) - parse(Y + '-01-01')) / 864e5 / max) * 100;
  return `${g3SnapBar()}<div class="map g3box"><div id="g3at"></div><div class="g3-c"><button type="button" data-g3z="1.5" aria-label="大きくする">＋</button><button type="button" data-g3z=".667" aria-label="小さくする">−</button><button type="button" data-g3z="0" aria-label="全体を見る">全体</button><button type="button" id="g3turn" aria-label="向きを変える">${G3PIC.turn}</button></div></div>
  <div class="g3p"><div class="g3d"><button type="button" class="ghost" id="g3play" aria-label="早送り">${G3PIC.play}</button><label><span id="g3dl"></span><input type="range" id="g3day" min="0" max="${max}" value="${n}" aria-label="日にちを動かす"><span class="g3t" aria-hidden="true"><span>${g3Changes().map(c => `<i style="left:${pc(c.d)}%"></i>`).join('')}${g3Snaps().map(x => `<i class="s" style="left:${pc(x.date)}%"></i>`).join('')}</span></span></label><button type="button" class="ghost" id="g3now">今日</button></div>
  <div class="g3n" id="g3n"></div>
  <div class="chips g3w" role="group" aria-label="天気">${Object.entries(G3WX).map(([k, t]) => `<button type="button" class="chip" data-g3w="${k}" aria-pressed="${k === g3Wx}">${t}</button>`).join('')}</div>
  <p class="hint g3h">横になぞると回り、二本指か「＋」で大きくなります。名前が重なる時は全部隠れ、大きくすると出ます。野菜を押すと栽培日記、空いた畝を押すと設置の画面が開きます。</p>
  <div class="g3b"><button type="button" class="ghost" id="g3gear">＋ 設置する</button><button type="button" class="ghost" id="g3zoo">生長図鑑</button><button type="button" class="ghost" id="g3nm" aria-pressed="${g3Names}">名前${g3Names ? 'を消す' : 'を出す'}</button></div>
  ${gs.length ? `<div class="g3g"><b>設置しているもの</b>${gs.map(g => `<button type="button" data-g3g="${g.id}"><span>${GEAR[g.kind][0]}</span><small>${esc(g3Where(g))} ・ ${md(g.from)}から</small></button>`).join('')}</div>` : ''}</div>`;
}
const G3PIC = {turn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.6-5.9M20 3v4.5h-4.5"/></svg>', play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l12-7.5z"/></svg>', stop: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>'};
const g3Where = g => { const b = bedOf(g.bed), p = g.plant && S.plants.find(x => x.id === g.plant); return (b?.name || '') + (p ? '・' + nameB(p) : '全体'); };
const g3Sw = () => `<div class="chips g3s" role="group" aria-label="見取り図の見せ方"><button type="button" class="chip" data-g3v="1" aria-pressed="${g3On}">立体</button><button type="button" class="chip" data-g3v="0" aria-pressed="${!g3On}">真上から</button></div>`;

function g3Draw() { const at = view.querySelector('#g3at'); if (!at) return; if (G3.host.parentNode !== at) at.append(G3.host); if (!G3.set(g3Data())) { g3On = false; render(); toast('この端末では立体を表示できないため、真上からの図にしました。', false); return; }
  const D = g3D(), d = parse(D), w = g3WxOf(D), t = todayS(); g3Load(D); view.querySelector('#g3dl').innerHTML = `<b>${d.getFullYear() !== YEAR() ? d.getFullYear() + '年' : ''}${d.getMonth() + 1}月${d.getDate()}日</b> ${D === t ? '今日' : D < t ? 'この日の畑' : '予定どおり育った場合'} ・ ${G3SEA[d.getMonth()]}${w.none ? '' : '・' + G3WX[w.k]}`;
  const sn = g3Snaps().find(x => x.date === D), ch = g3Changes().find(c => D >= c.d && D < addD(c.d, 14)); view.querySelectorAll('[data-g3s]').forEach(b => b.setAttribute('aria-pressed', b.dataset.g3s === sn?.id));
  const N = view.querySelector('#g3n'); N.innerHTML = sn ? `しおり「${esc(sn.memo || md(sn.date))}」<button type="button" class="ghost" id="g3sv">真上の図・削除</button>` : ch ? `<em>${md(ch.d)}：${g3Diff(ch)}</em>` : '<small>橙の印＝畝が変わった日、緑の印＝しおり</small>'; if (sn) N.querySelector('#g3sv').onclick = () => snapView(sn.id); }
function g3Bind() {
  const $ = s => view.querySelector(s), keep = f => { const y = scrollY; f(); render(); scrollTo(0, y); };
  view.querySelectorAll('[data-g3v]').forEach(b => b.onclick = () => keep(() => { g3On = b.dataset.g3v === '1'; g3Stop(); }));
  if ($('#g3other')) $('#g3other').onclick = g3Swap;
  if (!$('#g3at')) { G3.host.remove(); g3Stop(); return; }
  g3Memo = {}; g3Draw(); if (!g3On) return;
  const vk = S.gid; if (g3Seen !== vk) { g3Seen = vk; G3.home(); }
  G3.on.tap = (t, id) => { if (t === 'bed' && !gBeds(YEAR()).some(b => b.id === id)) { const b = g3Beds(g3D()).find(b => b.id === id); toast(b ? `「${b.name}」は、今はない畝です。` : '今はない畝です。', false); return; } if (t === 'plant') goCult(id); else gearForm(null, id); };
  G3.on.mark = (id, k) => k === 'hv' ? logForm(null, {ref: id, type: 'harvest'}) : goCult(id);
  view.querySelectorAll('[data-g3z]').forEach(b => b.onclick = () => G3.zoom(+b.dataset.g3z)); $('#g3turn').onclick = () => G3.turn();
  const go = n => { g3Day = addD(YEAR() + '-01-01', +n); if (g3Day === todayS()) g3Day = null; g3Draw(); };
  $('#g3day').oninput = e => { g3Stop(); go(e.target.value); }; $('#g3now').onclick = () => keep(() => { g3Stop(); g3Day = null; });
  $('#g3play').onclick = () => { if (g3Play) return g3Stop(); const r = $('#g3day'); let n = g3Day ? +r.value : 0, l = 0; if (n >= +r.max) n = 0; $('#g3play').innerHTML = G3PIC.stop; const f = t => { if (!r.isConnected) { g3Play = 0; return; } if (t - l > 60) { l = t; n += 1.5; if (n > +r.max) return g3Stop(); r.value = Math.floor(n); go(Math.floor(n)); } g3Play = requestAnimationFrame(f); }; g3Play = requestAnimationFrame(f); };
  view.querySelectorAll('[data-g3w]').forEach(b => b.onclick = () => { g3Wx = b.dataset.g3w; view.querySelectorAll('[data-g3w]').forEach(x => x.setAttribute('aria-pressed', x === b)); g3Draw(); });
  $('#g3keep').onclick = () => { g3Stop(); g3Keep(); }; view.querySelectorAll('[data-g3s]').forEach(b => b.onclick = () => { g3Stop(); const x = g3Snaps().find(x => x.id === b.dataset.g3s); g3Day = x.date === todayS() ? null : x.date; $('#g3day').value = Math.round((parse(x.date) - parse(YEAR() + '-01-01')) / 864e5); g3Draw(); });
  $('#g3gear').onclick = () => gearForm(); $('#g3zoo').onclick = () => zooForm(); $('#g3nm').onclick = () => keep(() => { g3Names = !g3Names; });
  view.querySelectorAll('[data-g3g]').forEach(b => b.onclick = () => gearForm(gears().find(g => g.id === b.dataset.g3g)));
}
function g3Stop() { if (g3Play) cancelAnimationFrame(g3Play); g3Play = 0; const b = view.querySelector('#g3play'); if (b) b.innerHTML = G3PIC.play; }

// ---- set up / take down
function gearForm(g, bed) {
  const isNew = !g, beds = gBeds(YEAR()); if (!beds.length) return toast('先に畝やプランターを追加してください', false); g = g || {kind: 'tunnelN', bed: bed || beds[0].id, plant: '', h: 60, from: todayS(), to: ''};
  const val = x => x.bed + '|' + (x.plant || '');
  open(`<h3>${isNew ? '設置する' : '設置しているもの'}</h3><label>場所<select name="at">${beds.map(b => `<optgroup label="${esc(b.name)}"><option value="${b.id}|"${val(g) === b.id + '|' ? ' selected' : ''}>${esc(b.name)}の全体</option>${S.plants.filter(p => p.bed === b.id && p.area).map(p => `<option value="${b.id}|${p.id}"${val(g) === b.id + '|' + p.id ? ' selected' : ''}>${esc(nameB(p))}の所だけ</option>`).join('')}</optgroup>`).join('')}</select></label>
  <div class="gk">${Object.entries(GEAR).map(([k, [n, , s]]) => `<label><input type="radio" name="kind" value="${k}"${k === g.kind ? ' checked' : ''}><b>${n}</b><small>${s}</small></label>`).join('')}</div>
  <div class="two"><label>高さ（cm）<input name="h" type="number" inputmode="numeric" min="20" max="300" step="5" value="${g.h}" required></label><label>設置した日<input name="from" type="date" value="${g.from}" required></label></div>
  <label>片付けた日（設置したままなら空欄）<input name="to" type="date" value="${g.to || ''}"></label><div class="warn" id="gw"></div>${isNew ? '' : TB('g3del', 'trash', '削除', ' danger')}`,
    fd => { const v = Object.fromEntries(fd), [b, p] = v.at.split('|'); if (v.to && v.to < v.from) { frm.querySelector('#gw').textContent = '片付けた日が、設置した日より前になっています。'; return false; } const o = {id: g.id || uid(), g: S.gid, bed: b, plant: p, kind: v.kind, h: Math.min(300, Math.max(20, +v.h || 60)), from: v.from, to: v.to}, y = scrollY; mutate(GEAR[v.kind][0] + (isNew ? 'を設置しました' : 'を直しました'), () => { S.gear = [...gears().filter(x => x.id !== o.id), o]; }); scrollTo(0, y); },
    () => { frm.querySelectorAll('[name=kind]').forEach(r => r.onchange = () => { frm.querySelector('[name=h]').value = GEAR[r.value][1]; }); if (!isNew) frm.querySelector('#g3del').onclick = () => { dlg.close(); const y = scrollY; mutate('設置の記録を削除しました', () => { S.gear = gears().filter(x => x.id !== g.id); }); scrollTo(0, y); }; });
}

// ---- picture book: the six stages of every vegetable, turned by finger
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

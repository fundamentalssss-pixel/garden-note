// The try-out page's own sample: the app's sample plus a southern part whose beds are made, removed and rebuilt during the year.
const G3V = 2, G3OTHER = 'garden3d-other';
function g3NewSample() {
  const D = sample(), n = new Date(), Y = n.getFullYear() - (n.getMonth() < 11 || n.getDate() < 15 ? 1 : 0), g = 'g1', d = s => Y + '-' + s, bed = (id, name, x, y, w, h) => ({id, name, kind: 'plot', x, y, w, h}), cp = b => { const {g, ...o} = b; return {...o}; };
  D.gardens[0].h = 960; delete D.v; D.g3v = G3V; D.g3s = true;
  const north = D.beds.filter(b => b.g === g && !['bsw', 'bs'].includes(b.id)).map(cp), south = D.beds.filter(b => ['bsw', 'bs'].includes(b.id)).map(cp), wide = bed('bwide', '南の広畝', 60, 360, 600, 120);
  const spring = bed('s1', '春の葉物の畝', 60, 560, 600, 90), summer = [bed('z1', 'ズッキーニの畝', 60, 560, 280, 120), bed('z2', 'カボチャの畝', 400, 560, 320, 120), bed('z3', 'つる野菜の畝', 60, 750, 660, 120)];
  const rows = [bed('r1', '条まきの畝1', 60, 560, 300, 80), bed('r2', '条まきの畝2', 60, 690, 300, 80), bed('r3', '条まきの畝3', 60, 820, 300, 80)], r5 = bed('r5', '条まきの畝4', 420, 560, 300, 80), r4 = bed('r4', 'エンドウの畝', 420, 690, 300, 80);
  D.bedFrom = d('01-01');
  D.bedLog = [['05-03', [...north, wide, spring]], ['09-05', [...north, wide, ...summer]], ['10-25', [...north, wide, ...rows, r5]], ['11-10', [...north, ...south, ...rows, r5]], ['12-05', [...north, ...south, ...rows, r5, r4]]].map(([t, beds]) => ({g, until: d(t), beds: beds.map(cp)}));
  D.beds.push(...[...rows, r4].map(b => ({...b, g})), {...bed('n1', '来年の新しい畝', 420, 820, 300, 90), g, y0: Y + 1});
  const past = (id, crop, b, x, w, from, to) => ({id, g, crop, name: '', from: d(from), to: d(to), bed: b.id, bn: b.name, x, y: b.y, w, h: b.h});
  D.past.push(past('k1', 'ホウレンソウ（春まき）', spring, 60, 300, '03-10', '04-30'), past('k2', 'コマツナ', spring, 360, 300, '03-15', '04-28'), past('k3', 'ズッキーニ（春まき）', summer[0], 60, 280, '05-05', '08-20'), past('k4', 'カボチャ（春まき）', summer[1], 400, 320, '05-08', '08-31'), past('k5', 'スイカ', summer[2], 60, 360, '05-10', '08-25'), past('k6', 'メロン', summer[2], 420, 300, '05-10', '08-18'), past('k7', 'コマツナ', r5, 420, 300, '09-28', '11-30'));
  const now = (id, crop, b, from, k, j, row, x = {}) => ({id, bed: b.id, crop, name: '', planted: from, plan: '-', noplan: true, area: {x: 0, y: 0, w: b.w, h: b.h}, k, j, row, count: 1, ...x});
  D.plants.push(now('m1', 'ホウレンソウ（夏・秋まき）', rows[0], d('09-25'), 5, 15, true), now('m2', 'カブ（秋まき）', rows[1], d('09-20'), 10, 15, true), now('m3', 'ニンジン（夏まき）', rows[2], d('09-08'), 10, 25, true), now('m4', 'エンドウ（秋まき）', r4, d('11-12'), 30, 45, false), {...now('m5', 'ズッキーニ（春まき）', {id: 'n1', w: 300, h: 90}, Y + 1 + '-05-05', 90, 90, false, {pend: true}), count: 3});
  // this year's bookmarks, made from the records above
  const at = t => { const L = D.bedLog.find(x => x.until > t), beds = L ? L.beds : D.beds.filter(b => b.g === g && !b.y0); return {beds: beds.map(({id, g, ...b}) => ({...b})), items: [...D.past.filter(h => h.g === g && h.from <= t && t < h.to).map(h => ({crop: h.crop, name: h.name, pend: false, x: h.x, y: h.y, w: h.w, h: h.h})), ...D.plants.filter(p => !p.pend && p.planted <= t && D.beds.some(b => b.id === p.bed && b.g === g)).map(p => { const b = D.beds.find(b => b.id === p.bed); return {crop: p.crop, name: p.name, pend: false, x: b.x + p.area.x, y: b.y + p.area.y, w: p.area.w, h: p.area.h}; })]}; };
  D.snaps = D.snaps.filter(x => x.date < d('01-01')); for (const [t, memo] of [['04-15', '春の葉物'], ['07-20', '夏の盛り'], ['10-20', '秋の条まき']]) D.snaps.push({id: 'n' + t, g, date: d(t), memo, w: 800, h: 960, ...at(d(t))});
  return D;
}
// an older sample kept from an earlier try-out is set aside, not thrown away
if (S && S.beds && S.sample && S.g3v !== G3V) { try { localStorage.setItem(G3OTHER, JSON.stringify(S)); S = null; } catch (e) {} }
if (!S || !S.beds) S = g3NewSample();
const g3Kept = () => { try { return localStorage.getItem(G3OTHER); } catch (e) { return null; } };
const g3Other = () => S.g3s && !g3Kept() ? '' : `<button type="button" id="g3other">${S.g3s ? '前に試した畑に戻る' : '新しいサンプルの畑を見る'}</button>`;
function g3Swap() {
  const kept = g3Kept(), cur = JSON.stringify(S), o = kept ? JSON.parse(kept) : g3NewSample(); try { localStorage.setItem(G3OTHER, cur); } catch (e) { toast('保存できないため切り替えられませんでした。', false); return; }
  S = upgrade(renCrops(o)); S.g3v = G3V; if (!S.bedY) S.bedY = YEAR(); undoSnap = null; g3Day = null; mode = ''; save(); g3Sample(); g3Seen = ''; render(); scrollTo(0, 0);
}

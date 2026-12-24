# How to write a vegetable model

Read `kit.js` (parts) and `sample.js` (three finished references) first. One file per person: `PLANTS['名前'] = {names: [6 names in Japanese], make(k, s) {…}}` with s = 0..5.

- **Where it is seen**: a phone-sized isometric (45° yaw, about 35° down) view of a whole 8 m garden, and zoomed in to one bed. So the silhouette, leaf colour and fruit must tell the vegetable apart from its neighbours at 30–60 px. Exaggerate what identifies it: fruit and flowers 1.3–1.6× real size, fewer and larger leaves.
- **Units** are cm at real plant size. Origin = where the stem meets the soil, y up. Nothing should float; little below y = 0.
- **Stages**: 0 sown, 1 sprouted, 2 young, 3 grown, 4 flowering (or, for leaf/root/bulb crops, the matching visible change: heading, swelling, fuller leaves), 5 ready to harvest / fruiting. Each step must look clearly different from the one before, in shape and not only size. For crops started from tubers, cloves or seedlings, show that at 0 (seed potato half buried, clove tip, runner plant…).
- **Below-ground harvests** (potato, sweet potato, daikon, carrot…): at stage 5 let the harvest peek out at the soil line, large enough to recognise.
- **Climbers** (cucumber, bitter melon, peas, pole beans) grow upright as if held by a net or stake: a column 30–50 cm wide. Do not draw the stakes or nets, the garden does. **Creepers** (pumpkin, watermelon, melon, sweet potato) stay within 60 cm of the origin.
- **Triangle budget at the biggest stage**: up to 2200 for large plants (fewer than ~8 per bed), 700 for medium leaf crops, 300 for crops planted closely (carrot, garlic, green onion, spinach, komatsuna…). Stages 0–1 under 150.
- Related vegetables must not be recoloured copies; show the real difference (habit, leaf shape, fruit shape and how it hangs).
- Only plain script using `k`. Helper functions inside the file must be wrapped in a block `{ … }` so names don't clash between files. Use `k.r()` for randomness, never Math.random.

Look at your work: `node proto/tools/sheet.js OUT.png plants/YOURFILE.js 名前,名前,…` draws all six stages (each cell is scaled to fit; size and triangles are written on it), then open the PNG. Up to 5 vegetables per picture so you can see detail.

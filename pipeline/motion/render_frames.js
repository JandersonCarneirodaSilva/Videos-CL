// Renderiza cada animacao (work/motion/events.json) em sequencia de PNG com fundo transparente.
// Uso: node render_frames.js work/motion/events.json
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
  const jobs = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const stage = 'file://' + path.resolve(__dirname, 'stage.html');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await page.goto(stage);
  await page.evaluate(() => document.fonts.ready);
  const FPS = 30;
  let total = 0;
  for (const j of jobs) {
    fs.mkdirSync(j.outDir, { recursive: true });
    await page.evaluate(e => window.setup(e), j.ev);
    const n = Math.ceil(j.ev.dur * FPS);
    for (let f = 0; f < n; f++) {
      await page.evaluate(t => window.update(t), f / FPS);
      await page.screenshot({
        path: path.join(j.outDir, String(f).padStart(4, '0') + '.png'),
        omitBackground: true, clip: j.region,
      });
      total++;
    }
    console.log('ok', j.id, n, 'quadros');
  }
  await browser.close();
  console.log('total', total, 'quadros');
})();

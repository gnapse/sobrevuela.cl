// Picture for the 404 page, the Atacama Desert from the real page: node portada/desierto.mjs out.png. The page must be running (pnpm run view)
import { chromium } from 'playwright-core';
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'],
});
try {
  const p = await b.newPage({ viewport: { width: 2560, height: 1600 } });
  await p.goto(`http://localhost:${process.env.PORT || 5180}/chile/`);
  await p.waitForFunction('window.view', null, { timeout: 60000 });
  await p.addStyleTag({ content: 'body>:not(canvas){display:none!important}' });
  // Wait for the fine ground to load
  await p.evaluate(() => view.look({ lat: -24.3, lon: -69.6, d: 60, a: 0, p: 14, f: 40 }));
  await p.waitForTimeout(6000);
  await p.screenshot({ path: process.argv[2] });
} finally {
  await b.close();
}

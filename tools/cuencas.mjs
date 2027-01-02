// Record the fallback videos for the three mountain flights.
import { inBrowser } from './browser.mjs';
import { writeFileSync, renameSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { once } from 'node:events';

await inBrowser(async (browser, base) => {
  const pages = ['mapocho', 'maipo', 'portillo'];
  for (const name of pages.filter(n => process.argv.length === 2 || process.argv.slice(2).includes(n))) {
    const { path } = await import('../' + name + '/path.mjs');
    const page = await browser.newPage({ viewport: { width: 540, height: 960 } });
    await page.addInitScript(() => {
      window.KEEP = true;
      let queue = [];
      window.requestAnimationFrame = fn => queue.push(fn);
      window.tick = t => {
        performance.now = () => t;
        const pending = queue;
        queue = [];
        for (const fn of pending) fn(t);
      };
    });
    await page.goto(base + '/' + name + '/');
    await page.waitForFunction('window.view', null, { polling: 50 });
    await page.addStyleTag({
      content:
        'body>:not(#c,#labels,#locator){visibility:hidden!important}#locator{top:14px!important;right:34px!important}#labels *{transition:none!important}',
    });
    const out = 'portada/data/web/movil-' + name,
      fps = 24;
    const ff = spawn(
      'ffmpeg',
      [
        '-v',
        'error',
        '-y',
        '-f',
        'image2pipe',
        '-framerate',
        String(fps),
        '-i',
        '-',
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-crf',
        '24',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        out + '.tmp.mp4',
      ],
      { stdio: ['pipe', 'inherit', 'inherit'] },
    );
    const exit = once(ff, 'exit');
    try {
      for (let i = 0; i <= path.at(-1)[0] * fps; i++) {
        await page.evaluate(t => tick(1000 + t), (i * 1000) / fps);
        const img = await page.screenshot({ type: 'jpeg', quality: 91 });
        if (!i) {
          const poster = await page.evaluate(
            () => document.getElementById('c').toDataURL('image/webp', 0.8).split(',')[1],
          );
          writeFileSync(out + '.tmp.webp', Buffer.from(poster, 'base64'));
        }
        if (!ff.stdin.write(img)) await once(ff.stdin, 'drain');
      }
    } finally {
      ff.stdin.end();
      await page.close();
    }
    if ((await exit)[0]) throw Error('ffmpeg failed');
    for (const ext of ['.mp4', '.webp']) renameSync(out + '.tmp' + ext, out + ext);
    console.log(name);
  }
});

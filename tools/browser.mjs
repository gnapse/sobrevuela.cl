import { chromium } from 'playwright-core';
import { once } from 'node:events';
import { viewer } from './view.mjs';

export async function inBrowser(test) {
  const server = viewer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  let browser;
  try {
    browser = await chromium.launch({
      ...(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : { channel: 'chrome' }),
      args: ['--use-mock-keychain', '--enable-gpu'],
    });
    await test(browser, 'http://127.0.0.1:' + server.address().port);
  } finally {
    await browser?.close();
    server.close();
  }
}

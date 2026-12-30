import { test, expect } from '@playwright/test';
import { openFixture } from '../fixtures/browser-app.js';

import { navigationLibrary } from '../fixtures/navigation-library.js';

test.use({ serviceWorkers: 'block', trace: 'off' });
test('bottom navigation profile with watched history and real posters', async ({
  page,
  context,
}, info) => {
  test.skip(info.project.name !== 'iphone-chromium', 'Controlled Chromium phone profile');
  const size = Number(process.env.AT_NAV_SIZE || 100);
  const runs = Number(process.env.AT_NAV_RUNS || 4);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await openFixture(page, {
    owner: 'nav-profile',
    freezeTime: false,
    payload: navigationLibrary(size),
  });
  test.setTimeout(240000);
  await expect(page.locator('#mobile-continue .watch-row').first()).toBeVisible();
  await page.waitForFunction(() => !document.body.classList.contains('at-live-checking'));
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const report = await page.evaluate(async (runs) => {
    const frames = () => new Promise(requestAnimationFrame);
    const result = [];
    const state = JSON.stringify(window.ATMobile113.state());
    const lookup = {
      library: '#anime-grid .anime-card',
      diary: '.at132-diary .at132-entry',
      profile: '.at-profile-tabs',
      home: '#mobile-continue .watch-row',
      explore: '#mobile-browse',
    };
    for (let round = 0; round <= runs; round++) {
      for (const target of ['library', 'diary', 'profile', 'home', 'explore']) {
        const tab = document.querySelector('[data-mobile-nav="' + target + '"]');
        const start = performance.now();
        tab.click();
        const handler = performance.now() - start;
        await frames();
        while (!document.querySelector(lookup[target])?.getClientRects().length) {
          if (performance.now() - start > 15000) throw Error('Missing ' + target);
          await frames();
        }
        await frames();
        const elapsed = performance.now() - start;
        if (tab.getAttribute('aria-current') !== 'page') throw Error('Lost navigation ' + target);
        const nodes = document.querySelectorAll(lookup[target]).length;
        result.push({
          round,
          target,
          handler: Math.round(handler * 10) / 10,
          elapsed: Math.round(elapsed * 10) / 10,
          nodes,
        });
        await frames();
      }
    }
    return { result, unchanged: state === JSON.stringify(window.ATMobile113.state()) };
  }, runs);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  console.log('Navigation samples', JSON.stringify({ size, ...report }));
  await info.attach('navigation.json', {
    body: JSON.stringify(report),
    contentType: 'application/json',
  });
  expect(errors).toEqual([]);
  expect(report.unchanged).toBe(true);
  const visits = report.result.filter((visit) => visit.target === 'diary');
  expect(visits.every((visit) => visit.nodes > 0 && visit.nodes <= 16)).toBe(true);
  expect(report.result).toHaveLength((runs + 1) * 5);
});

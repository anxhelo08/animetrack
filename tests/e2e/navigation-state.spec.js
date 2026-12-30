import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { openFixture } from '../fixtures/browser-app.js';
import { navigationLibrary } from '../fixtures/navigation-library.js';

const fixed = Date.parse('2026-09-30T12:00:00Z');
const frames = (page) =>
  page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
  );
const tab = (page, name) => page.locator(`.at-mobile-nav [data-mobile-nav="${name}"]`);
const snapshot = (page) => page.evaluate(() => JSON.stringify(window.ATMobile113.state()));

test.use({ serviceWorkers: 'block' });

test('paged activity keeps full counts, chronological order, global search and the correct editor', async ({
  page,
}, info) => {
  const mobile = info.project.name.startsWith('iphone');
  const payload = navigationLibrary(25, fixed);
  payload.history[0].diaryNote = 'Gjej shikimin e parë';
  for (const item of payload.anime) item.seasons[0].watched.push(8);
  await openFixture(page, { owner: 'diary-paging', payload, persistWrites: true });
  test.setTimeout(60000);
  const before = await snapshot(page);
  await page.locator(mobile ? '[data-mobile-nav="diary"]' : '#pro-nav-diary').click();
  const dated = page.locator('[data-pages="dated"]').first();
  const undated = page.locator('[data-pages="undated"]').first();
  const entries = page.locator('.at132-entry');
  const unlogged = page.locator('.at132-undated-row');
  await expect(dated).toContainText('1–16 nga 120');
  await expect(undated).toContainText('1–16 nga 25');
  await expect(entries).toHaveCount(16);
  await expect(unlogged).toHaveCount(16);
  await expect(page.locator('.at132-count')).toContainText('120 shikime');
  await expect(dated.locator('[data-step="-1"]')).toBeDisabled();
  await dated.locator('[data-step="1"]').click();
  await expect(dated).toContainText('17–32 nga 120');
  await expect(dated.locator('span')).toBeFocused();
  await undated.locator('[data-step="1"]').click();
  await expect(undated).toContainText('17–25 nga 25');
  await expect(undated.locator('[data-step="1"]')).toBeDisabled();
  await expect(unlogged).toHaveCount(9);
  await expect(dated).toContainText('17–32 nga 120');
  await dated.locator('[data-step="-1"]').click();
  await expect(dated).toContainText('1–16 nga 120');
  await page.locator('#diary-filters > summary').click();
  await page.locator('#at132-diary-order').selectOption('oldest');
  await expect(entries.first()).toContainText('Gjej shikimin e parë');
  await expect(undated).toContainText('1–16 nga 25');
  await page.locator('#at132-diary-order').selectOption('newest');
  await dated.locator('[data-step="1"]').click();
  const search = page.locator('#at132-diary-search');
  await search.fill('Gjej shikimin');
  await expect(entries).toHaveCount(1);
  await expect(unlogged).toHaveCount(0);
  await expect(entries.first()).toContainText('Gjej shikimin e parë');
  await expect(search).toBeFocused();
  await page.locator('[data-pro-action="diary-reset"]').click();
  await expect(dated).toContainText('1–16 nga 120');
  await dated.locator('[data-step="1"]').click();
  expect(await snapshot(page)).toBe(before);
  const entry = entries.first();
  const button = entry.locator('[data-pro-action="diary-edit"]');
  const position = Number((await button.getAttribute('data-id')).split(':')[1]);
  const original = JSON.parse(before).history[position];
  await button.click();
  await page.locator('#at132-diary-note').fill('Shënim vetëm në faqen e dytë');
  await page.locator('#at132-diary-form [type="submit"]').click();
  await expect(dated).toContainText('17–32 nga 120');
  await expect(entry).toContainText('Shënim vetëm në faqen e dytë');
  const after = JSON.parse(await snapshot(page));
  expect(after.history.filter((e) => e.diaryNote === 'Shënim vetëm në faqen e dytë')).toMatchObject(
    [
      {
        id: original.id,
        seasonId: original.seasonId,
        episode: original.episode,
        eventId: original.eventId,
      },
    ],
  );
  expect(after.history).toHaveLength(120);
  expect(after.anime.map((a) => a.seasons[0].watched)).toEqual(
    JSON.parse(before).anime.map((a) => a.seasons[0].watched),
  );
});

test('rapid bottom navigation restores each page, search, draft and posters without writes', async ({
  page,
}, info) => {
  test.skip(!info.project.name.startsWith('iphone'));
  await openFixture(page, { owner: 'navigation-state', payload: navigationLibrary(55, fixed) });
  test.setTimeout(60000);
  await expect(page.locator('#mobile-continue .watch-row').first()).toBeVisible();
  const before = await snapshot(page);
  await tab(page, 'diary').tap();
  await page.locator('#diary-filters summary').click();
  await page.locator('#at132-diary-search').fill('Historia 00');
  await expect(page.locator('#at132-diary-search')).toHaveAttribute('value', 'Historia 00');
  await page.locator('[data-pages="dated"] [data-step="1"]').first().click();
  await expect(page.locator('[data-pages="dated"]').first()).toContainText('17–32');
  await page.evaluate(() => {
    window.firstPoster = document.querySelector('.at132-poster img');
    window.scrollTo({ top: 920, behavior: 'instant' });
  });
  await frames(page);
  const top = await page.evaluate(() => window.scrollY);
  expect(top).toBeGreaterThan(750);
  await tab(page, 'profile').tap();
  await page.locator('.at-profile-tabs [data-id="settings"]').click();
  await page.locator('#pro-bio').fill('Tekst i paruajtur');
  await tab(page, 'diary').tap();
  await expect(page.locator('#at132-diary-search')).toHaveValue('Historia 00');
  await expect(page.locator('#diary-filters')).toHaveAttribute('open', '');
  await expect(page.locator('[data-pages="dated"]').first()).toContainText('17–32');
  await expect.poll(() => page.evaluate((y) => Math.abs(window.scrollY - y), top)).toBeLessThan(4);
  expect(
    await page.evaluate(
      () =>
        !!window.firstPoster && document.querySelector('.at132-poster img') === window.firstPoster,
    ),
  ).toBe(true);
  await page.evaluate(() => {
    for (const name of ['library', 'profile', 'home', 'diary', 'explore', 'profile'])
      document.querySelector(`[data-mobile-nav="${name}"]`).click();
  });
  await frames(page);
  await expect(page.locator('#pro-content')).toHaveCount(1);
  await expect(page.locator('#pro-bio')).toHaveValue('Tekst i paruajtur');
  await expect(tab(page, 'profile')).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('.at-mobile-nav [aria-current]')).toHaveCount(1);
  await tab(page, 'diary').tap();
  await expect.poll(() => page.evaluate((y) => Math.abs(window.scrollY - y), top)).toBeLessThan(4);
  expect(await snapshot(page)).toBe(before);
});

test('activity reflects an episode saved on Home and keeps page controls reachable on narrow phones', async ({
  page,
}, info) => {
  test.skip(!info.project.name.startsWith('iphone'));
  await page.setViewportSize({ width: 320, height: 700 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openFixture(page, {
    owner: 'navigation-progress',
    payload: navigationLibrary(10, fixed),
    persistWrites: true,
  });
  test.setTimeout(60000);
  await tab(page, 'diary').tap();
  await expect(page.locator('.at132-count')).toContainText('48 shikime');
  await tab(page, 'home').tap();
  await page.locator('#mobile-continue [data-ios-action="advance"]').first().tap();
  await page.locator('[data-close="episode-detail-modal"]').tap();
  await tab(page, 'diary').tap();
  await expect(page.locator('.at132-count')).toContainText('49 shikime');
  await expect(page.locator('.at132-entry').first()).toContainText('Episodi 7');
  await expect(page.locator('.at-mobile-nav .mobile-tap-feedback')).toHaveCount(0);
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <= innerWidth &&
        [...document.querySelectorAll('.diary-pager button,.at-mobile-nav button')].every((b) => {
          const r = b.getBoundingClientRect();
          return r.width >= 44 && r.height >= 44 && r.left >= 0 && r.right <= innerWidth;
        }),
    ),
  ).toBe(true);
  const audit = await new AxeBuilder({ page })
    .include('.at132-diary')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  expect(audit.violations.map((v) => [v.id, v.nodes[0].failureSummary, v.nodes[0].target])).toEqual(
    [],
  );
});

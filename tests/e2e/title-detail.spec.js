import { test, expect } from '@playwright/test';
import { openFixture } from '../fixtures/browser-app.js';
import { demonFixture } from '../fixtures/franchise-137.js';
import { normalizeReadingLibrary } from '../../src/core/reading-model.js';
test.use({ serviceWorkers: 'block' });

test('episode filters and compact parts keep the current episode reachable', async ({
  page,
}, info) => {
  const phone = info.project.name.startsWith('iphone'),
    { payload } = demonFixture();
  await openFixture(page, { payload });
  await page.locator(phone ? '[data-mobile-nav="library"]' : '#library-nav').click();
  await page.locator('#anime-grid .at120-card-poster').first().click();
  const root = page.locator('#detail-body');
  if (phone) {
    await expect(root.locator('.mobile-detail-cta')).toContainText('S4 EP4');
    const parts = root.locator('.season-scroller');
    await expect(parts).toBeVisible();
    expect(
      await parts.evaluate((el) => el.scrollWidth > el.clientWidth && el.clientHeight < 112),
    ).toBe(true);
  } else {
    await expect(root.locator('.product-progress')).toContainText('Sezoni 4 · Episodi 4');
    await root.locator('[data-detail-section="episodes"]').click();
  }
  const list = root.locator('.episode-list'),
    filter = root.locator('.episode-tools select');
  await expect(root.locator('.episode-empty')).toBeHidden();
  await expect(list.locator('.at140-resume-episode [data-ep="4"]')).toBeVisible();
  await expect(list).toHaveClass(/folded/);
  await root.locator('.episode-tools button').click();
  expect(await list.evaluate((el) => el.scrollHeight <= el.clientHeight + 1)).toBe(true);
  await filter.selectOption('seen');
  await expect(list.locator('.ep-article:visible')).toHaveCount(3);
  await filter.selectOption('new');
  await expect(list.locator('.ep-article:visible')).toHaveCount(8);
  await root.locator('.part-settings summary').first().click();
  await expect(root.locator('[data-sync-seasons]')).toBeVisible();
  await root.locator('.part-settings summary').first().click();
  if (phone) {
    await root.locator('[data-mobile-detail-tab=timeline]').click();
    await root.locator('[data-timeline-part="al-166240"]').click();
  } else await root.locator('[data-at131-part="al-166240"]').click();
  await expect(filter).toHaveValue('');
  await filter.selectOption('seen');
  await expect(root.locator('.episode-empty')).toBeVisible();
  await filter.selectOption('');
  await expect(root.locator('.episode-empty')).toBeHidden();
  await expect(list.locator('.ep-article:visible')).toHaveCount(8);
});

test('manga retries an unavailable thumbnail once and keeps the working cover in details', async ({
  page,
}, info) => {
  const base = 'https://uploads.mangadex.org/covers/fixture/';
  const payload = {
    anime: [],
    history: [],
    preferences: {},
    readingLibrary: normalizeReadingLibrary(
      ['a', 'b'].map((key) => ({
        id: 'reading-' + key,
        kind: 'manga',
        title: 'Manga ' + key,
        cover: base + key + '.jpg.256.jpg',
        status: 'planning',
        publicationStatus: 'FINISHED',
      })),
    ),
  };
  const requests = [];
  let recovering = false;
  await openFixture(page, {
    payload,
    beforeNavigate: () =>
      page.route(base + '**', (route) => {
        const url = route.request().url();
        requests.push(url);
        if (url.endsWith('a.jpg') || recovering)
          return route.fulfill({
            contentType: 'image/svg+xml',
            body: '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="150"><rect width="100" height="150" fill="purple"/></svg>',
          });
        return route.fulfill({ status: 404 });
      }),
  });
  if (info.project.name.startsWith('iphone')) {
    await page.locator('[data-mobile-nav="library"]').click();
    await page.locator('#library-view [data-pro-page="reading"]').click();
  } else await page.locator('#pro-nav-reading').click();
  const card = (key) => page.locator('[data-reading-title="reading-' + key + '"] .reading-cover');
  const loaded = async (image) =>
    expect.poll(() => image.evaluate((img) => img.naturalWidth)).toBe(100);
  await loaded(card('a').locator('img'));
  await expect(card('b').locator('img')).toHaveClass(/art-unavailable/);
  const tries = requests.filter((url) => url.endsWith('a.jpg.256.jpg')).length;
  expect(tries).toBeGreaterThan(0);
  await card('a').click();
  const detail = page.locator('.reading-detail-cover img');
  await loaded(detail);
  expect(requests.filter((url) => url.endsWith('a.jpg.256.jpg'))).toHaveLength(tries);
  await page.locator('.reading-back').click();
  await card('b').click();
  await expect(page.locator('.retry-cover')).toBeVisible();
  recovering = true;
  await page.locator('.retry-cover').click();
  await loaded(detail);
  await expect(page.locator('.retry-cover')).toBeHidden();
  await page.locator('.reading-back').click();
  await loaded(card('b').locator('img'));
});

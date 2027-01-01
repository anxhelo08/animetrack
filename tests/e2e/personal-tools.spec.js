import { test, expect } from '@playwright/test';
import { openFixture } from '../fixtures/browser-app.js';
import { navigationLibrary } from '../fixtures/navigation-library.js';
import { normalizeReadingLibrary } from '../../src/core/reading-model.js';
import { readFile } from 'node:fs/promises';
import AxeBuilder from '@axe-core/playwright';

test.use({ serviceWorkers: 'block' });
const fixed = Date.parse('2026-09-30T12:00:00Z');
function visit(page, phone, name) {
  return page.locator(phone ? `[data-mobile-nav="${name}"]` : '#pro-nav-' + name).click();
}
async function check(page, selector, info) {
  const root = page.locator(selector);
  await expect(root).toBeVisible();
  const scroll = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(scroll).toBeLessThanOrEqual(1);
  if (process.env.AT_VIP_SHOTS)
    await page.screenshot({ path: info.outputPath(selector.slice(1) + '.png') });
  const report = await new AxeBuilder({ page })
    .include(selector)
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  expect(
    report.violations.map((x) => [x.id, x.nodes[0].target, x.nodes[0].failureSummary]),
  ).toEqual([]);
}
test('personal periods, dated private export, calendar jump and reset', async ({ page }, info) => {
  const phone = info.project.name.startsWith('iphone');
  if (phone) await page.setViewportSize({ width: 320, height: 760 });
  const payload = navigationLibrary(8, fixed);
  payload.history.at(-1).diaryNote = 'Shënim privat';
  payload.anime[0].seasons[0].nextAiringAt = Date.parse('2026-10-02T13:00:00Z') / 1000;
  payload.anime[0].seasons[0].nextAiringEpisode = 7;
  await openFixture(page, { payload, owner: 'personal-periods' });
  test.setTimeout(100000);
  const before = await page.evaluate(() => JSON.stringify(window.ATMobile113.state().history));
  await visit(page, phone, 'profile');
  await expect(page.locator('.profile-trend')).toContainText('7 ditët e fundit');
  const columns = page.locator('#trend-plot button');
  await expect(columns).toHaveCount(7);
  await columns.nth(0).click();
  await expect(page.locator('#trend-diary')).toBeHidden();
  await columns.nth(5).click();
  await expect(page.locator('#trend-selection')).toContainText('29/9 · 7 episode');
  await page.locator('#trend-diary').click();
  await expect(page.locator('#diary-from')).toHaveValue('2026-09-29');
  await expect(page.locator('#diary-until')).toHaveValue('2026-09-29');
  await expect(page.locator('.at132-count')).toContainText('7 shikime');
  await visit(page, phone, 'profile');
  await page.locator('#profile-period [data-id="90"]').click();
  await expect(columns).toHaveCount(6);
  await expect(page.locator('#trend-selection')).toContainText('16/9 – 30/9 · 42 episode');
  await page.locator('#profile-period [data-id="30"]').click();
  await expect(page.locator('#profile-period [data-id="30"]')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await check(page, '.profile-trend', info);
  await page.locator('[data-pro-action="profile-history"]').click();
  await expect(page.locator('.diary-range [data-id="30"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('.diary-range [data-id="1"]').click();
  await expect(page.locator('.at132-count')).toContainText('7 shikime');
  await page.locator('#diary-filters summary').click();
  await page.locator('#diary-from').fill('2026-09-29');
  await expect(page.locator('.at132-count')).toContainText('14 shikime');
  const download = page.waitForEvent('download');
  await page.locator('[data-pro-action="diary-export"]').click();
  const data = JSON.parse(await readFile(await (await download).path(), 'utf8'));
  expect(data).toHaveLength(14);
  expect(data[0].note).toBe('Shënim privat');
  expect(data[0]).not.toHaveProperty('anime');
  await page.locator('[data-pro-action="diary-reset"]').click();
  await expect(page.locator('.at132-count')).toContainText('42 shikime');
  await page.locator('#diary-filters summary').click();
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await check(page, '.at132-diary', info);
  await page.locator('#pro-nav-calendar').click();
  await expect(page.locator('#calendar-jump')).toBeVisible();
  await page.locator('#calendar-jump').fill('2026-10-01');
  const nextDay = page.getByRole('button', { name: 'Dita tjetër me episode' });
  await nextDay.click();
  await expect(nextDay).toBeDisabled();
  await expect(page.locator('.at-cal-period h3')).toContainText('Pre, 2 tet');
  await expect(page.locator('.at-cal-agenda time').first()).toHaveText(/^\d{2}:\d{2}$/);
  await expect(page.locator('#calendar-jump')).toHaveValue('2026-10-02');
  await expect(page.locator('[data-pro-action="calendar-focus-reset"]')).toBeVisible();
  await page.locator('#calendar-release').selectOption('reminders');
  await expect(page.locator('[data-pro-action="calendar-ics-view"]')).toBeDisabled();
  await page.locator('[data-pro-action="calendar-reset"]').click();
  await expect(page.locator('#calendar-release')).toHaveValue('all');
  const remind = page.locator('.at-cal-agenda [data-pro-action="calendar-remind"]');
  await expect(remind).toHaveCount(1);
  await remind.click();
  await page.locator('#calendar-release').selectOption('reminders');
  await expect(remind).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#calendar-options summary').click();
  const file = page.waitForEvent('download');
  await page.locator('[data-pro-action="calendar-ics-view"]').click();
  const ics = await readFile(await (await file).path(), 'utf8');
  expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(1);
  expect(ics).toContain('DTSTART:20261002T130000Z');
  expect(ics).toContain('BEGIN:VALARM');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await check(page, '.at-calendar-modern', info);
  expect(await page.evaluate(() => JSON.stringify(window.ATMobile113.state().history))).toBe(
    before,
  );
});

test('large Manga shelf stays mounted and makes no extra cover requests on reopen', async ({
  page,
}, info) => {
  const phone = info.project.name.startsWith('iphone');
  const payload = {
    anime: [],
    history: [],
    preferences: {},
    readingLibrary: normalizeReadingLibrary(
      Array.from({ length: 150 }, (_, i) => ({
        id: 'reading-' + i,
        kind: 'manga',
        title: 'Manga ' + String(i).padStart(3, '0'),
        totalChapters: i === 0 ? 24 : null,
        chaptersRead: i === 0 ? [1, 2, 3] : [],
        status: 'planning',
        publicationStatus: 'FINISHED',
        cover: 'https://uploads.mangadex.org/covers/fixture/' + i + '.jpg',
      })),
    ),
  };
  const requests = [];
  // Use decodable covers, including those warmed at sign-in. The generic
  // fixture answers external URLs with JSON, which the browser cannot paint.
  await openFixture(page, {
    owner: 'large-shelf',
    payload,
    beforeNavigate: () =>
      page.route('https://uploads.mangadex.org/covers/fixture/**', (route) => {
        requests.push(route.request().url());
        return route.fulfill({
          contentType: 'image/svg+xml',
          body: '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="150"><rect width="100" height="150" fill="purple"/></svg>',
        });
      }),
  });
  test.setTimeout(90000);
  // networkidle may already have fired before WebKit starts loading the
  // newly visible row. Wait for the actual images at this scroll position.
  const visibleCovers = () =>
    page.waitForFunction(() => {
      const visible = [...document.querySelectorAll('.reading-card img')].filter((img) => {
        const rect = img.getBoundingClientRect();
        return rect.bottom > 0 && rect.top < innerHeight;
      });
      return visible.length > 0 && visible.every((img) => img.complete && img.naturalWidth > 0);
    });
  const open = async () => {
    if (phone) {
      await page.locator('[data-mobile-nav="library"]').click();
      await page.locator('#library-view [data-pro-page="reading"]').click();
    } else await page.locator('#pro-nav-reading').click();
    await expect(page.locator('.reading-card').first()).toBeVisible();
  };
  await open();
  await expect(page.locator('.reading-card')).toHaveCount(18);
  const meter = page.locator('.reading-meter');
  await expect(meter).toHaveCount(1);
  await expect(meter).toHaveAttribute('max', '24');
  await expect(meter).toHaveAttribute('value', '3');
  await page.waitForLoadState('networkidle');
  const initial = requests.length;
  await page.evaluate(() => window.scrollTo({ top: 880, behavior: 'instant' }));
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(880);
  await visibleCovers();
  await page.waitForLoadState('networkidle');
  const beforeScrollReturn = requests.length;
  await page.locator(phone ? '[data-mobile-nav="home"]' : '#home-nav').click();
  await open();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(880);
  await visibleCovers();
  await page.waitForLoadState('networkidle');
  expect(new Set(requests).size).toBe(requests.length);
  expect(requests.length).toBe(beforeScrollReturn);
  await page.locator('.reading-more').click();
  await expect(page.locator('.reading-card')).toHaveCount(36);
  await page.locator('#reading-query').fill('Manga 149');
  await expect(page.locator('.reading-card')).toHaveCount(1);
  await page.evaluate(() => {
    window.kept = document.querySelector('.reading-card img');
  });
  await page.locator('.reading-card .reading-cover').click();
  await page.locator('.reading-back').click();
  await expect(page.locator('#reading-query')).toHaveValue('Manga 149');
  await page.waitForLoadState('networkidle');
  const n = requests.length;
  for (let i = 0; i < 3; i++) {
    await page.locator(phone ? '[data-mobile-nav="home"]' : '#home-nav').click();
    await open();
  }
  await page.waitForLoadState('networkidle');
  expect(
    await page.evaluate(
      () => !!window.kept && window.kept === document.querySelector('.reading-card img'),
    ),
  ).toBe(true);
  console.log('Manga requests', initial, 'on first open,', requests.length - n, 'on three reopens');
  expect(requests.length).toBe(n);
  expect(initial).toBeLessThanOrEqual(18);
  expect(n).toBeGreaterThan(0);
});

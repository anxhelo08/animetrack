import { expect, it } from 'vitest';
import { profilePeriod } from '../../src/core/profile-period.js';

const now = new Date(2026, 0, 3, 14);
const day = (offset) => new Date(2026, 0, 3 + offset).getTime();

it.each([7, 30, 90])('compares adjacent %i-day periods across a year boundary', (days) => {
  const events = [1 - 2 * days, -days, 1 - days, 0].map((offset) => ({ at: day(offset), id: 'a' }));
  events.push(
    { at: day(1 - 2 * days) - 1, id: 'old' },
    { at: +now + 1, id: 'future' },
    { at: NaN, id: 'bad' },
  );
  const result = profilePeriod(events, [], days, now);
  expect(result.buckets).toHaveLength(days === 7 ? 7 : 6);
  expect(result.buckets[0].episodes).toBe(1);
  expect(result.buckets.at(-1)).toMatchObject({ until: '2026-01-03', episodes: 1 });
  expect(result.buckets.reduce((n, b) => n + b.episodes, 0)).toBe(2);
  expect(result).toMatchObject({
    totals: [2, 0, 2],
    prior: [2, 0, 2],
    top: [['a', 2]],
  });
});
it('counts current dated chapters once and combines active days without changing progress', () => {
  const entry = (chapter, offset, action = 'read') => ({
    chapter,
    date: new Date(day(offset)).toISOString(),
    action,
  });
  const row = {
    chaptersRead: [1, 2, 3, 5],
    journal: [
      entry(1, -9),
      entry(1, -1),
      entry(2, -7),
      entry(3, -2),
      entry(3, -1, 'unread'),
      entry(4, -1),
    ],
  };
  const before = structuredClone(row);
  const report = profilePeriod(
    [{ id: 'a', at: day(-1) }],
    [row, { ...row, deletedAt: '2026-01-03' }],
    7,
    now,
  );
  expect(report.totals).toEqual([1, 1, 1]);
  expect(report.prior).toEqual([0, 1, 1]);
  expect(report.buckets[5]).toMatchObject({
    from: '2026-01-02',
    until: '2026-01-02',
    episodes: 1,
    chapters: 1,
  });
  expect(report.buckets.reduce((n, b) => n + b.chapters, 0)).toBe(1);
  expect(row).toEqual(before);
});
it('orders the three most watched titles even without reading data', () => {
  const events = ['a', 'b', 'c', 'c', 'c', 'd', 'b'].map((id) => ({ id, at: +now }));
  expect(profilePeriod(events, undefined, 7, now).top).toEqual([
    ['c', 3],
    ['b', 2],
    ['a', 1],
  ]);
});

it('keeps consecutive local midnights in separate buckets at a clock change', () => {
  const now = new Date(2026, 2, 30, 18);
  const boundary = new Date(2026, 2, 30).getTime();
  const { buckets } = profilePeriod([{ at: boundary - 1 }, { at: boundary }], [], 7, now);
  expect(buckets.slice(-2).map((b) => [b.from, b.episodes])).toEqual([
    ['2026-03-29', 1],
    ['2026-03-30', 1],
  ]);
});

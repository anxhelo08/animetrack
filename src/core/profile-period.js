// Local calendar days stay aligned with Diary, including clock changes.
export function profilePeriod(episodes, library, days, now = new Date()) {
  const midnight = (offset) =>
    new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset).getTime();
  const start = midnight(1 - days);
  const previous = midnight(1 - 2 * days);
  // Each interval is closed at the start and open at the next local midnight.
  const day = (at) => {
    const d = new Date(at);
    return [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, '0'),
      String(d.getDate()).padStart(2, '0'),
    ].join('-');
  };
  const span = days === 7 ? 1 : days / 6;
  const buckets = Array.from({ length: days / span }, (_, i) => {
    const offset = 1 - days + i * span;
    const end = midnight(offset + span);
    return { from: day(midnight(offset)), until: day(end - 1), end, episodes: 0, chapters: 0 };
  });
  const totals = [0, 0, 0];
  const prior = [0, 0, 0];
  const active = new Set();
  const earlier = new Set();
  const titles = new Map();
  function count(at, type, id) {
    if (!(at >= previous && at <= now.getTime())) return;
    const current = at >= start;
    const time = new Date(at);
    (current ? active : earlier).add(time.toDateString());
    (current ? totals : prior)[type]++;
    if (!current) return;
    const bucket = buckets.find((item) => at < item.end);
    if (type === 0) {
      bucket.episodes++;
      titles.set(id, (titles.get(id) || 0) + 1);
    } else bucket.chapters++;
  }
  for (const event of episodes) count(Number(event.at), 0, event.id);
  for (const row of library || []) {
    if (row.deletedAt) continue;
    const last = new Map();
    for (const entry of row.journal || []) {
      const at = Date.parse(entry.date);
      if (!(at >= previous && at <= now.getTime())) continue;
      if ((last.get(entry.chapter)?.at ?? -Infinity) <= at)
        last.set(entry.chapter, { at, read: entry.action === 'read' });
    }
    for (const n of new Set(row.chaptersRead)) {
      const entry = last.get(n);
      if (entry?.read) count(entry.at, 1);
    }
  }
  totals[2] = active.size;
  prior[2] = earlier.size;
  const top = [...titles].sort((a, b) => b[1] - a[1]).slice(0, 3);
  return { totals, prior, top, buckets };
}

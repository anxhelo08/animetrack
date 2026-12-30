// Local calendar days stay aligned with Diary, including clock changes.
export function profilePeriod(episodes, library, days, now = new Date()) {
  const midnight = (offset) =>
    new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset).getTime();
  const start = midnight(1 - days);
  const previous = midnight(1 - 2 * days);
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
    if (current && type === 0) titles.set(id, (titles.get(id) || 0) + 1);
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
  return { totals, prior, top };
}

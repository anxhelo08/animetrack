import { normalizeReadingLibrary, applyReadingUpdate } from '../core/reading-model.js';

const requests = new WeakMap();

// Share scheduled checks across the sidebar, the periodic task and the open reader.
// Explicit refresh bypasses the short freshness window. No data is persisted here.
export function refreshReadingChecks(ctx, render = () => {}, force = false) {
  const user = ctx.user()?.id;
  if (!user || !ctx.state().readingLibrary?.some((row) => !row.deletedAt)) return;
  const previous = requests.get(ctx);
  if (user === previous?.user) {
    if (previous.pending) return previous.pending;
    if (!force && Date.now() < previous.until) return;
  }
  const task = { user, until: 0 };
  requests.set(ctx, task);
  task.pending = loadChecks(ctx, render, task).finally(() => {
    task.pending = null;
  });
  return task.pending;
}

// Reading release checks remain available without downloading the reading interface.
async function loadChecks(ctx, render, task) {
  const user = ctx.user()?.id;

  const client = ctx.client?.();
  if (!client?.from) return;
  try {
    const result = await client
      .from('anime_reading_checks')
      .select('reading_id,metadata,checked_at')
      .eq('user_id', user)
      .limit(3000);
    if (result.error || ctx.user()?.id !== user || requests.get(ctx) !== task) return;
    task.until = Date.now() + 5 * 60000;
    const state = ctx.state(),
      byId = new Map(
        (state.readingLibrary || []).filter((row) => !row.deletedAt).map((row) => [row.id, row]),
      );
    const changes = new Map();
    for (const checked of result.data || []) {
      const row = changes.get(checked.reading_id) || byId.get(checked.reading_id);
      if (row && Date.parse(checked.checked_at) > (Date.parse(row.checkedAt) || 0)) {
        const next = structuredClone(row);
        applyReadingUpdate(next, checked.metadata, checked.checked_at);
        changes.set(row.id, next);
      }
    }
    if (changes.size) {
      const before = state.readingLibrary;
      state.readingLibrary = normalizeReadingLibrary(
        before.map((row) => changes.get(row.id) || row),
      );
      let saved = false;
      try {
        saved = ctx.save();
      } finally {
        if (!saved) {
          state.readingLibrary = before;
          task.until = 0;
        }
      }
      render(false);
    }
  } catch {
    /* Existing personal state remains available during a network outage. */
  }
}

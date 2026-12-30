// @vitest-environment jsdom
import { test, expect } from 'vitest';
import { createLibraryList } from '../../src/core/library-list.js';
import { createRenderPass } from '../../src/core/render-pass.js';
import { createHTML } from '../../src/modules/safe-html.js';
test('500 rows render progressively, patch the changed counter and preserve all card roots and posters', () => {
  const grid = document.createElement('div');
  document.body.replaceChildren(grid);
  let intersect;
  class Observer {
    constructor(fn) {
      intersect = fn;
    }
    observe() {}
    disconnect() {}
  }
  const html = createHTML(window),
    rows = Array.from({ length: 500 }, (_, i) => ({ id: String(i), watched: 3 }));
  const list = createLibraryList({
    grid,
    html,
    Observer,
    cardHTML: (row) =>
      `<article><img src="/welcome/demon-slayer.jpg"><span>${row.watched}/12</span><i class="at-p${row.watched}"></i><button>+1</button></article>`,
  });
  list.render(rows, 'owner');
  expect(grid.children).toHaveLength(30);
  const roots = [...grid.children],
    posters = roots.map((n) => n.firstChild);
  rows[0].watched = 4;
  list.render(rows, 'owner');
  expect(grid.firstChild.textContent).toContain('4/12');
  roots.forEach((n, i) => {
    expect(grid.children[i]).toBe(n);
    expect(n.firstChild).toBe(posters[i]);
  });
  intersect([{ isIntersecting: true }]);
  expect(grid.children).toHaveLength(60);
  list.render(
    rows.filter((r) => r.id === '499'),
    'search',
  );
  expect(grid.children).toHaveLength(1);
  expect(grid.firstChild.dataset.libraryId).toBe('499');
  list.render([{ id: '0', watched: 1 }], 'another-owner');
  expect(grid.firstChild).not.toBe(roots[0]);
  list.destroy();
});
test('render requests are coalesced per view into a single animation frame', () => {
  const frames = [],
    calls = [],
    render = createRenderPass(
      {
        library: () => calls.push('library'),
        home: () => calls.push('home'),
        upcoming: () => calls.push('upcoming'),
      },
      (fn) => frames.push(fn),
    );
  for (let i = 0; i < 4; i++) {
    render('library');
    render('home');
    render('upcoming');
  }
  expect(frames).toHaveLength(1);
  expect(calls).toEqual([]);
  frames.shift()();
  expect(calls).toEqual(['library', 'home', 'upcoming']);
});

test('changing filters with overlapping titles never duplicates the retained cards', () => {
  const grid = document.createElement('div');
  document.body.replaceChildren(grid);
  const list = createLibraryList({
    grid,
    html: createHTML(window),
    Observer: null,
    cardHTML: (row) => `<article><strong>${row.title}</strong></article>`,
  });
  const rows = [
    { id: 'a', title: 'Watching' },
    { id: 'b', title: 'Completed' },
  ];
  list.render(rows, 'all');
  list.render([rows[0]], 'unwatched');
  expect(grid.children).toHaveLength(1);
  expect(grid.textContent).toBe('Watching');
  list.render(rows, 'all');
  expect([...grid.children].map((node) => node.dataset.libraryId)).toEqual(['a', 'b']);
  list.destroy();
});

test('each new page builds just the new cards, still sanitizes them and patches selected status', () => {
  const grid = document.createElement('div');
  document.body.replaceChildren(grid);
  const html = createHTML(window);
  const built = [];
  const rows = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, title: id, status: 'watching' }));
  const list = createLibraryList({
    grid,
    html,
    batch: 2,
    Observer: null,
    cardHTML: ({ id, status }) => {
      built.push(id);
      return `<article><img src="/welcome/demon-slayer.jpg" onerror="bad()"><select><option value="watching" ${status === 'watching' ? 'selected' : ''}>Po shikoj</option><option value="paused" ${status === 'paused' ? 'selected' : ''}>Në pauzë</option></select></article>`;
    },
  });
  list.render(rows, 'first-user');
  const first = grid.querySelector('img');
  list.append();
  list.append();
  expect(built).toEqual(['a', 'b', 'c', 'd', 'e']);
  expect(grid.querySelector('[onerror]')).toBeNull();
  expect(grid.querySelector('img')).toBe(first);
  const select = grid.querySelector('select');
  select.value = 'paused';
  select.value = 'watching';
  rows[0].status = 'paused';
  list.render(rows, 'first-user');
  expect(select.value).toBe('paused');
  expect(grid.querySelector('img')).toBe(first);
  list.render([], 'first-user');
  expect(grid.childElementCount).toBe(0);
  list.destroy();
});

export function navigationLibrary(size = 100, clock = Date.now()) {
  const anime = [],
    history = [];
  const now = clock - 3600000;
  for (let i = 0; i < size; i++) {
    const id = 'nav-' + i,
      seasonId = 'part-' + i;
    const episodes = i % 5 === 4 ? 0 : 6;
    const watched = Array.from({ length: episodes }, (_, k) => k + 1);
    const at = now - i * 3600000;
    anime.push({
      id,
      title: 'Historia ' + String(i).padStart(4, '0'),
      format: 'TV',
      status: episodes ? 'watching' : 'planning',
      source: 'Manual',
      genre: 'Drama, Aventurë',
      favorite: i % 10 === 0,
      hydrated: true,
      franchiseVersion: '13.1.0',
      cover: 'http://127.0.0.1:8765/welcome/demon-slayer.jpg',
      createdAt: new Date(at - 86400000).toISOString(),
      updatedAt: new Date(at).toISOString(),
      seasons: [
        {
          id: seasonId,
          title: 'Sezoni 1',
          format: 'TV',
          total: 24,
          watched,
          releaseStatus: 'FINISHED',
        },
      ],
    });
    for (const n of watched)
      history.push({
        id,
        seasonId,
        episode: n,
        action: 'watched',
        eventId: id + '-' + n,
        date: new Date(at - (6 - n) * 86400000).toISOString(),
      });
  }
  return { anime, history: history.sort((a, b) => a.date.localeCompare(b.date)), preferences: {} };
}

// Only try a second rendition of the same public artwork.
const working = new Map();
export const artworkSource = (url) => working.get(url) || url;
function alternate(src) {
  if (/[?#]/.test(src)) return src;
  return src
    .replace(/^(https:\/\/uploads\.mangadex\.org\/covers\/.+)\.(256|512)\.jpg$/, '$1')
    .replace(/^(https:\/\/temp\.compsci88\.com\/cover\/)normal\//, '$1small/')
    .replace(
      /^(https:\/\/cdn\.myanimelist\.net\/images\/(?:anime|manga)\/\d+\/\d+)l\.jpg$/,
      '$1.jpg',
    )
    .replace(/^(https:\/\/s4\.anilist\.co\/file\/anilistcdn\/media\/.+\/large\/)bx/, '$1b')
    .replace(/^(https:\/\/image\.tmdb\.org\/t\/p\/)w\d+\//, '$1original/');
}
export function watchArtwork() {
  document.addEventListener(
    'error',
    ({ target: img }) => {
      if (
        !(img instanceof HTMLImageElement) ||
        !img.closest('#reading-view,#detail-body,#ep-detail-body,.at120-card-poster')
      )
        return;
      const src = img.src;
      const next =
        working.get(src) ||
        (img.dataset.cover?.startsWith('https://') && img.dataset.cover !== src
          ? img.dataset.cover
          : alternate(src));
      if (!img.dataset.tried && next !== src) {
        img.dataset.tried = src;
        if (next === img.dataset.cover) {
          const caption = img.parentElement.querySelector('.visual-caption');
          if (caption) caption.textContent = img.alt = 'Posteri i titullit';
          img.src = next;
          return;
        }
        img.addEventListener(
          'load',
          () => {
            if (img.src !== next) return;
            if (working.size >= 256) working.delete(working.keys().next().value);
            working.set(src, next);
          },
          { once: true },
        );
        img.src = next;
        return;
      }
      if (img.dataset.tried) working.delete(img.dataset.tried);
      const caption = img.parentElement.querySelector('.visual-caption');
      if (caption) caption.textContent = 'Fotoja nuk u ngarkua';
      img.classList.add('art-unavailable');
    },
    true,
  );
}

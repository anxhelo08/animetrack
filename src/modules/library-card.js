import { MediaCard } from './media-card.js';
import { seriesProgress } from '../core/series-progress.js';
/** Single card presenter; only read model functions are injected. */
export function createLibraryCard({
  releasedCount,
  statusSelect = () => '',
  movieWatched,
  validPoster,
  mediaKind,
  STATUS,
  count,
  releasedTotal,
  percentage,
  nextSeasonEp,
  hasNewUnwatchedEpisode,
  cover,
  escapeHTML,
  phone,
  releaseYear,
  percentClass,
}) {
  return function libraryCard(a) {
    const kind = mediaKind(a),
      movie = kind === 'movie',
      seen = movie && movieWatched(a),
      mobile = phone(),
      progress = movie ? null : seriesProgress(a, releasedCount),
      progressCopy = progress ? progress.label + ' · ' + progress.detail : '',
      watched = count(a),
      released = releasedTotal(a),
      pct = movie ? (seen ? 100 : 0) : percentage(a),
      canMark = movie || !!nextSeasonEp(a),
      newEpisode = hasNewUnwatchedEpisode(a),
      year = mobile ? null : releaseYear(a);
    const label = movie
      ? seen
        ? 'Regjistro rishikimin'
        : 'Shëno filmin si të parë'
      : 'Shëno episodin tjetër';
    const action = movie ? (seen ? 'movie-rewatch' : 'movie-seen') : 'next';
    const actions = `<div class="card-actions"><button type="button" class="ghost" data-detail="${escapeHTML(a.id)}">${mobile ? 'Detajet' : 'Shiko detajet'}</button><button type="button" class="plus" title="${label}" aria-label="${label} · ${escapeHTML(a.title)}" data-${action}="${escapeHTML(a.id)}" ${canMark ? '' : 'disabled'}>${movie ? (seen ? '↻' : '✓') : '+1'}</button></div>${statusSelect(a)}`;
    const summary = movie ? (seen ? 'Parë' : 'Në listë') : watched + '/' + released + ' ep.';
    return mobile
      ? MediaCard(a, {
          library: true,
          poster: validPoster,
          kind,
          status: STATUS[a.status],
          subtitle: summary,
          meta: [a.year ? String(a.year) : '', progressCopy].filter(Boolean).join(' · '),
          progress: pct,
          actions,
          newEpisode: newEpisode,
          chip: a.rating != null ? '★ ' + a.rating + '/10' : (a.genre || '').split(',')[0],
        })
      : `<article class="anime-card" data-media="${kind}" data-status="${a.status}" data-release-year="${year ?? ''}"><button type="button" class="at120-card-poster" data-detail="${escapeHTML(a.id)}" aria-label="Hap ${escapeHTML(a.title)}">${cover(a, 'poster')}</button><div class="status-badge">${STATUS[a.status]}</div>${newEpisode ? '<span class="anime-new-episode" aria-label="Episod i ri pa parë">NEW · EP</span>' : ''}${a.favorite ? '<div class="favorite-badge">♥</div>' : ''}${a.rating != null ? `<div class="score-badge">★ ${a.rating}/10</div>` : ''}<div class="card-info"><div class="at125-card-year"><span class="at125-year-dot" aria-hidden="true"></span><span>${year == null ? 'Viti i premierës nuk dihet' : 'Premiera · <b>' + year + '</b>'}</span></div><button type="button" class="card-title at120-card-title" data-detail="${escapeHTML(a.id)}" title="${escapeHTML(a.title)}">${escapeHTML(a.title)} ›</button><div class="card-row"><span>${summary}</span><div class="progress"><span class="${percentClass(pct)}"></span></div><span>${movie ? (a.runtime ? escapeHTML(a.runtime) + ' min' : 'Film') : released ? pct + '%' : '—'}</span></div>${progress ? '<p class="series-progress-note" data-series-progress="' + progress.key + '">' + escapeHTML(progressCopy) + '</p>' : ''}${actions}</div></article>`;
  };
}

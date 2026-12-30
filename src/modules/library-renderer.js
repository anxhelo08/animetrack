import { libraryTick, libraryMeasure } from '../core/library-timing.js';
import { createLibrarySelection } from '../core/library-selection.js';
import { libraryWatchTimes } from '../core/watch-progress.js';
export function createLibraryRenderer(ctx) {
  const {
    $,
    STATUS,
    isMovieAnime,
    futureSeasonOf,
    count,
    isLiveMovie,
    activityEpisodes,
    percentage,
    cover,
    escapeHTML,
    releasedTotal,
    nextSeasonEp,
    nextEp,
    genreCounts,
    genresOf,
    libraryList,
    mediaKind,
    openForm,
  } = ctx;
  const selectLibrary = createLibrarySelection({
    ...ctx,
    sortYears: (anime, sort) => window.ATLibraryYear125.sort(anime, sort),
  });
  let renderedLibraryOwner = '',
    renderedLibraryMarkup = '';
  return function render() {
    let { state, filter, search, sort, view, selectedGenre, libraryFocus, libraryProgress, owner } =
      ctx.snapshot();
    const phone = window.ATMobile113.phone();
    if (phone && view !== 'library') return;
    if (phone && $('at113-library-search')) {
      search = $('at113-library-search').value.trim().toLocaleLowerCase();
      ctx.setSearch(search);
    }
    const summaryStart = libraryTick();
    const totals = {
      all: state.anime.length,
      anime: 0,
      tv: 0,
      movie: 0,
      watching: 0,
      completed: 0,
      planning: 0,
      dropped: 0,
      paused: 0,
    };
    for (const a of state.anime) {
      totals[mediaKind(a)]++;
      if (Object.hasOwn(STATUS, a.status)) totals[a.status]++;
    }
    // Desktop-only counters include all-time activity and genres. Neither is
    // shown beside the phone's list, where these scans delay the first frame.
    if (!phone) {
      totals.movies = state.anime.filter(isMovieAnime).length;
      totals.waiting = state.anime.filter((a) => !!futureSeasonOf(a)).length;
      totals.genres = genreCounts().length;
      document
        .querySelectorAll('[data-count]')
        .forEach((el) => (el.textContent = totals[el.dataset.count] || 0));
      $('hero-add').textContent = totals.all ? '+ Shto anime' : '+ Shto animen e parë';
      $('stat-total').textContent = totals.all;
      $('favorite-count').textContent = state.anime.filter((a) => a.favorite).length;
      $('stat-watching').textContent = totals.watching;
      $('stat-completed').textContent = totals.completed;
      $('stat-episodes').textContent = state.anime
        .reduce((s, a) => s + (isLiveMovie(a) ? 0 : count(a)), 0)
        .toLocaleString('sq-AL');
      const weekAgo = Date.now() - 7 * 86400000;
      $('stat-week').textContent =
        '+' + activityEpisodes().filter((e) => e.at >= weekAgo).length + ' gjatë 7 ditëve';
    }
    document.querySelectorAll('[data-filter]').forEach((b) => {
      const key = b.dataset.filter,
        active = key === filter;
      b.classList.toggle('active', active);
      const counter = b.querySelector('.tiny-count');
      if (!counter) return;
      b.setAttribute('aria-pressed', String(active));
      counter.textContent = key === 'all' ? totals.all - totals.planning : totals[key];
    });
    if (owner !== renderedLibraryOwner) {
      renderedLibraryOwner = owner;
      renderedLibraryMarkup = '';
      libraryFocus = 'all';
      libraryProgress = 'all';
      ctx.resetProgress();
      if (phone) {
        $('anime-grid').replaceChildren();
        $('continue-grid').replaceChildren();
      }
    }
    libraryMeasure('summary', summaryStart);
    const selectionStart = libraryTick();
    const watchTimes =
      !phone || !['title', 'progress', 'rating', 'year-new', 'year-old'].includes(sort)
        ? libraryWatchTimes(state.anime, state.history)
        : null;
    if (!phone) {
      const looking = state.anime
        .filter((a) => a.status === 'watching')
        .sort((a, b) => (watchTimes.get(b.id) || 0) - (watchTimes.get(a.id) || 0))
        .slice(0, 3);
      $('continue-section').classList.toggle(
        'hidden',
        looking.length === 0 || filter !== 'all' || !!search,
      );
      window.ATHTML.renderHTML(
        $('continue-grid'),
        looking
          .map(
            (a) =>
              `<article class="continue-card" data-status="${a.status}">${cover(a, 'continue-cover')}<div class="continue-info"><strong title="${escapeHTML(a.title)}">${escapeHTML(a.title)}</strong><span class="meta">${count(a)}/${releasedTotal(a)} episode</span><div class="progress"><span class="${window.ATHTML.percentClass(percentage(a), 'w')}"></span></div><div class="continue-bottom"><button class="ghost" data-detail="${escapeHTML(a.id)}">Detaje</button><button class="episode-pill" data-next="${escapeHTML(a.id)}" ${nextSeasonEp(a) ? '' : 'disabled'}>+ Episodi ${nextEp(a) ?? '✓'}</button></div></div></article>`,
          )
          .join(''),
      );
    }
    const genrePanel = $('genre-controls');
    genrePanel.classList.toggle('hidden', filter !== 'genres');
    if (filter === 'genres') {
      window.ATHTML.renderHTML(
        $('genre-chips'),
        `<button type="button" class="genre-chip ${selectedGenre === 'all' ? 'active' : ''}" data-genre="all">Të gjitha <span>${state.anime.length}</span></button>` +
          genreCounts()
            .map(
              (g) =>
                `<button type="button" class="genre-chip ${g.name.toLocaleLowerCase() === selectedGenre ? 'active' : ''}" data-genre="${escapeHTML(g.name.toLocaleLowerCase())}">${escapeHTML(g.name)} <span>${g.count}</span></button>`,
            )
            .join('') +
          `<button type="button" class="genre-chip ${selectedGenre === '__unknown' ? 'active' : ''}" data-genre="__unknown">Pa zhanër <span>${state.anime.filter((a) => !genresOf(a).length).length}</span></button>`,
      );
    }
    const selection = window.ATUnified119?.selection?.(owner) || 'all';
    const anime = selectLibrary({
      state,
      filter,
      search,
      sort,
      selectedGenre,
      libraryFocus,
      libraryProgress,
      watchTimes,
      selection,
    });
    $('at125-sort-hint').hidden = sort !== 'year-new' && sort !== 'year-old';
    libraryMeasure('selection', selectionStart);
    const commitStart = libraryTick();
    const gridMarkup = anime.length
      ? ''
      : `<div class="empty"><div class="symbol">✦</div><h3>${state.anime.length ? 'Nuk u gjet asnjë anime' : 'Biblioteka jote është bosh'}</h3><p>${state.anime.length ? 'Ndrysho filtrin ose kërkimin.' : 'Shto animen tënde të parë dhe fillo të regjistrosh episodet.'}</p><button class="primary" id="empty-add">+ Shto anime</button></div>`;
    libraryList.render(
      anime,
      JSON.stringify([
        owner,
        phone,
        filter,
        search,
        sort,
        selectedGenre,
        libraryFocus,
        libraryProgress,
        selection,
      ]),
    );
    if (
      !anime.length &&
      (gridMarkup !== renderedLibraryMarkup || !$('anime-grid').childElementCount)
    ) {
      window.ATHTML.renderHTML($('anime-grid'), gridMarkup);
      $('empty-add')?.addEventListener('click', () => openForm());
    }
    renderedLibraryMarkup = gridMarkup;
    ctx.onResults(anime.length);
    window.ATUnified119?.render(state, { filter, totals, owner, total: anime.length });
    window.ATMobile113.libraryUpdate(totals);
    libraryMeasure('commit', commitStart);
  };
}

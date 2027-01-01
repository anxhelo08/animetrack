/** Tabs specialize the existing detail view; the title and resume action remain visible. */
export function createDetailNavigation(ctx) {
  const views = new WeakMap();
  const episodeSelector =
    '.seasons-topline,.season-scroller,.season-banner,.episode-jump,.episode-list,.episode-tools,.at131-franchise,.episode-pages,.season-info,.at140-hidden-parts';
  function attach(root, id, focus) {
    const row = ctx.state().anime.find((row) => row.id === id);
    if (!root || !row) return;
    const owner = ctx.user()?.id || 'guest';
    let view = views.get(root);
    if (!view || view.id !== id || view.owner !== owner) {
      view?.observer?.disconnect();
      view = { id, owner, tab: 'overview', draft: null, observer: null };
      views.set(root, view);
    }
    function notes(host) {
      if (!host || host.querySelector('[data-movie-notes],.detail-personal-notes')) return;
      if (view.draft === null) view.base = row.notes || '';
      const form = document.createElement('form');
      form.className = 'detail-personal-notes reading-panel';
      window.ATHTML.renderHTML(
        form,
        `<h4>Shënimet e mia</h4><label class="reading-field">Mendimet për ${ctx.esc(row.title)}<textarea name="personalNotes" rows="5" maxlength="2500">${ctx.esc(view.draft ?? row.notes ?? '')}</textarea></label><button type="submit" class="primary">Ruaj shënimet</button><button type="button" class="ghost" data-notes-reload hidden>Ngarko shënimin e ruajtur</button><p role="status" data-notes-status></p>`,
      );
      if (host === root) host.append(form);
      else host.prepend(form);
      const input = form.querySelector('textarea'),
        status = form.querySelector('[data-notes-status]'),
        reload = form.querySelector('[data-notes-reload]');
      const current = () =>
        views.get(root) === view &&
        root.contains(form) &&
        (ctx.user()?.id || 'guest') === owner &&
        ctx.state().anime.find((item) => item.id === id);
      form.addEventListener('input', () => {
        view.draft = input.value;
      });
      reload.addEventListener('click', () => {
        const item = current();
        if (!item) return;
        view.base = item.notes || '';
        view.draft = null;
        input.value = view.base;
        reload.hidden = true;
        status.textContent = '';
        input.focus();
      });
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const item = current();
        if (!item) return;
        view.draft = input.value.slice(0, 2500);
        if ((item.notes || '') !== view.base) {
          status.textContent =
            'Shënimi ka ndryshuar ndërkohë. Ngarko versionin e ruajtur përpara redaktimit.';
          reload.hidden = false;
          return;
        }
        const before = { notes: item.notes, updatedAt: item.updatedAt };
        item.notes = view.draft;
        item.updatedAt = new Date().toISOString();
        if (!ctx.save()) {
          Object.assign(item, before);
          status.textContent = 'Shënimi nuk u ruajt. Provo përsëri.';
          return;
        }
        view.base = item.notes;
        view.draft = null;
        status.textContent = 'Shënimet u ruajtën.';
        ctx.toast('Shënimet u ruajtën ✓');
      });
    }
    const settings = root.querySelector('.part-settings');
    if (settings) {
      settings.open = !!view.settings;
      settings.ontoggle = () => {
        if (settings.isConnected) view.settings = settings.open;
      };
      const heading = root.querySelector('.seasons-topline');
      for (const node of root.querySelectorAll(
        '.season-toolbar,.at1210-legend,.season-note,#pro-rewatch',
      ))
        settings.append(node);
      heading?.remove();
    }
    const list = root.querySelector('.episode-list');
    const rows = [...(list?.querySelectorAll('.ep-article') || [])];
    if (rows.length) {
      const first = rows[0].querySelector('[data-season-ep]').dataset;
      const key = first.seasonEp + ':' + first.ep;
      if (focus || view.page !== key) {
        view.filter = '';
        view.expanded = false;
      }
      view.page = key;
      const tools = document.createElement('div'),
        empty = document.createElement('p');
      tools.className = 'episode-tools';
      empty.className = 'episode-empty';
      empty.setAttribute('role', 'status');
      empty.textContent = 'Asnjë episod në këtë faqe me këtë filtër.';
      list.before(tools);
      list.prepend(empty);
      window.ATHTML.renderHTML(
        tools,
        `<select aria-label="Filtro episodet e faqes"><option value="">Të gjitha</option><option value="new">Pa parë</option><option value="seen">Të para</option>${list.querySelector('.at1210-filler') ? '<option value="filler">Filler</option>' : ''}</select><span role="status"></span><button type="button" class="ghost"></button>`,
      );
      const filter = tools.querySelector('select'),
        toggle = tools.querySelector('button');
      filter.value = view.filter;
      function update() {
        view.filter = filter.value;
        let count = 0;
        for (const item of rows) {
          const seen = item.classList.contains('seen');
          item.hidden =
            filter.value === 'new'
              ? seen
              : filter.value === 'seen'
                ? !seen
                : filter.value === 'filler' && !item.classList.contains('at1210-filler');
          if (!item.hidden) count++;
        }
        empty.hidden = count > 0;
        tools.querySelector('span').textContent = count + ' / ' + rows.length;
        toggle.hidden = count <= 6;
        toggle.textContent = view.expanded ? 'Mblidh' : 'Zgjero listën';
        toggle.setAttribute('aria-expanded', String(!!view.expanded));
        list.classList.toggle('folded', !toggle.hidden && !view.expanded);
        const target = focus
          ? rows.find((item) => Number(item.querySelector('[data-ep]').dataset.ep) === focus)
          : list.querySelector('.at140-resume-episode:not([hidden])');
        requestAnimationFrame(() => {
          if (list.isConnected) list.scrollTop = target ? target.offsetTop - 60 : 0;
        });
      }
      filter.onchange = update;
      toggle.onclick = () => {
        view.expanded = !view.expanded;
        update();
      };
      update();
    }
    if (
      window.matchMedia?.('(max-width:760px), (max-width:960px) and (max-height:500px)').matches
    ) {
      view.observer?.disconnect();
      view.observer = null;
      notes(root.querySelector('[data-mobile-panel="reviews"]'));
      return;
    }
    root.classList.add('detail-tabs-enabled');
    if (focus) view.tab = 'episodes';
    function paint() {
      for (const child of root.children) {
        if (
          child.classList.contains('detail-section-tabs') ||
          child.matches('.detail-top,.at150-movie-hero')
        )
          continue;
        const personal =
          child.matches('.detail-personal-notes') || !!child.querySelector('[data-movie-notes]');
        const episodes = child.matches(episodeSelector) || !!child.querySelector('.episode-list');
        const related =
          child.matches('.at134-rich,#pro-rewatch,[data-detail-slot="cast"]') ||
          !!child.querySelector('#movie-collection') ||
          child.classList.contains('at131-franchise');
        child.hidden =
          view.tab === 'overview'
            ? child.classList.contains('detail-personal-notes')
            : view.tab === 'notes'
              ? !personal
              : view.tab === 'episodes'
                ? !episodes
                : view.tab === 'related'
                  ? !related
                  : false;
      }
      const active = root.querySelector('.at131-part.active');
      const track = active?.parentElement;
      if (track?.clientWidth)
        track.scrollLeft = active.offsetLeft - (track.clientWidth - active.offsetWidth) / 2;
      for (const button of root.querySelectorAll('[data-detail-section]')) {
        const chosen = button.dataset.detailSection === view.tab;
        button.classList.toggle('active', chosen);
        button.setAttribute('aria-pressed', String(chosen));
      }
    }
    if (!root.querySelector('.detail-section-tabs')) {
      const nav = document.createElement('nav');
      nav.className = 'detail-section-tabs reading-detail-tabs';
      nav.setAttribute('aria-label', 'Informacioni i titullit');
      window.ATHTML.renderHTML(
        nav,
        [
          ['overview', 'Përmbledhje'],
          ['episodes', row.format === 'MOVIE' ? 'Shikimi' : 'Episodet'],
          ['notes', 'Shënimet e mia'],
          ['related', 'Aktorët dhe rendi'],
        ]
          .map(
            ([key, title]) =>
              `<button type="button" class="ghost" data-detail-section="${key}" aria-pressed="${view.tab === key}">${title}</button>`,
          )
          .join(''),
      );
      const hero = root.querySelector(':scope > .detail-top,:scope > .at150-movie-hero');
      if (hero) hero.after(nav);
      else root.prepend(nav);
      nav.addEventListener('click', (event) => {
        const button = event.target.closest('[data-detail-section]');
        if (button) {
          view.tab = button.dataset.detailSection;
          if (view.tab === 'related')
            root.querySelector('[data-detail-slot="cast"]')?.setAttribute('open', '');
          paint();
        }
      });
    }
    for (const panel of root.querySelectorAll('[data-detail-slot]')) {
      const key = panel.dataset.detailSlot;
      panel.open = !!view[key] || (key === 'cast' && view.tab === 'related');
      panel.ontoggle = () => {
        if (panel.isConnected) view[key] = panel.open;
      };
    }
    notes(root);
    if (!view.observer) {
      view.observer = new MutationObserver(paint);
      view.observer.observe(root, { childList: true });
    }
    paint();
  }
  return { attach };
}

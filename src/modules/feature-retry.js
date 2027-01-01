const key = 'animetrack_feature_retry';
const pages = new Set(['reading', 'news']);

// WebKit can remember a failed module even across a reload. Only retry a
// current build URL emitted by Vite, never a path taken from storage.
let retryPage;
export async function importFeature(page, load) {
  try {
    const module = await load();
    if (retryPage === page) retryPage = undefined;
    return module;
  } catch (error) {
    // A library with existing titles may have started preloading before
    // restoreFeatureRetry ran. Check the hint after that load settles.
    if (retryPage !== page || !pages.has(page)) throw error;
    retryPage = undefined;
    const link = document.head.querySelector(`link[rel="modulepreload"][href*="/assets/${page}."]`);
    if (!link) throw error;
    const url = new URL(link.href);
    if (
      url.origin !== location.origin ||
      /^\/assets\/(reading|news)\.[\w-]+\.js$/.exec(url.pathname)?.[1] !== page
    )
      throw error;
    const styles = document.head.querySelector(`link[rel="stylesheet"][href*="/assets/${page}."]`);
    if (!styles?.sheet) throw error;
    return import(/* @vite-ignore */ url.pathname + '?retry=1');
  }
}

// Failed ES module downloads may remain cached as failures until a document reload.
export function retryFeature(ctx, page, browser = window) {
  if (!pages.has(page)) return false;
  if (ctx.canReload && !ctx.canReload()) {
    ctx.toast('Ruajtja është ende aktive. Prit pak dhe provo përsëri.');
    return false;
  }
  try {
    browser.sessionStorage.setItem(key, JSON.stringify({ page, owner: ctx.user()?.id || 'guest' }));
  } catch {
    /* Reload still works when session storage is unavailable. */
  }
  browser.location.reload();
  return true;
}

export function restoreFeatureRetry(ctx, browser = window) {
  try {
    const retry = JSON.parse(browser.sessionStorage.getItem(key) || 'null');
    browser.sessionStorage.removeItem(key);
    if (pages.has(retry?.page) && retry.owner === (ctx.user()?.id || 'guest')) {
      retryPage = retry.page;
      ctx.navigate(retry.page);
    }
  } catch {
    /* An invalid navigation hint never blocks startup. */
  }
}

/**
 * Hash router: #/products?stock=alert → route "/products", query { stock: "alert" }.
 * Hash routing needs no server configuration, so the app works from
 * any static server (Flask, `python -m http.server`, Live Server…).
 *
 * A page module exports:
 *   { title, icon, mount(container, { query, navigate }) → cleanup?() }
 */
export function createRouter({ routes, fallback = '/dashboard', onChange }) {
  let cleanup = null;
  let current = null;

  const parse = () => {
    const hash = window.location.hash.replace(/^#/, '') || fallback;
    const [path, search = ''] = hash.split('?');
    return { path: path || fallback, query: Object.fromEntries(new URLSearchParams(search)) };
  };

  const navigate = (path) => { window.location.hash = path; };

  let navId = 0;

  async function resolve() {
    const { path, query } = parse();
    const page = routes[path];
    if (!page) { navigate(fallback); return; }
    if (typeof cleanup === 'function') { try { cleanup(); } catch (err) { console.error(err); } }
    cleanup = null;
    current = path;
    const id = ++navId;
    onChange?.({ path, page, query });

    // Each navigation renders into its own fresh container, so a slow page that
    // finishes loading after the user has already moved on can never overwrite
    // the new page (it only writes into its detached container).
    const outlet = document.getElementById('page-root');
    const container = document.createElement('div');
    container.className = 'page-view';
    outlet.replaceChildren(container);

    try {
      const pageCleanup = await page.mount(container, { query, navigate });
      if (id === navId) cleanup = pageCleanup;
      else if (typeof pageCleanup === 'function') pageCleanup(); // navigated away meanwhile
    } catch (err) {
      console.error(`[router] failed to mount ${path}`, err);
    }
  }

  window.addEventListener('hashchange', resolve);
  return { start: resolve, navigate, get current() { return current; } };
}

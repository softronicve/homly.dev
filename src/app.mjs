import { Homly, HomlyComponent, HomlyRouter } from 'homly';
import { registerComponents } from './components.mjs';
import { startup } from './client-state.mjs';
import { pages } from './site.mjs';
import { register as registerProperties } from './demos/inmuebles.mjs';
import { register as registerReservation } from './demos/reserva.mjs';
import { register as registerBoard } from './demos/leads.mjs';
import { register as registerCart } from './demos/carrito.mjs';
import { register as registerHydration } from './demos/hidratacion.mjs';
import { register as registerDirectives } from './demos/directivas.mjs';

class DocRouter extends HomlyRouter {
  handleRoute(path) {
    const canonical = path.replace(/\/index\.html$/, '').replace(/\/+$/, '') || '/';
    return super.handleRoute(pages.some((page) => page.path === canonical) ? canonical : '/404');
  }

  prefetch(path) {
    super.prefetch(path);
    const page = pages.find((item) => item.path === path.replace(/\/$/, '') || item.path === path);
    if (page) void Homly.loadTemplate(page.fragment).catch(() => {});
  }

  async navigate(to) {
    const previous = this.current;
    await super.navigate(to);
    const page = this.alive.get(this.current)?.el;
    await page?.ready;
    if (page !== this.alive.get(this.current)?.el) return;
    if (!location.hash) {
      if (previous !== this.current) document.getElementById('content').focus({ preventScroll: true });
      return;
    }
    let hash;
    try { hash = decodeURIComponent(location.hash.slice(1)); } catch { return; }
    const anchor = page?.querySelector('#' + CSS.escape(hash));
    if (anchor) requestAnimationFrame(() => anchor.scrollIntoView());
  }
}

const changes = [];
const collect = (records) => {
  for (const record of records) changes.push({
    type: record.type,
    target: record.target.nodeName,
    attribute: record.attributeName,
  });
};
const observer = new MutationObserver(collect);
observer.observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });
const prerendered = [...document.querySelectorAll('[data-homly-ssr]')];

registerBoard();
registerProperties();
registerReservation();
registerCart();
registerHydration();
registerDirectives();
registerComponents();
const router = new DocRouter('outlet', { keepAlive: true });
router.add('/', 'home-page');
router.add('/guia/:slug', 'guide-page');
router.add('/referencia/errores', 'errors-page');
router.add('/ejemplos', 'examples-page');
router.add('/404', 'missing-page');
router.start();

await Promise.all(prerendered.filter((element) => element instanceof HomlyComponent).map((element) => element.ready));
collect(observer.takeRecords());
observer.disconnect();
document.dispatchEvent(new CustomEvent('docs:hydrated', { detail: { mutations: changes.length, changes } }));
startup.resolve({ initial: router.current });
document.documentElement.classList.add('enhanced-ui');

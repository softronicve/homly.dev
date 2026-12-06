import { Homly, HomlyComponent } from 'homly';
import { startup, ui } from './client-state.mjs';
import { metadata, pages } from './site.mjs';

const normalize = (text) => text.toLocaleLowerCase('es').normalize('NFD').replace(/\p{Diacritic}/gu, '');
const missing = pages.find(({ section }) => section === '404');
const routeInfo = (path) => pages.find((page) => page.path === path) ?? missing;
const announce = (message) => { document.getElementById('announcement').textContent = message; };

async function copy(button) {
  const source = button.closest('figure, [role="tabpanel"]').querySelector('code').textContent;
  try {
    await navigator.clipboard.writeText(source);
    announce('Código copiado');
    button.textContent = 'Copiado';
  } catch {
    announce('No se pudo acceder al portapapeles. Puedes seleccionar y copiar el código.');
    button.closest('figure, [role="tabpanel"]').querySelector('pre').focus();
  }
}

class DocShell extends HomlyComponent {
  get globalStores() { return [ui]; }
  get styles() { return ':scope { display: block; }'; }

  onMount() {
    document.addEventListener('keydown', (event) => {
      if (!event.defaultPrevented && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        this.querySelector('doc-search-modal').open();
      }
    }, { signal: this.signal });
    ui.signals.theme.subscribe((theme) => {
      const root = document.documentElement;
      if (theme === 'system') {
        if (root.hasAttribute('data-theme')) delete root.dataset.theme;
      } else if (root.dataset.theme !== theme) root.dataset.theme = theme;
    }, this.signal);
  }

  get actions() {
    return {
      openSearch: () => this.querySelector('doc-search-modal').open(),
      cycleTheme: () => {
        const choices = ['system', 'light', 'dark'];
        const theme = choices[(choices.indexOf(ui.state.theme) + 1) % choices.length];
        ui.state.theme = theme;
        try { localStorage.setItem('homly-theme', theme); } catch { /* preferencia de esta visita */ }
        const label = { system: 'del sistema', light: 'claro', dark: 'oscuro' }[theme];
        announce('Tema ' + label);
      },
    };
  }
}

class DocSidebar extends HomlyComponent {
  get globalStores() { return [ui]; }
  get styles() { return 'a[aria-current="page"] { font-weight: 650; }'; }

  onMount() {
    ui.signals.currentPath.subscribe((path) => {
      for (const link of document.querySelectorAll('doc-sidebar a[data-router-link], .top-links a')) {
        const active = link.pathname === path;
        if (active && !link.hasAttribute('aria-current')) link.setAttribute('aria-current', 'page');
        if (!active && link.hasAttribute('aria-current')) link.removeAttribute('aria-current');
      }
    }, this.signal);
  }
}

class DocSearchModal extends HomlyComponent {
  #store;
  #returnTo;
  #loaded = false;
  get globalStores() { return [ui]; }
  get styles() { return 'dialog::backdrop { background: rgb(12 20 25 / .66); }'; }

  get store() {
    if (this.#store) return this.#store;
    const store = this.#store = Homly.createStore({ query: '', index: [], loading: false, failed: false });
    store.computed('matches', ['query', 'index'], (query, index) => {
      const terms = normalize(query.trim()).split(/\s+/).filter(Boolean);
      if (!terms.length) return index.filter((entry) => !entry.path.includes('#')).slice(0, 8);
      return index.filter((entry) => terms.every((term) => entry.find.includes(term)))
        .sort((a, b) => Number(terms.every((term) => b.name.includes(term))) -
          Number(terms.every((term) => a.name.includes(term)))).slice(0, 12);
    });
    store.computed('hideLoading', ['loading'], (loading) => !loading);
    store.computed('hideFailure', ['failed'], (failed) => !failed);
    store.computed('hideEmpty', ['index', 'matches'], (index, matches) => !index.length || matches.length > 0);
    return store;
  }

  onMount() {
    ui.signals.search.subscribe((query) => { this.store.state.query = query; }, this.signal);
    const dialog = this.querySelector('dialog');
    dialog.addEventListener('close', () => this.#returnTo?.focus(), { signal: this.signal });
    dialog.addEventListener('keydown', (event) => {
      if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
      const options = [...dialog.querySelectorAll('.search-results a')];
      if (!options.length) return;
      const offset = event.key === 'ArrowDown' ? 1 : -1;
      const current = options.indexOf(document.activeElement);
      const next = current < 0 ? (offset > 0 ? 0 : options.length - 1) : (current + offset + options.length) % options.length;
      event.preventDefault();
      options[next].focus();
    }, { signal: this.signal });
  }

  async open() {
    const dialog = this.querySelector('dialog');
    if (dialog.open) return;
    this.#returnTo = document.activeElement;
    dialog.showModal();
    dialog.querySelector('input').focus();
    if (!this.#loaded && !this.store.state.loading) await this.#load();
  }

  async #load() {
    const { state } = this.store;
    state.failed = false;
    state.loading = true;
    try {
      const response = await fetch('/search.json', { signal: this.signal });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const entries = await response.json();
      state.index = entries.map((entry) => ({
        ...entry, name: normalize(entry.title),
        find: normalize([entry.title, entry.description, entry.keywords].join(' ')),
      }));
      this.#loaded = true;
    } catch {
      state.failed = true;
    } finally {
      state.loading = false;
    }
  }

  get actions() {
    return {
      closeSearch: () => this.querySelector('dialog').close(),
      select: () => { this.#returnTo = null; this.querySelector('dialog').close(); },
    };
  }
}

class CodeSandboxTabs extends HomlyComponent {
  get styles() { return '[role="tab"]:focus-visible { outline-offset: -3px; }'; }

  #select(tab) {
    for (const option of this.querySelectorAll('[role="tab"]')) {
      const selected = option === tab;
      option.setAttribute('aria-selected', String(selected));
      option.tabIndex = selected ? 0 : -1;
      this.querySelector('#' + CSS.escape(option.getAttribute('aria-controls'))).hidden = !selected;
    }
    tab.focus();
  }

  onMount() {
    const bar = this.querySelector('[role="tablist"]');
    bar.addEventListener('keydown', (event) => {
      const tabs = [...bar.querySelectorAll('[role="tab"]')];
      const current = tabs.indexOf(event.target);
      const targets = {
        ArrowRight: (current + 1) % tabs.length,
        ArrowLeft: (current - 1 + tabs.length) % tabs.length,
        Home: 0, End: tabs.length - 1,
      };
      if (!Object.hasOwn(targets, event.key)) return;
      event.preventDefault();
      this.#select(tabs[targets[event.key]]);
    }, { signal: this.signal });
  }

  get actions() { return { copy, chooseTab: (tab) => this.#select(tab) }; }
}

class SignalInspector extends HomlyComponent {
  #store;
  get store() {
    return this.#store ??= Homly.createStore(Homly.initial(this, { updates: 0, snapshot: '{}' }));
  }

  async onMount() {
    const host = this.closest('[data-demo]');
    await host.ready;
    if (this.signal.aborted) return;
    const { signals } = host.inspectedStore ?? host.store;
    const keys = host.inspectKeys;
    let queued = false;
    let primed = false;
    const update = () => {
      if (!primed) return;
      this.store.state.updates += 1;
      if (queued) return;
      queued = true;
      queueMicrotask(() => {
        queued = false;
        const snapshot = Object.fromEntries(keys.map((key) => [key, signals[key].get()]));
        this.store.state.snapshot = JSON.stringify(snapshot, null, 2);
      });
    };
    for (const key of keys) signals[key].subscribe(update, this.signal);
    primed = true;
  }
}

class ErrorReference extends HomlyComponent {
  #store;
  get store() {
    if (this.#store) return this.#store;
    const store = this.#store = Homly.createStore(Homly.initial(this, { rows: [], query: '' }));
    store.computed('visible', ['query', 'rows'], (query, rows) => rows.filter(({ id, description }) =>
      normalize(id + ' ' + description).includes(normalize(query.trim()))));
    store.computed('summary', ['visible'], (rows) => rows.length === 1 ? '1 código' : rows.length + ' códigos');
    return store;
  }
}

class Page extends HomlyComponent {
  #activation = 0;
  get page() { return routeInfo(this.path); }
  get templateUrl() { return this.page.fragment; }
  get actions() { return { copy }; }

  onActivate() {
    const activation = ++this.#activation;
    void startup.promise.then(async ({ initial }) => {
      if (activation !== this.#activation) return;
      const page = this.page;
      if (page.path !== initial || document.title !== metadata(page).title) Homly.head(metadata(page));
      const noindex = document.head.querySelector('meta[name="robots"]');
      if (page.section === '404' && !noindex) Homly.head({ robots: 'noindex' });
      if (page.section !== '404' && noindex) Homly.head({ robots: null });
      ui.state.currentPath = page.path;
      const catalog = this.querySelector('property-search');
      if (catalog) {
        await catalog.ready;
        if (activation === this.#activation) catalog.activateQuery();
      }
    });
  }

  onDeactivate() {
    this.#activation += 1;
    this.querySelector('property-search')?.deactivateQuery();
  }
}

export function registerComponents() {
  customElements.define('doc-shell', DocShell);
  customElements.define('doc-sidebar', DocSidebar);
  customElements.define('doc-search-modal', DocSearchModal);
  customElements.define('code-sandbox-tabs', CodeSandboxTabs);
  customElements.define('signal-inspector', SignalInspector);
  customElements.define('error-reference', ErrorReference);
  customElements.define('home-page', class extends Page { get path() { return '/'; } });
  customElements.define('guide-page', class extends Page { get path() { return '/guia/' + this.getAttribute('slug'); } });
  customElements.define('errors-page', class extends Page { get path() { return '/referencia/errores'; } });
  customElements.define('examples-page', class extends Page { get path() { return '/ejemplos'; } });
  customElements.define('missing-page', class extends Page { get path() { return '/404'; } });
}

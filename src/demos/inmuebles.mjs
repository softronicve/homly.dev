import { Homly, HomlyComponent } from 'homly';
import { propertiesSeed, queryDefaults, queryKeys, selectListings, wait } from './data.mjs';

class PropertySearch extends HomlyComponent {
  #store;
  #query;
  #resource;
  #requests = 0;
  inspectKeys = ['city', 'min', 'max', 'tipo', 'sort', 'resultsLoading', 'aborted', 'late'];

  get store() {
    if (this.#store) return this.#store;
    const store = this.#store = Homly.createStore(Homly.initial(this, propertiesSeed));
    this.#resource = store.resource('results', [...queryKeys, 'delay', 'disorder', 'fail'],
      async (city, min, max, types, sort, delay, disorder, fail, { signal }) => {
        const number = ++this.#requests;
        const latency = Math.min(3000, Math.max(0, delay ?? 0));
        const countAbort = () => { store.state.aborted += 1; };
        signal.addEventListener('abort', countAbort, { once: true });
        try {
          // El transporte simulado ignora abort en el modo desordenado.
          await wait(disorder && number % 2 === 1 ? latency * 2 + 200 : latency, disorder ? null : signal);
          if (signal.aborted) store.state.late += 1;
          if (fail) throw new Error('La conexión simulada falló');
          return selectListings(city, min, max, types, sort);
        } finally {
          signal.removeEventListener('abort', countAbort);
        }
      }, { debounce: 150, initial: store.state.results });
    store.computed('status', ['resultsLoading', 'resultsError', 'results'], (loading, error, results) => {
      if (loading) return 'Cargando… Se conservan los resultados anteriores.';
      if (error) return error.message + '. Se conserva la última búsqueda correcta.';
      return results.length + (results.length === 1 ? ' propiedad' : ' propiedades');
    });
    store.computed('hideEmpty', ['resultsLoading', 'results'], (loading, results) => loading || results.length > 0);
    return store;
  }

  activateQuery() {
    if (this.#query) return;
    this.#query = new AbortController();
    for (const key of queryKeys) {
      if (JSON.stringify(this.store.state[key]) !== JSON.stringify(queryDefaults[key])) {
        this.store.state[key] = queryDefaults[key];
      }
    }
    Homly.bindQuery(this.store, queryKeys, this.#query.signal);
  }

  deactivateQuery() {
    this.#query?.abort();
    this.#query = null;
  }

  onUnmount() { this.deactivateQuery(); }
  get actions() { return { refresh: () => this.#resource.refresh() }; }
}

export function register() { customElements.define('property-search', PropertySearch); }

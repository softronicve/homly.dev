import { Homly, HomlyComponent } from 'homly';
import { startup } from '../client-state.mjs';
import { hydrationSeed } from './data.mjs';

class HydrationDemo extends HomlyComponent {
  #store;
  #measuring = false;
  inspectKeys = ['count', 'rows'];
  get store() { return this.#store ??= Homly.createStore(Homly.initial(this, hydrationSeed)); }

  async connectedCallback() {
    if (this.#measuring) return super.connectedCallback();
    this.#measuring = true;
    let mutations = 0;
    const observer = new MutationObserver((records) => { mutations += records.length; });
    observer.observe(this, { subtree: true, childList: true, attributes: true, characterData: true });
    await super.connectedCallback();
    mutations += observer.takeRecords().length;
    observer.disconnect();
    await startup.promise;
    this.store.state.measured = String(mutations);
  }

  get actions() {
    return {
      increment: () => { this.store.state.count += 1; },
      reverse: () => { this.store.state.rows = this.store.state.rows.toReversed(); },
    };
  }
}

export function register() { customElements.define('hydration-demo', HydrationDemo); }

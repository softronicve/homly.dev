import { Homly, HomlyComponent } from 'homly';
import { directivesSeed } from './data.mjs';

class DirectiveDemo extends HomlyComponent {
  #store;
  inspectKeys = ['text', 'visible', 'selected', 'entries'];
  get store() { return this.#store ??= Homly.createStore(Homly.initial(this, directivesSeed)); }
  get actions() {
    return {
      toggle: () => { this.store.state.selected = !this.store.state.selected; },
      reverse: () => { this.store.state.entries = this.store.state.entries.toReversed(); },
    };
  }
}

export function register() { customElements.define('directive-demo', DirectiveDemo); }

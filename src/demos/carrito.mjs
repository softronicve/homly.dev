import { Homly, HomlyComponent } from 'homly';
import { cart } from '../client-state.mjs';
import { products } from './data.mjs';

class CartSummaryBadge extends HomlyComponent {
  get globalStores() { return [cart]; }
}

class ProductCatalog extends HomlyComponent {
  #store;
  inspectKeys = ['items', 'count', 'total'];
  get inspectedStore() { return cart; }
  get globalStores() { return [cart]; }
  get store() { return this.#store ??= Homly.createStore(Homly.initial(this, { products })); }

  get actions() {
    return {
      add: (_, { item }) => {
        const product = products.find(({ id }) => id === item.state.id);
        cart.state.items = [...cart.state.items, product];
      },
      clear: () => { cart.state.items = []; },
      remove: () => { cart.state.items = cart.state.items.slice(0, -1); },
    };
  }
}

export function register() {
  customElements.define('cart-summary-badge', CartSummaryBadge);
  customElements.define('product-catalog', ProductCatalog);
}

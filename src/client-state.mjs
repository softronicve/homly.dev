import { Homly } from 'homly';
import { cartSeed, money } from './demos/data.mjs';

export const startup = Promise.withResolvers();
export const ui = Homly.createStore({
  theme: document.documentElement.dataset.theme ?? 'system',
  search: '',
  currentPath: location.pathname.replace(/\/index\.html$/, '').replace(/\/+$/, '') || '/',
});
export const cart = Homly.createStore({ items: [], ...cartSeed });
cart.computed('count', ['items'], (items) => items.length);
cart.computed('total', ['items'], (items) => money(items.reduce((total, item) => total + item.price, 0)));

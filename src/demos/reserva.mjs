import { Homly, HomlyComponent } from 'homly';
import { money, reservationSeed, wait } from './data.mjs';

const validate = {
  customer: (value) => value.trim().length >= 3 ? '' : 'Escribe al menos 3 caracteres.',
  email: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? '' : 'Escribe un correo válido.',
  amount: (value) => Number.isFinite(value) && value > 0 ? '' : 'Escribe un importe mayor que cero.',
  rate: (value) => Number.isFinite(value) && value > 0 ? '' : 'Escribe una tasa mayor que cero.',
};

class ReservationForm extends HomlyComponent {
  #store;
  inspectKeys = ['amount', 'currency', 'rate', 'quote', 'submitted', 'status'];

  get store() {
    if (this.#store) return this.#store;
    const store = this.#store = Homly.createStore(Homly.initial(this, reservationSeed));
    store.computed('quote', ['amount', 'currency', 'rate'], (amount, currency, rate) =>
      money((amount ?? 0) * (currency === 'VES' ? (rate ?? 0) : 1), currency));
    for (const [key, validator] of Object.entries(validate)) {
      store.computed(key + 'Error', [key, 'submitted'], (value, submitted) => submitted ? validator(value) : '');
    }
    return store;
  }

  onMount() {
    this.addEventListener('homly:action-error', (event) => {
      if (event.target === this) this.store.state.status = 'Error de red simulado. Puedes reintentar.';
    }, { signal: this.signal });
  }

  get actions() {
    return {
      reserve: (form) => form.querySelector('button[type="submit"]').click(),
      send: (button) => {
        const { state } = this.store;
        state.submitted = true;
        const invalid = Object.keys(validate).find((key) => state[key + 'Error']);
        if (invalid) {
          state.status = 'Revisa los campos marcados.';
          button.form.elements.namedItem(invalid)?.focus();
          return;
        }
        return this.#send(state.quote, state.delay, state.fail);
      },
    };
  }

  async #send(quote, delay, fail) {
    this.store.state.status = 'Enviando la reserva simulada…';
    await wait(Math.min(3000, Math.max(0, delay ?? 0)));
    if (fail) throw new Error('Red no disponible');
    this.store.state.status = 'Reserva simulada confirmada por ' + quote + '.';
  }
}

export function register() { customElements.define('reservation-form', ReservationForm); }

import { Homly, HomlyComponent } from 'homly';
import { boardSeed, wait } from './data.mjs';

class LeadNote extends HomlyComponent {
  #store = Homly.createStore({ note: '' });
  get store() { return this.#store; }
}

class LeadBoard extends HomlyComponent {
  #store;
  inspectKeys = ['esAdmin', 'leads', 'status'];
  get store() { return this.#store ??= Homly.createStore(Homly.initial(this, boardSeed)); }

  get actions() {
    const { state } = this.store;
    return {
      advance: (_, { item }) => {
        const { id, stage } = item.state;
        const next = stage === 'Nuevo' ? 'Contactado' : 'Nuevo';
        item.state.stage = next;
        state.leads = state.leads.map((lead) => lead.id === id ? { ...lead, stage: next } : lead);
        state.status = id + ' cambió a ' + next;
      },
      reverse: () => {
        state.leads = state.leads.toReversed();
        state.status = 'Orden invertido. Las notas siguen en su fila.';
      },
      remove: async (_, { item }) => {
        if (!state.esAdmin) return;
        const { id } = item.state;
        await wait(Math.min(3000, Math.max(0, state.delay ?? 0)));
        if (!state.esAdmin) {
          state.status = 'Se canceló el borrado porque cambió el permiso.';
          return;
        }
        state.leads = state.leads.filter((lead) => lead.id !== id);
        state.status = 'Oportunidad ' + id + ' eliminada';
      },
    };
  }
}

export function register() {
  customElements.define('lead-note', LeadNote);
  customElements.define('lead-board', LeadBoard);
}

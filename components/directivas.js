import { HomlyComponent, Homly } from 'homly';

/**
 * Buscador de directivas de homly.
 *
 * Es la isla principal de la landing y hace doble trabajo: documenta las directivas
 * y, al mismo tiempo, es el ejemplo corriendo de cómo se filtra un listado con homly
 * —`data-model` + `computed` + `data-for`— con el filtro espejado en `?q=` para que
 * un resultado se pueda compartir por link.
 */
const DIRECTIVAS = [
  { nombre: 'data-bind',       desc: 'Escribe el valor de la señal en el texto del elemento.' },
  { nombre: 'data-if',         desc: 'Muestra u oculta el elemento según el valor.' },
  { nombre: 'data-bind-class', desc: 'Agrega o quita una clase: "clase:clave".' },
  { nombre: 'data-bind-attr',  desc: 'Enlaza un atributo, por ejemplo href: "atributo:clave".' },
  { nombre: 'data-model',      desc: 'Doble vía en input, textarea, select y checkbox.' },
  { nombre: 'data-action',     desc: 'Conecta un click con actions[nombre].' },
  { nombre: 'data-loading-text', desc: 'Estado de carga automático mientras corre una acción async.' },
  { nombre: 'data-for',        desc: 'Renderiza una lista desde un array, reusando nodos por data-key.' },
];

class Directivas extends HomlyComponent {
  get basePath() { return import.meta.url; }
  get templateUrl() { return './directivas.html'; }
  get styleUrl() { return './directivas.css'; }

  get store() {
    return (this._store ??= (() => {
      const store = Homly.createStore({ q: '', directivas: DIRECTIVAS });

      // El filtro vive en la URL: /?q=bind se puede compartir y sobrevive un F5.
      Homly.bindQuery(store, ['q'], this.signal);

      store.computed('visibles', ['directivas', 'q'], (lista, q) => {
        const t = q.trim().toLowerCase();
        return t ? lista.filter(d => (d.nombre + ' ' + d.desc).toLowerCase().includes(t)) : lista;
      });
      store.computed('cuenta', ['visibles'], v => String(v.length));
      store.computed('sinResultados', ['visibles'], v => v.length === 0);

      return store;
    })());
  }

  get actions() {
    return { limpiar: () => { this.store.state.q = ''; } };
  }
}

customElements.define('homly-directivas', Directivas);

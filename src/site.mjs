export const origin = 'https://homly.dev';
export const brand = 'homly.js';
export const guides = [
  { slug: 'inicio', title: 'Primeros pasos', description: 'Instala homly.js con un import map, integridad SRI y tipos de TypeScript.' },
  { slug: 'reactividad', title: 'Reactividad', description: 'Modela estado con señales, valores derivados y suscripciones cancelables.' },
  { slug: 'directivas', title: 'Directivas', description: 'Enlaza el DOM con atributos declarativos e inspecciona cada actualización.' },
  { slug: 'datos-y-url', title: 'Datos y URL', description: 'Gestiona consultas asíncronas y comparte filtros a través de la URL.' },
  { slug: 'router-y-spa', title: 'Router y SPA', description: 'Navega entre islas con parámetros, precarga y vistas persistentes.' },
  { slug: 'ssr-universal', title: 'SSR universal', description: 'Renderiza en el servidor con Rust, WASM, C-ABI o PHP 8.4 y adopta el HTML en el navegador.' },
  { slug: 'seguridad-y-csp', title: 'Seguridad y CSP', description: 'Aplica una CSP estricta, valida URLs por contexto y verifica los artefactos.' },
];

export const examples = [
  { id: 'inmuebles', tag: 'property-search', title: 'Catálogo inmobiliario', api: 'bindQuery · resource', description: 'Comparte filtros y comprueba qué pasa cuando una respuesta llega tarde.' },
  { id: 'reserva', tag: 'reservation-form', title: 'Reserva multimoneda', api: 'data-model · computed', description: 'Cotiza un importe en USD o bolívares y prueba un fallo de red durante la reserva.' },
  { id: 'leads', tag: 'lead-board', title: 'Mesa de operaciones', api: 'data-for · ctx.item', description: 'Edita y reordena oportunidades sin perder la identidad de cada fila.' },
  { id: 'carrito', tag: 'product-catalog', title: 'Carrito entre islas', api: 'globalStores', description: 'Añade productos y observa el total en otra isla, en la barra superior.' },
  { id: 'hidratacion', tag: 'hydration-demo', title: 'Hidratación SSR', api: 'MutationObserver', description: 'Inspecciona el HTML recibido y mide las mutaciones al hidratar.' },
];

const page = (path, title, description, section, slug) =>
  ({ path, title, description, section, slug, fragment: '/fragments/' + (slug ?? section) + '.html' });

export const pages = [
  page('/', 'Web Components reactivos, sin build', 'Web Components, señales y SSR universal con homly.js. Explora la documentación y cinco ejemplos ejecutables.', 'portada'),
  ...guides.map(({ slug, title, description }) => page('/guia/' + slug, title, description, 'guia', slug)),
  page('/referencia/errores', 'Códigos de error', 'Busca los 11 códigos de diagnóstico de homly.js y consulta qué significa cada uno.', 'errores'),
  page('/ejemplos', 'Ejemplos', 'Cinco ejemplos ejecutables con código fuente, HTML del servidor e inspector de señales.', 'ejemplos'),
  page('/404', 'Página no encontrada', 'La página solicitada no existe.', '404'),
];

export const searchIndex = (errors) => [
  ...pages.filter(({ section }) => section !== '404'),
  ...examples.map(({ id, title, description, api }) => ({
    path: '/ejemplos#' + id, title, description, keywords: api, section: 'ejemplos',
  })),
  ...Object.entries(errors).map(([id, description]) => ({
    path: '/referencia/errores#' + id, title: '[homly ' + id + ']', description, section: 'errores',
  })),
];

export function metadata(page) {
  return {
    title: page.title + ' | ' + brand,
    description: page.description,
    canonical: origin + page.path,
    'og:type': 'website',
    'og:site_name': brand,
    'og:locale': 'es_VE',
    'og:url': origin + page.path,
    'og:title': page.title + ' | ' + brand,
    'og:description': page.description,
    'og:image': origin + '/assets/social.png',
    'og:image:alt': 'homly.js · Web Components con señales',
    'twitter:card': 'summary_large_image',
  };
}

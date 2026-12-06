import { examples, guides, metadata, origin, pages } from './site.mjs';
import { code, escapeHtml, link, protectedBlock, section } from '../scripts/markup.mjs';
import { guideContent } from './guides.mjs';

const github = 'https://github.com/softronicve/homly-framework';
const active = (page, path) => page.path === path ? ' aria-current="page"' : '';
export const routeTag = (page) => ({
  portada: 'home-page', guia: 'guide-page', errores: 'errors-page', ejemplos: 'examples-page', 404: 'missing-page',
})[page.section];

export function layout(page, content, context) {
  const { engine, importMap, metrics } = context;
  const navigation = `
    <nav aria-label="Documentación">
      <details open><summary>Guía</summary><ul>
        ${guides.map(({ slug, title }) => {
          const path = '/guia/' + slug;
          return '<li>' + link(path, title, active(page, path)) + '</li>';
        }).join('')}
      </ul></details>
      <details open><summary>Explorar</summary><ul>
        <li>${link('/ejemplos', 'Ejemplos en vivo', active(page, '/ejemplos'))}</li>
        <li>${link('/referencia/errores', 'Códigos de error', active(page, '/referencia/errores'))}</li>
        <li>${link(github + '/releases/tag/' + metrics.version, 'Notas de la versión ↗')}</li>
      </ul></details>
    </nav>`;
  const sidebar = engine.island('doc-sidebar', navigation + `
    <details class="mobile-nav"><summary>Índice de documentación</summary>${navigation}</details>`, {});
  const search = engine.island('doc-search-modal', `
    <dialog aria-label="Buscar en la documentación">
      <div class="search-header">
        <label class="visually-hidden" for="search-query">Buscar en la documentación</label>
        <input id="search-query" type="search" data-model="search" placeholder="Guías, APIs o códigos Hxxx…" autocomplete="off">
        <button type="button" data-action="closeSearch" aria-label="Cerrar búsqueda">Esc</button>
      </div>
      <ul class="search-results" aria-label="Resultados">
        <template data-for="matches" data-key="path">
          <li><a href="/" data-bind-attr="href:path" data-router-link data-action-default data-action="select">
            <strong data-bind="title"></strong><small data-bind="description"></small>
          </a></li>
        </template>
      </ul>
      <p class="search-message" role="status" data-bind-attr="hidden:hideLoading">Cargando el índice…</p>
      <p class="search-message" role="status" data-bind-attr="hidden:hideEmpty">No encontramos coincidencias.</p>
      <p class="search-message" role="status" data-bind-attr="hidden:hideFailure">No pudimos cargar el índice. Cierra la búsqueda y vuelve a intentarlo.</p>
    </dialog>`, { matches: [], hideLoading: true, hideEmpty: true, hideFailure: true });
  const badge = engine.island('cart-summary-badge',
    '<a href="/ejemplos#carrito" data-router-link>Carrito <span data-bind="count"></span><span class="badge-total" data-bind="total"></span></a>',
    context.cartSeed);
  const shell = engine.island('doc-shell', `
    <a class="skip" href="#content">Saltar al contenido</a>
    <header class="topbar">
      <div class="topbar-inner">
        <a class="brand" href="/" data-router-link><span class="logomark" aria-hidden="true">h.</span><span>homly<span>.js</span></span></a>
        <a class="release" href="${github}/releases/tag/${metrics.version}">${metrics.version}</a>
        <nav class="top-links" aria-label="Principal">
          ${link('/guia/inicio', 'Guía', active(page, '/guia/inicio'))}
          ${link('/ejemplos', 'Ejemplos', active(page, '/ejemplos'))}
          ${link('/referencia/errores', 'Referencia', active(page, '/referencia/errores'))}
        </nav>
        <div class="tools">
          <button class="search-trigger enhanced" type="button" data-action="openSearch"><span>Buscar</span><kbd>Ctrl K</kbd></button>
          %%CART%%
          <button class="theme-button enhanced" type="button" data-action="cycleTheme" aria-label="Cambiar tema"
            title="Cambiar tema"><span aria-hidden="true">◐</span></button>
        </div>
      </div>
    </header>
    <div class="site-grid">%%SIDEBAR%%<main id="content" tabindex="-1"><div id="outlet">%%ROUTE%%</div></main></div>
    <footer class="footer"><div>
      <span>homly.js <span aria-hidden="true">·</span> MIT</span>
      <a href="${github}">GitHub ↗</a><a href="https://homly.blog">Blog ↗</a><a href="https://homly.world">homly.world ↗</a>
    </div></footer>
    %%SEARCH%%
    <p id="announcement" class="visually-hidden" role="status"></p>`, {})
    .replace('%%ROUTE%%', () => content).replace('%%SIDEBAR%%', () => sidebar)
    .replace('%%CART%%', () => badge).replace('%%SEARCH%%', () => search);
  const tags = metadata(page);
  const meta = Object.entries(tags).map(([key, value]) => {
    const safe = escapeHtml(value);
    if (key === 'title') return '<title>' + safe + '</title>';
    if (key === 'canonical') return '<link rel="canonical" href="' + safe + '">';
    return `<meta ${key.startsWith('og:') ? 'property' : 'name'}="${key}" content="${safe}">`;
  }).join('\n');
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${meta}
${page.section === '404' ? '<meta name="robots" content="noindex">' : ''}
<script src="/assets/theme.js"></script>
<link rel="icon" href="/assets/favicon.png">
<link rel="stylesheet" href="/assets/site.css">
<link rel="stylesheet" href="/assets/demo.css">
<link rel="modulepreload" href="/vendor/homly.min.js" crossorigin="anonymous" integrity="${metrics.files['homly.min.js'].integrity}">
${protectedBlock('<script type="importmap">' + importMap + '</script>')}
</head>
<body>
${shell}
<script type="module" src="/modules/app.mjs"></script>
</body>
</html>
`;
}

function hero(metrics, demo) {
  const gzip = new Intl.NumberFormat('es-VE', { maximumFractionDigits: 1 }).format(metrics.gzip / 1000);
  return `<div class="home">
    <section class="hero">
      <div class="hero-main">
        <h1>Web Components reactivos, <em>sin build.</em></h1>
        <p class="lede">Usa señales para enlazar el estado con el DOM y entrega HTML prerenderizado con el motor SSR universal de Homly.</p>
        <div class="hero-actions">${link('/guia/inicio', 'Empezar →', ' class="primary button"')} ${link('/ejemplos', 'Ver ejemplos', ' class="button"')}</div>
      </div>
      ${code(`import { Homly } from 'homly';

const store = Homly.createStore({
  visits: 0
});

store.state.visits += 1;
// Se actualizan los nodos enlazados.`, 'JavaScript · señales')}
    </section>
    <dl class="framework-metrics" aria-label="Métricas de la versión">
      <div><dt>Tamaño minificado</dt><dd>${gzip} KB <small>gzip -9</small></dd></div>
      <div><dt>Dependencias de runtime</dt><dd>${metrics.dependencies}</dd></div>
      <div><dt>Pasos de build para el cliente</dt><dd>0</dd></div>
      <div><dt>Líneas de código fuente</dt><dd>${new Intl.NumberFormat('es-VE').format(metrics.lines)}</dd></div>
    </dl>
    ${section('demostracion', 'Prueba la hidratación', '<p>El contador y las filas llegan en el HTML inicial. Cambia la señal y abre la pestaña SSR HTML para comparar el resultado con la respuesta del servidor.</p>' + demo)}
    ${section('arquitectura', 'Cómo se actualiza el DOM', `<div class="table-scroll"><table><thead><tr><th scope="col">Enfoque</th><th scope="col">Cómo actualiza</th><th scope="col">Cuándo elegirlo</th></tr></thead><tbody>
      <tr><th scope="row">Vanilla DOM</th><td>La aplicación decide qué nodo tocar y cuándo.</td><td>Interacciones pequeñas con control directo.</td></tr>
      <tr><th scope="row">Virtual DOM</th><td>La reconciliación compara representaciones de la vista y aplica cambios al DOM.</td><td>Vistas declarativas que se benefician del ecosistema de un framework.</td></tr>
      <tr><th scope="row">homly.js</th><td>Las señales notifican sus bindings. Las listas reconcilian por clave y reutilizan nodos.</td><td>Componentes HTML con estado localizado o islas sobre páginas del servidor.</td></tr>
      </tbody></table></div>`)}
    ${section('casos', 'Cinco casos de uso', exampleLinks())}
  </div>`;
}

function exampleLinks() {
  return `<ul class="example-links">${examples.map(({ id, title, api }) =>
    `<li><a href="/ejemplos#${id}" data-router-link><span><strong>${title}</strong><small>${api}</small></span><span aria-hidden="true">↗</span></a></li>`,
  ).join('')}</ul>`;
}

function guide(page, context, demo) {
  const { toc, body } = guideContent(page.slug, context);
  const current = guides.findIndex(({ slug }) => slug === page.slug);
  const previous = guides[current - 1];
  const next = guides[current + 1];
  return `<div class="reading-layout">
    <article class="reading">
      <p class="breadcrumb">${link('/guia/inicio', 'Guía')} / ${escapeHtml(page.title)}</p>
      <h1>${escapeHtml(page.title)}</h1>
      <p class="lede">${escapeHtml(page.description)}</p>
      ${body}
      ${demo ? section('en-vivo', 'Directivas en vivo', '<p>Cambia el texto, la visibilidad y el orden para observar los bindings en funcionamiento.</p>' + demo) : ''}
      <nav class="pagination" aria-label="Guías anterior y siguiente">
        ${previous ? link('/guia/' + previous.slug, '← ' + previous.title) : '<span></span>'}
        ${next ? link('/guia/' + next.slug, next.title + ' →') : link('/ejemplos', 'Ejemplos →')}
      </nav>
    </article>
    <aside class="toc"><nav aria-label="En esta página"><p>En esta página</p><ul>${toc}
      ${demo ? '<li><a href="#en-vivo">Directivas en vivo</a></li>' : ''}</ul></nav></aside>
  </div>`;
}

export function routeBody(page, context, demos) {
  const { engine, metrics, errors } = context;
  if (page.section === 'portada') return hero(metrics, demos.hidratacion);
  if (page.section === 'guia') return guide(page, context, page.slug === 'directivas' ? demos.directivas : '');
  if (page.section === 'ejemplos') {
    return `<article class="examples"><p class="breadcrumb">Documentación / Ejemplos</p>
      <h1>Ejemplos en vivo</h1><p class="lede">Prueba cinco casos en el navegador. Cambia a HTML, JS, CSS o SSR HTML para ver y copiar el código de cada uno.</p>
      <nav aria-label="Saltar a un ejemplo">${exampleLinks()}</nav>
      ${examples.map(({ id, title, description }) => section(id, title, '<p>' + description + '</p>' + demos[id])).join('')}</article>`;
  }
  if (page.section === 'errores') {
    const rows = Object.entries(errors).map(([id, description]) => ({ id, description, anchor: '#' + id }));
    const reference = engine.island('error-reference', `
      <label class="error-filter enhanced">Filtrar códigos<input type="search" data-model="query" placeholder="H401 o URL"></label>
      <p role="status" data-bind="summary"></p>
      <dl class="error-list">
        <template data-for="visible" data-key="id">
          <div data-bind-attr="id:id"><dt><a data-bind-attr="href:anchor"><code data-bind="id"></code></a></dt><dd data-bind="description"></dd></div>
        </template>
      </dl>`, { query: '', summary: rows.length + ' códigos', rows, visible: rows });
    return `<article class="reading"><p class="breadcrumb">Documentación / Referencia</p><h1>Códigos de error</h1>
      <p class="lede">Diagnósticos de homly.js ${metrics.version}. Busca por identificador o por el texto del mensaje.</p>
      ${context.placeIsland(reference)}
      <p>Para activar avisos en desarrollo, asigna <code>globalThis.HOM_DEBUG = true</code> antes de montar los componentes. Usa <code>'verbose'</code> para ver trazas de señales.</p></article>`;
  }
  return `<article class="reading"><h1>Página no encontrada</h1><p>Busca en las guías o vuelve a ${link('/', 'la portada')}.</p></article>`;
}

export function sitemap() {
  const urls = pages.filter(({ section }) => section !== '404').map(({ path }) => '<url><loc>' + origin + path + '</loc></url>');
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls.join('') + '</urlset>\n';
}

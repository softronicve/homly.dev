import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { syncFramework, frameworkCache } from './sync-from-framework.mjs';
import { escapeHtml, protect, protectedBlock } from './markup.mjs';
import { layout, routeBody, routeTag, sitemap } from '../src/layout.mjs';
import { examples, pages, searchIndex } from '../src/site.mjs';
import { guideContent } from '../src/guides.mjs';
import {
  boardSeed, cartSeed, directivesSeed, hydrationSeed, products, propertiesSeed, reservationSeed,
} from '../src/demos/data.mjs';

export const output = new URL('../dist/', import.meta.url);
const assets = new URL('../assets/', import.meta.url);
const source = new URL('../src/', import.meta.url);
const read = (name, root = source) => readFile(new URL(name, root), 'utf8');
const write = (name, value) => writeFile(new URL(name, output), value);
const metrics = await syncFramework();
const errors = JSON.parse(await read('vendor/errors.json', frameworkCache));
const officialSsr = await read('ssr.md', frameworkCache);
const { createRenderer } = await import(new URL('renderer.mjs', frameworkCache));
const renderer = createRenderer(await readFile(new URL('homly_ssr.wasm', frameworkCache)));
const engine = {
  island(tag, html, state, attrs = '') {
    return `<${tag} data-homly-ssr${attrs}>${renderer.render(html, state)}</${tag}>`;
  },
};

const importMap = JSON.stringify({
  imports: { homly: '/vendor/homly.min.js' },
  integrity: { '/vendor/homly.min.js': metrics.files['homly.min.js'].integrity },
});
const hash = createHash('sha256').update(importMap).digest('base64');
const headers = {
  'Content-Security-Policy': [
    "default-src 'self'", `script-src 'self' 'sha256-${hash}'`, "style-src 'self'",
    "object-src 'none'", "base-uri 'none'", "frame-ancestors 'none'", "form-action 'self'",
  ].join('; '),
  'Cache-Control': 'no-cache, no-transform',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
};
const context = { engine, importMap, metrics, errors, officialSsr, cartSeed };
const css = await read('demo.css', assets);

function inspector(state, keys) {
  const snapshot = Object.fromEntries(keys.map((key) => [key, state[key]]));
  return engine.island('signal-inspector', `
    <details class="inspector">
      <summary>Inspector de señales <span><output data-bind="updates"></output> actualizaciones</span></summary>
      <pre tabindex="0"><code data-bind="snapshot"></code></pre>
    </details>`, { updates: 0, snapshot: JSON.stringify(snapshot, null, 2) },
  );
}

async function demo(id, tag, state, keys, prefix = id) {
  const html = await read('demos/' + id + '.html');
  const js = await read('demos/' + id + '.mjs');
  const live = engine.island(tag, html, state, ' data-demo')
    .replace('<signal-inspector></signal-inspector>', () => inspector(state, keys));
  const tabs = [['HTML', html], ['JS', js], ['CSS', css], ['SSR HTML', live]];
  const control = (index) => prefix + '-tab-' + index;
  const panel = (index) => prefix + '-code-' + index;
  const controls = tabs.map(([label], index) => `
    <button role="tab" id="${control(index)}" aria-controls="${panel(index)}"
      aria-selected="${index === 0}" tabindex="${index === 0 ? 0 : -1}" data-action="chooseTab" type="button">${label}</button>`).join('');
  const panels = tabs.map(([label, text], index) => protectedBlock(`
    <div role="tabpanel" aria-labelledby="${control(index)}" id="${panel(index)}"${index ? ' hidden' : ''}>
      <div class="sandbox-copy"><button type="button" class="enhanced" data-action="copy" aria-label="Copiar ${label}">Copiar</button></div>
      <pre tabindex="0"><code>${escapeHtml(text.trim())}</code></pre>
    </div>`)).join('');
  const sources = id === 'carrito'
    ? '<a href="/modules/client-state.mjs" download>Store compartido</a>'
    : '<a href="/modules/demos/data.mjs" download>Datos y funciones</a>';
  return engine.island('code-sandbox-tabs', `
    <div class="sandbox">
      <div class="sandbox-source">
        <div class="tab-bar" role="tablist" aria-label="Código del ejemplo">${controls}</div>
        ${panels}
        <p class="source-extra">${sources}</p>
      </div>
      <div class="sandbox-preview"><p class="preview-label"><span class="marker"></span> Vista en vivo</p>%%LIVE%%</div>
    </div>`, {}).replace('%%LIVE%%', () => live);
}

const demos = {
  inmuebles: await demo('inmuebles', 'property-search', propertiesSeed,
    ['city', 'min', 'max', 'tipo', 'sort', 'resultsLoading', 'aborted', 'late']),
  reserva: await demo('reserva', 'reservation-form', reservationSeed,
    ['amount', 'currency', 'rate', 'quote', 'submitted', 'status']),
  leads: await demo('leads', 'lead-board', boardSeed, ['esAdmin', 'leads', 'status']),
  carrito: await demo('carrito', 'product-catalog', { products, ...cartSeed, items: [] }, ['items', 'count', 'total']),
  hidratacion: await demo('hidratacion', 'hydration-demo', hydrationSeed, ['count', 'rows']),
  directivas: await demo('directivas', 'directive-demo', directivesSeed, ['text', 'visible', 'selected', 'entries']),
};
const homeDemo = await demo('hidratacion', 'hydration-demo', hydrationSeed, ['count', 'rows'], 'portada-ssr');

await mkdir(output, { recursive: true });
for (const folder of ['guia/', 'referencia/', 'fragments/', 'modules/demos/']) {
  await mkdir(new URL(folder, output), { recursive: true });
}
await cp(assets, new URL('assets/', output), { recursive: true });
await cp(new URL('vendor/', frameworkCache), new URL('vendor/', output), { recursive: true });
for (const name of ['app.mjs', 'components.mjs', 'client-state.mjs', 'site.mjs',
  'demos/data.mjs', 'demos/directivas.mjs', ...examples.map(({ id }) => 'demos/' + id + '.mjs')]) {
  await cp(new URL(name, source), new URL('modules/' + name, output));
}

for (const page of pages) {
  const islands = [];
  const placeIsland = (html) => '%%ISLAND_' + (islands.push(html) - 1) + '%%';
  const pageDemos = page.path === '/' ? { hidratacion: homeDemo } : demos;
  const body = routeBody(page, { ...context, placeIsland },
    Object.fromEntries(Object.entries(pageDemos).map(([id, html]) => [id, placeIsland(html)])));
  // Renderizamos el límite de la ruta por separado. Cada isla hija ya tiene su propio estado SSR.
  const tag = routeTag(page);
  const attrs = page.slug ? ' slug="' + escapeHtml(page.slug) + '"' : '';
  const route = engine.island(tag, body, {}, attrs)
    .replace(/%%ISLAND_(\d+)%%/g, (_, index) => islands[index]);
  const fragment = route.slice(route.indexOf('>') + 1, route.lastIndexOf('</' + tag + '>'));
  await write(page.fragment.slice(1), protect(protectedBlock(fragment)));
  await write(page.path === '/' ? 'index.html' : page.path.slice(1) + '.html', protect(layout(page, route, context)));
}

const index = searchIndex(errors);
for (const page of pages.filter(({ slug }) => slug)) {
  const markup = guideContent(page.slug, context).body;
  for (const [, id, title, html] of markup.matchAll(/<section id="([^"]+)"><h2>(.*?)<\/h2>([\s\S]*?)<\/section>/g)) {
    const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    index.push({ path: page.path + '#' + id, title, description: page.title, keywords: text, section: 'guia' });
  }
}
await Promise.all([
  write('search.json', JSON.stringify(index)),
  write('sitemap.xml', sitemap()),
  write('robots.txt', 'User-agent: *\nAllow: /\nSitemap: https://homly.dev/sitemap.xml\n'),
  write('_headers', '/*\n' + Object.entries(headers).map(([key, value]) => '  ' + key + ': ' + value).join('\n') + '\n'),
  write('headers.caddy', 'header {\n' + Object.entries(headers).map(([key, value]) => '  ' + key + ' "' + value + '"').join('\n') + '\n}\n'),
]);
console.log(`${pages.length} documentos prerenderizados con homly-framework ${metrics.version}`);

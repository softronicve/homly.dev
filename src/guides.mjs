import { code, escapeHtml, link, section } from '../scripts/markup.mjs';

const cdn = 'https://cdn.jsdelivr.net/gh/softronicve/homly-framework';

function gettingStarted(metrics) {
  const url = cdn + '@' + metrics.version + '/homly.min.js';
  const sri = metrics.files['homly.min.js'].integrity;
  return [
    ['instalacion', 'Carga el módulo', `
      <p>Guarda <code>index.html</code> y <code>app.js</code> en la misma carpeta. Desde allí, ejecuta <code>python -m http.server 8000</code> y abre <code>http://localhost:8000</code>. El navegador resuelve el módulo ESM sin bundler.</p>
      ${code(`<!doctype html>
<html lang="es">
<meta charset="utf-8">
<title>Contador</title>
<link rel="modulepreload" crossorigin="anonymous"
  href="${url}" integrity="${sri}">
<script type="importmap">
{
  "imports": { "homly": "${url}" },
  "integrity": { "${url}": "${sri}" }
}
</script>
<demo-counter></demo-counter>
<script type="module" src="./app.js"></script>
</html>`, 'HTML · index.html')}
      <p>La entrada <code>integrity</code> y el preload verifican el módulo. Actualiza URL y hash juntos. La variante sin minificar usa <code>${metrics.files['homly.js'].integrity}</code>.</p>`],
    ['componente', 'Define tu primer componente', code(`import { Homly, HomlyComponent } from 'homly';

class Counter extends HomlyComponent {
  #store = Homly.createStore({ count: 0 });
  get store() { return this.#store; }
  get template() {
    return () => '<button data-action="next" data-bind="count"></button>';
  }
  get actions() {
    return { next: () => { this.store.state.count += 1; } };
  }
}
customElements.define('demo-counter', Counter);`, 'JS · app.js')],
    ['tipos', 'Activa los tipos en el editor', `
      <p>Descarga <a href="/vendor/homly.d.ts" download>homly.d.ts</a> en <code>types/</code>. El import map sigue resolviendo el módulo en ejecución. TypeScript usa el siguiente mapeo durante la comprobación de tipos.</p>
      ${code(`{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "checkJs": true,
    "noEmit": true,
    "paths": { "homly": ["./types/homly.d.ts"] }
  }
}`, 'JSON · jsconfig.json')}
      <p>Con npm, las entradas públicas son <code>homly-framework</code> y <code>homly-framework/ssr</code>. Para publicar con una política estricta, consulta ${link('/guia/seguridad-y-csp', 'Seguridad y CSP')}.</p>`],
  ];
}

const reactivity = [
  ['senales', 'Señales y estado', `<p><code>Homly.createStore</code> crea una señal por clave declarada. <code>store.state</code> es una vista de lectura y escritura sobre esas señales. Para actualizar un array u objeto, asigna una referencia nueva.</p>
  ${code(`const store = Homly.createStore({ price: 90, units: 2 });
store.state.units += 1;
store.signals.price.set(95);
console.log(store.signals.price.get());`, 'JavaScript')}`],
  ['computed', 'Deriva valores con computed', `<p>Usa <code>computed</code> para cálculos puros. Al cambiar una dependencia, Homly evalúa el resultado y notifica cuando el valor cambia. Una señal computada es de solo lectura.</p>
  ${code(`store.computed('total', ['price', 'units'], (price, units) => price * units);
// Para combinar señales de distintos stores:
const total = Homly.computed([store.signals.price, store.signals.units],
  (price, units) => price * units);`, 'JavaScript')}`],
  ['subscribe', 'Controla efectos con subscribe', `<p>Usa <code>subscribe</code> para efectos externos como actualizar un gráfico. El callback recibe el valor actual al suscribirse. En un componente pasa <code>this.signal</code> para limpiar la suscripción al desmontar.</p>
  ${code(`const lifecycle = new AbortController();
store.signals.total.subscribe((value) => console.log(value), lifecycle.signal);
lifecycle.abort();`, 'JavaScript')}
  <p>En la ${link('/ejemplos#reserva', 'reserva multimoneda')}, cambiar la tasa actualiza el total derivado y el inspector cuenta las notificaciones.</p>`],
];

const directives = [
  ['enlaces', 'Texto, visibilidad y atributos', `<div class="table-scroll"><table><thead><tr><th scope="col">Directiva</th><th scope="col">Contrato</th></tr></thead><tbody>
  <tr><th scope="row"><code>data-bind</code></th><td>Actualiza texto mediante <code>textContent</code>.</td></tr>
  <tr><th scope="row"><code>data-if</code></th><td>Alterna <code>hidden</code> y conserva el nodo.</td></tr>
  <tr><th scope="row"><code>data-bind-class</code></th><td>Acepta pares <code>clase:clave</code> separados por comas.</td></tr>
  <tr><th scope="row"><code>data-bind-attr</code></th><td>Acepta pares <code>atributo:clave</code>. Las URLs se validan según el atributo de destino.</td></tr>
  </tbody></table></div>
  <p>Un enlace puede admitir <code>mailto:</code> mientras un <code>src</code> acepta imágenes raster bajo condiciones específicas. Consulta la ${link('/guia/seguridad-y-csp#urls', 'tabla de URLs permitidas')}.</p>`],
  ['eventos', 'Controles y acciones', `<p><code>data-model</code> sincroniza controles, incluidos grupos de checkboxes que usan arrays. Las acciones se delegan como <code>evento→nombre</code> con sintaxis <code>submit-&gt;guardar</code>. Un botón asíncrono puede declarar <code>data-loading-text</code>. Si falla, el componente emite <code>homly:action-error</code>.</p>
  ${code(`<input type="number" data-model="units" aria-label="Unidades">
<form data-action="submit->guardar">
  <button type="submit">Guardar</button>
</form>
<button data-action="sincronizar" data-loading-text="Procesando…">
  Sincronizar
</button>`, 'HTML')}`],
  ['listas', 'Listas con identidad estable', `<p><code>data-for</code> requiere una raíz y una clave estable por fila. <code>data-index</code> agrega la posición reactiva, desde cero. Las acciones reciben el store de la fila en <code>ctx.item</code> y los bindings pueden leer el store padre si la clave falta en la fila.</p>
  ${code(`<template data-for="leads" data-key="id" data-index="pos">
  <li><b data-bind="pos"></b> <span data-bind="name"></span></li>
</template>`, 'HTML')}
  <p>Homly mantiene la subsecuencia creciente más larga (LIS) de posiciones previas y mueve las filas restantes. Usa <code>moveBefore</code> cuando está disponible. Prueba el reordenamiento en la ${link('/ejemplos#leads', 'mesa de operaciones')}.</p>`],
];

const data = [
  ['resource', 'Controla las consultas asíncronas', `<p>Una consulta publica <code>results</code>, <code>resultsLoading</code> y <code>resultsError</code>. Cambiar dependencias programa otra ejecución. Cuando comienza la nueva consulta, Homly aborta la anterior y descarta respuestas obsoletas aunque el servicio ignore la señal. El último valor exitoso sigue visible durante la carga y si hay un error.</p>
  ${code(`const store = Homly.createStore({ city: '', tipo: [], page: 1 });
Homly.bindQuery(store, ['city', 'tipo', 'page'], this.signal);
const request = store.resource('results', ['city', 'tipo', 'page'],
  async (city, types, page, { signal }) => {
    const query = new URLSearchParams({ city, page: String(page) });
    for (const type of types) query.append('tipo', type);
    const response = await fetch('/api/listings?' + query, { signal });
    if (!response.ok) throw new Error('No pudimos cargar el catálogo');
    return response.json();
  }, { debounce: 180 });`, 'JavaScript')}
  <p>Con <code>{ initial: datosSSR }</code> se omite la consulta automática inicial. <code>request.refresh()</code> permite reintentar desde el estado actual.</p>`],
  ['bindquery', 'Comparte el estado en la URL', `<p><code>bindQuery</code> toma el tipo del valor inicial. <code>page</code> permanece numérico y <code>tipo</code> produce <code>?tipo=casa&amp;tipo=apto</code>. El navegador usa <code>replaceState</code> para que cada tecla no agregue una entrada al historial. Conecta la URL antes de iniciar la primera consulta.</p>
  <p>El ${link('/ejemplos#inmuebles', 'catálogo inmobiliario')} permite alterar la latencia y el orden en que llegan las respuestas.</p>`],
];

const router = [
  ['rutas', 'Declara rutas y parámetros', `<p>Marca los enlaces internos con <code>data-router-link</code>. El router intercepta el clic principal del mismo origen. Los parámetros de rutas se leen como atributos del componente. Si entregas HTML prerenderizado, incluye esos atributos en el host.</p>
  ${code(`const router = new HomlyRouter('outlet', { keepAlive: true });
router.add('/', 'dashboard-page', () => import('./dashboard-page.js'));
router.add('/guia/:slug', 'guide-page', () => import('./guide-page.js'));
router.add('/404', 'missing-page');
router.start();

// Dentro de <guide-page>:
const slug = this.getAttribute('slug');`, 'JavaScript')}`],
  ['precarga', 'Precarga y conserva la vista', `<p><code>prefetch(path)</code> ejecuta el loader registrado. Los enlaces del router lo activan al pasar el puntero o recibir foco. Con <code>keepAlive</code> la instancia visitada, los controles y el scroll sobreviven al volver. Usa <code>onActivate</code> y <code>onDeactivate</code> para la actividad propia de cada vista, y <code>evict</code> para limitar la caché cuando haya rutas dinámicas sin límite.</p>
  ${code(`onActivate() {
  Homly.head({
    title: this.title,
    canonical: this.canonical,
    description: this.summary,
    'og:title': this.title
  });
}`, 'JavaScript')}`],
  ['permisos', 'Protege rutas y datos', `<p>En un panel, el servidor valida la sesión al entregar HTML y en cada endpoint protegido. En el cliente, un guard de navegación puede redirigir antes de llamar a <code>router.navigate</code>. Homly v2 no trae un registro de guards. Aplica la política en todos los puntos de entrada, incluidos enlaces directos y Atrás.</p>
  ${code(`async function openAccount(router, currentSession) {
  const session = await currentSession();
  return router.navigate(session ? '/cuenta' : '/ingresar');
}`, 'JavaScript')}
  <p>Deja en el shell las islas compartidas, como el carrito. Monta los paneles específicos en la ruta y lleva el estado común a <code>globalStores</code>.</p>`],
];

function ssr(official) {
  const snippets = (title) => {
    const part = official.split('\n## ' + title + '\n')[1]?.split('\n## ')[0];
    if (!part) throw new Error('Falta el wrapper oficial: ' + title);
    return [...part.matchAll(/~~~(\w+)\n([\s\S]*?)\n~~~/g)].map(([, language, source]) => code(source, language)).join('');
  };
  const client = official.match(/~~~js\n([\s\S]*?)\n~~~/)[1];
  return [
    ['protocolo', 'Protocolo de hidratación', `<p>El mismo motor Rust puede ejecutarse como WASM o biblioteca nativa por C-ABI. Node.js y Workers usan el adaptador JavaScript. Go usa wazero, Python usa Wasmtime y PHP 8.4 dispone de un renderer puro y un adaptador FFI.</p>
    <p>El servidor renderiza el contenido interior del host marcado con <code>data-homly-ssr</code> y emite el estado inicial en un hijo <code>&lt;script type="application/json" data-homly-state&gt;</code>. <code>Homly.initial</code> recupera las claves declaradas y las filas <code>data-homly-key</code> se adoptan en su posición. Para un fragmento bajo una isla, usa <code>seed: false</code> o <code>Render::fragment()</code> en PHP.</p>
    <p>Guarda esto como <code>public/card.js</code> para cualquiera de los wrappers.</p>${code(client, 'JS · public/card.js')}`],
    ['php', 'PHP 8.4 puro', '<p>Coloca <code>renderers/homly.php</code> fuera del directorio público. Guarda el ejemplo como <code>public/index.php</code> y ejecuta <code>php -S 127.0.0.1:8080 -t public</code>.</p>' + snippets('PHP 8.4 puro')],
    ['ffi', 'PHP 8.4 FFI con preload', '<p>Instala los dos archivos de <code>renderers/</code> y verifica el binario nativo. El primer bloque es <code>/srv/listing/config.php</code>. El segundo genera la cabecera y el tercero atiende peticiones desde <code>public/index.php</code>.</p><p>Configura <code>ffi.enable=true</code> para el pool de confianza y <code>ffi.preload=/srv/listing/bin/homly-ffi.h</code> antes de arrancar PHP-FPM. Reinicia FPM tras cambiar de release. El adaptador cae en el renderer PHP puro cuando FFI está deshabilitado o no hay biblioteca.</p>' + snippets('PHP 8.4 FFI en PHP-FPM')],
    ['node', 'Node.js', '<p>Verifica y extrae el paquete WASM oficial. Guarda <code>server.mjs</code> junto a <code>raw/</code> y <code>bindings/</code>, y ejecuta <code>node server.mjs</code>.</p>' + snippets('Node.js')],
    ['workers', 'Cloudflare Workers', '<p>Guarda el primer bloque como <code>worker.mjs</code>, el segundo como <code>wrangler.jsonc</code> y ejecuta <code>npx wrangler dev</code>. La plataforma entrega el módulo WASM precompilado y sirve <code>public/card.js</code> como asset estático.</p>' + snippets('Cloudflare Workers')],
    ['go', 'Go con wazero', `<p>Desde la carpeta con <code>raw/homly_ssr.wasm</code>, ejecuta <code>go mod init example.com/listing</code> y <code>go get github.com/softronicve/homly-framework/v2/bindings/go/homlyssr@v2.0.0</code>. Usa el siguiente <code>main.go</code> con <code>go run .</code>. Un <code>Renderer</code> compartido presta una instancia exclusiva por llamada.</p>` + snippets('Go')],
    ['python', 'Python con Wasmtime', '<p>Instala <code>python -m pip install -r bindings/python/requirements.txt</code> en la carpeta extraída. Guarda el ejemplo como <code>app.py</code> y ejecuta <code>python app.py</code>. Cada llamada recibe su propio store e instancia WASM.</p>' + snippets('Python')],
    ['limites', 'Límites de RenderOptions', `<p>Los valores predeterminados limitan plantilla a 262 144 B, estado a 1 048 576 B, bucles acumulados a 10 000 elementos y nesting a 64 niveles. Rust agrega límites al trabajo de construcción y al HTML de salida. Establece límites también al recibir la petición HTTP.</p>
      ${code(`const html = engine.render(template, state, {
  seed: false,
  max_template_bytes: 65_536,
  max_state_bytes: 131_072,
  max_loop_items: 500,
  max_nesting_depth: 32
});`, 'JavaScript')}
      <p>Los wrappers JS, Go y Python identifican <code>limit_exceeded</code> y el límite concreto. PHP 8.4 expone <code>Homly\\LimitExceeded</code>. Consulta ${link('/guia/seguridad-y-csp#artefactos', 'cómo verificar la descarga')} y ${link('/ejemplos#hidratacion', 'la medición de la hidratación')}.</p>`],
  ];
}

const security = [
  ['csp', 'Aplica Content Security Policy', `<p>Entrega la política como cabecera HTTP. Homly construye una hoja por componente con <code>CSSStyleSheet</code> y la instala mediante <code>document.adoptedStyleSheets</code>. <code>@scope</code> delimita la hoja al Custom Element. Sirve el CSS y ESM desde el mismo origen.</p>
  ${code("Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'", 'HTTP')}
  <p>Si colocas un import map en línea, autoriza el hash de su contenido exacto o un nonce por respuesta. Con un CDN, autoriza también el origen y conserva SRI. Si necesitas el fallback de hojas construibles, usa un nonce autorizado y <code>Homly.styleNonce</code>.</p>`],
  ['urls', 'Valida URLs según su destino', `<div class="table-scroll"><table><thead><tr><th scope="col">Atributos</th><th scope="col">URLs permitidas</th></tr></thead><tbody>
  <tr><th scope="row">href, xlink:href</th><td>Rutas relativas, HTTPS, mailto y tel.</td></tr>
  <tr><th scope="row">src, poster</th><td>Rutas relativas, HTTPS e imágenes raster admitidas en data:image.</td></tr>
  <tr><th scope="row">action, formaction</th><td>Rutas relativas y HTTPS.</td></tr></tbody></table></div>
  <p>El modo local permite HTTP de loopback cuando el entorno también es local. Homly bloquea <code>on*</code>, <code>srcdoc</code>, URLs de red relativas al protocolo, barras invertidas, caracteres de control y esquemas ejecutables. El filtro cubre los bindings del framework. Para escrituras de la aplicación, valida antes de escapar cada atributo.</p>
  <p>Usa plantillas de confianza, limita el estado en el servidor y mantén credenciales y datos de sesión fuera de la semilla HTML. Aísla el estado por tenant y utiliza <code>private, no-store</code> para recursos autenticados o vistas previas.</p>`],
  ['artefactos', 'Verifica el WASM y los binarios', `<p>Descarga los artefactos y <code>SHA256SUMS</code> de la misma <a href="https://github.com/softronicve/homly-framework/releases/tag/v2.0.0">publicación v2.0.0</a>. Desde el directorio de descarga:</p>
  ${code(`sha256sum -c SHA256SUMS
sha256sum homly-ssr-wasm32-unknown-unknown.tar.gz`, 'Shell')}
  <p>Con una descarga parcial, compara el digest con la entrada exacta del manifiesto. En PowerShell, usa <code>Get-FileHash -Algorithm SHA256</code>. Verifica antes de cargar el binario. Los ESM del sitio tienen un <a href="/vendor/metrics.json">manifiesto propio</a> con SHA-256 y SRI.</p>`],
];

export function guideContent(slug, context) {
  const sections = {
    inicio: () => gettingStarted(context.metrics),
    reactividad: () => reactivity,
    directivas: () => directives,
    'datos-y-url': () => data,
    'router-y-spa': () => router,
    'ssr-universal': () => ssr(context.officialSsr),
    'seguridad-y-csp': () => security,
  }[slug]();
  return {
    toc: sections.map(([id, title]) => `<li><a href="#${id}">${escapeHtml(title)}</a></li>`).join(''),
    body: sections.map(([id, title, html]) => section(id, escapeHtml(title), html)).join('\n'),
  };
}

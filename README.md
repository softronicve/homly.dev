# homly.dev

Sitio de documentación de homly.js. El motor oficial de SSR en Rust/WASM prerenderiza las páginas y las islas con el mismo ESM que se publica en homly-framework.

## Desarrollo

Necesitas Node.js 24, Git, tar y Chrome o Chromium. Coloca el repositorio del framework junto a este checkout y asegúrate de tener el tag `v2.0.0`. Para otra ubicación, indica `HOMLY_FRAMEWORK_DIR`.

~~~sh
npm ci --ignore-scripts
npm test
npm start
~~~

La vista previa abre en `http://127.0.0.1:8080`. Usa `CHROME_PATH` si el navegador está instalado en una ubicación distinta a la habitual. `npm run build` genera el sitio sin necesidad de abrir un navegador.

`npm run sync` lee el tag fijado en Git, verifica que apunte al commit oficial y comprueba el SHA-256 del paquete WASM antes de extraerlo. Las copias del ESM, los tipos y los errores se publican bajo `/vendor/` con las métricas y hashes de `metrics.json`. La descarga verificada y los intermedios quedan en `.framework/`.

El CI compila y entrega `dist/` como artefacto. Chromium prueba las rutas con y sin JavaScript, la cabecera CSP, la hidratación y las interacciones de los ejemplos. La medición inicial empieza antes de registrar los Custom Elements y termina cuando todos los hosts iniciales han hidratado. Luego los ejemplos pueden aplicar parámetros de la URL, mostrar el resultado de la medición y responder a eventos del usuario.

## Publicación

Sirve `dist/` como raíz pública. La publicación actual del sitio usa Caddy. El `Caddyfile` de este repo sirve las rutas prerenderizadas, devuelve HTTP 404 para rutas desconocidas e importa la cabecera CSP generada. Configura `HOMLY_DOCS_ROOT` con la ruta absoluta de `dist/` si difiere de `/var/www/homly.dev/dist`. Si Caddy se administra con un archivo central, incorpora el bloque del dominio a esa configuración. El asset `_headers` incluye las mismas cabeceras para plataformas de hosting estático compatibles.

La CSP autoriza por hash el import map generado y usa `style-src 'self'`. `Cache-Control: no-cache, no-transform` y los bloques protegidos evitan que Cloudflare transforme el HTML y el texto copiable. Tras publicar, verifica las cabeceras y el contenido en el dominio público a través de Cloudflare.

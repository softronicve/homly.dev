import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

const version = 'v2.0.0';
const commit = '4944c24c59c86fa2be85684dcaa0f34e3c9fdd6b';
const release = 'https://github.com/softronicve/homly-framework/releases/download/' + version;
const archiveName = 'homly-ssr-wasm32-unknown-unknown.tar.gz';
const archiveHash = 'cca284235b404a75ecb5522a1e9b5eca76049595567cde288c75b4a376e310bf';
export const frameworkCache = new URL('../.framework/', import.meta.url);
const vendorFiles = ['homly.js', 'homly.min.js', 'errors.json', 'homly.d.ts', 'LICENSE'];
const hash = (algorithm, bytes, encoding = 'hex') => createHash(algorithm).update(bytes).digest(encoding);

export async function syncFramework(directory = process.env.HOMLY_FRAMEWORK_DIR ||
  fileURLToPath(new URL('../../homly-framework/', import.meta.url))) {
  const git = (...args) => execFileSync('git', ['-C', resolve(directory), ...args], { maxBuffer: 4 * 1024 * 1024 });
  const readTag = (file) => git('show', `${commit}:${file}`);
  if (String(git('rev-parse', version + '^{commit}')).trim() !== commit) {
    throw new Error('El tag ' + version + ' no coincide con el commit de la publicación oficial.');
  }
  const pkg = JSON.parse(readTag('package.json'));
  if ('v' + pkg.version !== version) throw new Error('La versión del package.json difiere del tag.');

  await mkdir(new URL('vendor/', frameworkCache), { recursive: true });
  const files = {};
  for (const name of vendorFiles) {
    const bytes = readTag(name);
    const destination = new URL('vendor/' + name, frameworkCache);
    const sha256 = hash('sha256', bytes);
    await writeFile(destination, bytes);
    if (hash('sha256', await readFile(destination)) !== sha256) throw new Error('Copia inválida de ' + name);
    files[name] = { sha256, integrity: 'sha384-' + hash('sha384', bytes, 'base64') };
  }

  const minified = readTag('homly.min.js');
  const metrics = {
    version, commit, files,
    lines: String(readTag('homly.js')).replace(/\r?\n$/, '').split(/\r?\n/).length,
    raw: minified.length,
    gzip: gzipSync(minified, { level: 9 }).length,
    dependencies: Object.keys(pkg.dependencies ?? {}).length,
  };
  await writeFile(new URL('vendor/metrics.json', frameworkCache), JSON.stringify(metrics, null, 2) + '\n');
  await writeFile(new URL('ssr.md', frameworkCache), readTag('docs/ssr.md'));
  await writeFile(new URL('renderer.mjs', frameworkCache), readTag('bindings/js/index.mjs'));

  const archive = new URL(archiveName, frameworkCache);
  let bytes = await readFile(archive).catch((error) => {
    if (error.code !== 'ENOENT') throw error;
    return null;
  });
  if (!bytes) {
    const response = await fetch(release + '/' + archiveName, { signal: AbortSignal.timeout(30_000) });
    if (!response.ok) throw new Error('Falló la descarga del renderer oficial: HTTP ' + response.status);
    bytes = Buffer.from(await response.arrayBuffer());
    if (hash('sha256', bytes) !== archiveHash) throw new Error('SHA-256 del WASM publicado inválido.');
    await writeFile(archive, bytes);
  }
  if (hash('sha256', bytes) !== archiveHash) throw new Error('SHA-256 de la descarga local inválido: ' + fileURLToPath(archive));
  const wasm = execFileSync('tar', ['-xOf', fileURLToPath(archive), 'raw/homly_ssr.wasm'], { maxBuffer: 4 * 1024 * 1024 });
  await writeFile(new URL('homly_ssr.wasm', frameworkCache), wasm);
  return metrics;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const metrics = await syncFramework(process.argv[2]);
  console.log(`${metrics.version} · ${metrics.raw} B · ${metrics.gzip} B gzip -9 · ${metrics.lines} líneas`);
}

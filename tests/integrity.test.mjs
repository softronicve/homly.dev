import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { test } from 'node:test';

const output = new URL('../dist/', import.meta.url);
const read = (file) => readFile(new URL(file, output));
const digest = (algorithm, bytes, encoding) => createHash(algorithm).update(bytes).digest(encoding);

test('archivos y métricas coinciden con el tag publicado', async () => {
  const metrics = JSON.parse(await read('vendor/metrics.json'));
  assert.equal(metrics.version, 'v2.0.0');
  assert.equal(metrics.commit, '4944c24c59c86fa2be85684dcaa0f34e3c9fdd6b');
  assert.equal(metrics.dependencies, 0);
  const source = await read('vendor/homly.js');
  const minified = await read('vendor/homly.min.js');
  assert.equal(metrics.lines, source.toString().trimEnd().split('\n').length);
  assert.equal(metrics.lines, 1861);
  assert.equal(metrics.raw, minified.length);
  assert.equal(metrics.raw, 23384);
  assert.equal(metrics.gzip, gzipSync(minified, { level: 9 }).length);
  assert.equal(metrics.gzip, 9136);
  for (const name of ['homly.js', 'homly.min.js', 'errors.json', 'homly.d.ts']) {
    const bytes = await read('vendor/' + name);
    assert.equal(metrics.files[name].sha256, digest('sha256', bytes, 'hex'));
    assert.equal(metrics.files[name].integrity, 'sha384-' + digest('sha384', bytes, 'base64'));
  }
  assert.equal(Object.keys(JSON.parse(await read('vendor/errors.json'))).length, 11);
});

test('HTML público protegido contra la reescritura de Cloudflare', async () => {
  const files = (await readdir(output, { recursive: true })).filter((name) => name.endsWith('.html'));
  assert.ok(files.length >= 11);
  for (const name of files) {
    const html = await read(name.replaceAll('\\', '/')).then(String);
    assert.doesNotMatch(html, /email-protection|__cf_email__|\[email(?:\s|&(?:#160|nbsp|#32);)+protected\]/i, name);
    assert.doesNotMatch(html, /@/, name);
    assert.ok(html.includes('<!--sse-->') && html.includes('<!--/sse-->'), name);
  }
  const intro = await read('guia/inicio.html').then(String);
  assert.match(intro, /homly-framework&#64;v2\.0\.0/);
});

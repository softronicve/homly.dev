export const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);

export const protect = (html) => html
  .replace(/(<script\b[^>]*>)([\s\S]*?)(<\/script>)/gi,
    (_, open, body, close) => open + body.replaceAll('@', '\\u0040') + close)
  .replaceAll('@', '&#64;');

export const protectedBlock = (html) => '<!--sse--><!--email_off-->' + html + '<!--/email_off--><!--/sse-->';
export const code = (source, language) => protectedBlock(`<figure class="snippet">
  <figcaption><span>${escapeHtml(language)}</span><button type="button" data-action="copy" class="enhanced">Copiar</button></figcaption>
  <pre tabindex="0"><code>${escapeHtml(source.trim())}</code></pre>
</figure>`);

export const link = (path, label, attrs = '') =>
  `<a href="${escapeHtml(path)}"${path.startsWith('/') ? ' data-router-link' : ''}${attrs}>${escapeHtml(label)}</a>`;

export const section = (id, title, body) => `<section id="${id}"><h2>${title}</h2>${body}</section>`;

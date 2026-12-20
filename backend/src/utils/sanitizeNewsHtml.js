const sanitizeHtml = require('sanitize-html');

/**
 * Menyaring HTML isi berita/artikel sebelum disimpan ke database.
 * Daftar izin SAMA dengan penyaring di halaman publik & editor admin
 * (frontend/src/utils/sanitizeHtml.js), sehingga skrip, event handler (onclick, onerror, ...)
 * dan tautan javascript: tidak pernah tersimpan.
 */
const ALLOWED_TAGS = [
  'p', 'div', 'br', 'span', 'b', 'strong', 'i', 'em', 'u', 's', 'strike',
  'ul', 'ol', 'li', 'blockquote', 'h1', 'h2', 'h3', 'h4', 'a', 'img',
];
// Tag yang dibuang beserta seluruh isinya (bukan hanya dibuka bungkusnya)
const DROP_WITH_CONTENT = ['script', 'style', 'iframe', 'object', 'embed', 'template', 'noscript', 'textarea', 'option'];

// '/' = rute internal; '//' (protokol-relatif ke situs lain) tidak diizinkan
const SAFE_LINK = /^(https?:|mailto:|tel:|\/(?!\/)|#)/i;
const SAFE_IMG = /^(https?:|\/(?!\/)|data:image\/(png|jpe?g|gif|webp);)/i;

const OPTIONS = {
  allowedTags: ALLOWED_TAGS,
  allowedAttributes: { a: ['href', 'target', 'rel'], img: ['src', 'alt'] },
  allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  allowedSchemesByTag: { img: ['http', 'https', 'data'] },
  allowProtocolRelative: false,
  nonTextTags: DROP_WITH_CONTENT,
  disallowedTagsMode: 'discard', // tag lain dibuang, teks di dalamnya dipertahankan
  transformTags: {
    a: (tagName, attribs) => {
      const href = (attribs.href || '').trim();
      if (!href || !SAFE_LINK.test(href)) return { tagName, attribs: {} };
      return { tagName, attribs: { href, target: '_blank', rel: 'noopener noreferrer' } };
    },
    img: (tagName, attribs) => {
      const src = (attribs.src || '').trim();
      const clean = {};
      if (src && SAFE_IMG.test(src)) clean.src = src;
      if (attribs.alt) clean.alt = attribs.alt;
      return { tagName, attribs: clean };
    },
  },
  // Gambar tanpa sumber yang aman dibuang
  exclusiveFilter: (frame) => frame.tag === 'img' && !frame.attribs.src,
};

function sanitizeNewsHtml(html) {
  if (html === undefined || html === null) return html;
  return sanitizeHtml(String(html), OPTIONS);
}

module.exports = { sanitizeNewsHtml };

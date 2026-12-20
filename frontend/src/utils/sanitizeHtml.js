/**
 * Membersihkan HTML isi berita (hasil RichTextEditor admin) sebelum ditampilkan di halaman publik.
 * Hanya tag dan atribut di daftar izin yang dipertahankan, sehingga script, event handler
 * (onclick, onerror, ...) dan tautan javascript: tidak ikut terender.
 */
const ALLOWED_TAGS = new Set([
  'P', 'DIV', 'BR', 'SPAN', 'B', 'STRONG', 'I', 'EM', 'U', 'S', 'STRIKE',
  'UL', 'OL', 'LI', 'BLOCKQUOTE', 'H1', 'H2', 'H3', 'H4', 'A', 'IMG',
]);

// Tag yang dibuang beserta seluruh isinya (bukan hanya dibuka bungkusnya)
const DROP_WITH_CONTENT = new Set(['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'TEMPLATE', 'NOSCRIPT']);

// '/' = rute internal; '//' (protokol-relatif ke situs lain) tidak diizinkan
const SAFE_LINK = /^(https?:|mailto:|tel:|\/(?!\/)|#)/i;
const SAFE_IMG = /^(https?:|\/(?!\/)|data:image\/(png|jpe?g|gif|webp);)/i;

function cleanNode(node) {
  [...node.childNodes].forEach((child) => {
    if (child.nodeType === Node.TEXT_NODE) return;
    if (child.nodeType !== Node.ELEMENT_NODE) {
      child.remove();
      return;
    }

    const tag = child.tagName.toUpperCase();
    if (DROP_WITH_CONTENT.has(tag)) {
      child.remove();
      return;
    }

    if (!ALLOWED_TAGS.has(tag)) {
      // Tag tidak dikenal: pertahankan teks di dalamnya, buang tagnya
      cleanNode(child);
      child.replaceWith(...child.childNodes);
      return;
    }

    [...child.attributes].forEach((attr) => {
      const name = attr.name.toLowerCase();
      const value = attr.value.trim();
      const keep =
        (child.tagName === 'A' && name === 'href' && SAFE_LINK.test(value)) ||
        (child.tagName === 'IMG' && name === 'src' && SAFE_IMG.test(value)) ||
        (child.tagName === 'IMG' && name === 'alt');
      if (!keep) child.removeAttribute(attr.name);
    });

    if (child.tagName === 'A' && child.hasAttribute('href')) {
      child.setAttribute('target', '_blank');
      child.setAttribute('rel', 'noopener noreferrer');
    }
    if (child.tagName === 'IMG' && !child.hasAttribute('src')) {
      child.remove();
      return;
    }

    cleanNode(child);
  });
}

export function sanitizeHtml(html) {
  if (!html) return '';
  const doc = new DOMParser().parseFromString(String(html), 'text/html');
  cleanNode(doc.body);
  return doc.body.innerHTML;
}

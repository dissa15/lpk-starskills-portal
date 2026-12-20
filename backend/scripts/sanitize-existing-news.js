/**
 * Menyaring ulang HTML isi berita/artikel yang sudah ada di database dengan penyaring yang sama
 * seperti saat menyimpan (src/utils/sanitizeNewsHtml.js).
 *
 *   node scripts/sanitize-existing-news.js          → uji coba: hanya menampilkan yang akan berubah
 *   node scripts/sanitize-existing-news.js --apply  → menyimpan perubahan
 *
 * WAJIB backup tabel news_articles sebelum memakai --apply.
 */
require('dotenv').config({ quiet: true });
const { pool } = require('../src/config/db');
const { sanitizeNewsHtml } = require('../src/utils/sanitizeNewsHtml');

async function main() {
  const apply = process.argv.includes('--apply');
  const [rows] = await pool.query('SELECT id, title, content FROM news_articles');
  let changed = 0;
  for (const row of rows) {
    if (!row.content) continue;
    const clean = sanitizeNewsHtml(row.content);
    if (clean === row.content) continue;
    changed += 1;
    console.log(`- "${row.title}": ${row.content.length} → ${clean.length} karakter`);
    if (apply) await pool.query('UPDATE news_articles SET content = ? WHERE id = ?', [clean, row.id]);
  }
  console.log(
    `${rows.length} berita/artikel diperiksa, ${changed} perlu disaring${apply ? ' — perubahan DISIMPAN.' : ' (uji coba, belum disimpan).'}`
  );
  await pool.end();
}

main().catch(async (error) => {
  console.error('Gagal menyaring ulang berita:', error.message);
  await pool.end().catch(() => {});
  process.exit(1);
});

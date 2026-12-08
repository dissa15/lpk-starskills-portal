import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { ArrowRight, ExternalLink, Pencil, Trash2 } from 'lucide-react';
import ConfirmModal from '../../components/admin/ConfirmModal';
import MediaDropzone from '../../components/admin/MediaDropzone';
import { CategoryBadge, StatusBadge } from '../../components/admin/StatusBadge';
import {
  createArticle,
  deleteArticle,
  getArticles,
  updateArticle,
} from '../../services/adminArticleService';
import { extractDomain } from '../../utils/formatters';
import { isRequired, isValidExternalUrl } from '../../utils/validation';

const ARTICLE_CATEGORIES = ['Berita Nasional', 'Artikel Edukasi', 'Liputan Acara'];

const EMPTY_FORM = {
  external_url: '',
  title: '',
  source_name: '',
  category: 'Berita Nasional',
  cover_image_url: '',
  show_at_home: true,
};

export default function AdminArticlesPage() {
  const { showToast, searchQuery } = useOutletContext();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const res = await getArticles();
      setItems(res.items);
    } catch {
      showToast('Gagal memuat daftar artikel.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    let active = true;
    getArticles()
      .then((res) => {
        if (active) setItems(res.items);
      })
      .catch(() => {
        if (active) showToast('Gagal memuat daftar artikel.', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        (item.source_name || '').toLowerCase().includes(q) ||
        (item.external_url || '').toLowerCase().includes(q)
    );
  }, [items, searchQuery]);

  const startEdit = (item) => {
    setEditingId(item.id);
    setErrors({});
    setForm({
      external_url: item.external_url || '',
      title: item.title || '',
      source_name: item.source_name || '',
      category: item.category || 'Berita Nasional',
      cover_image_url: item.cover_image_url || '',
      show_at_home: Boolean(item.show_at_home),
    });
  };

  const resetForm = () => {
    setEditingId(null);
    setErrors({});
    setForm(EMPTY_FORM);
  };

  const validate = () => {
    const next = {};
    if (!isValidExternalUrl(form.external_url, { allowEmpty: false })) {
      next.external_url = 'Masukkan tautan valid diawali https:// atau http://.';
    }
    if (!isRequired(form.title)) next.title = 'Judul artikel wajib diisi.';
    if (!isRequired(form.source_name)) next.source_name = 'Nama situs atau penerbit wajib diisi.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      if (editingId) {
        await updateArticle(editingId, form);
        showToast('Artikel eksternal berhasil diperbarui.');
      } else {
        await createArticle(form);
        showToast('Artikel eksternal baru berhasil ditambahkan.');
      }
      resetForm();
      await loadData();
    } catch (err) {
      showToast(err?.response?.data?.message || 'Gagal menyimpan artikel.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleHome = async (item) => {
    try {
      await updateArticle(item.id, {
        external_url: item.external_url || 'https://lpkstarskills.id',
        title: item.title,
        source_name: item.source_name || '',
        category: item.category || 'Berita Nasional',
        cover_image_url: item.cover_image_url || '',
        show_at_home: !item.show_at_home,
      });
      await loadData();
      showToast('Visibilitas artikel di beranda diperbarui.');
    } catch {
      showToast('Gagal memperbarui status artikel.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteArticle(deleteTarget.id);
      if (editingId === deleteTarget.id) resetForm();
      setDeleteTarget(null);
      await loadData();
      showToast('Artikel berhasil dihapus.');
    } catch {
      showToast('Gagal menghapus artikel.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Info Callout Banner */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-gold/40 bg-warning-bg/70 px-5 py-3.5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <ExternalLink className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p className="text-xs leading-relaxed text-ink">
            <span className="font-bold">Artikel membuka situs lain.</span> Cukup simpan tautan,
            judul, dan gambar sampul; isi artikel tidak ditulis di sini. Tulisan yang tampil di
            halaman sendiri dikelola di Berita Acara.
          </p>
        </div>
        <Link
          to="/admin/berita"
          className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-primary transition hover:text-primary-dark"
        >
          Ke Berita Acara
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Left: Daftar artikel */}
        <section className="rounded-2xl border border-border bg-surface p-6 shadow-[0_2px_10px_rgba(27,19,13,0.03)] lg:col-span-8">
          <h2 className="text-base font-bold text-ink">Daftar artikel</h2>

          {loading ? (
            <div className="mt-4 h-64 animate-pulse rounded-xl bg-surface-subtle" />
          ) : filteredItems.length === 0 ? (
            <p className="py-12 text-center text-sm text-ink-muted">
              Belum ada artikel eksternal yang sesuai.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse text-left">
                <thead>
                  <tr className="border-y border-border/80 bg-surface-subtle/70 text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                    <th className="py-2.5 pr-4 pl-2">Judul dan Tautan</th>
                    <th className="px-3 py-2.5">Kategori</th>
                    <th className="px-3 py-2.5 text-center">Di Beranda</th>
                    <th className="py-2.5 pr-2 pl-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {filteredItems.map((item) => (
                    <tr key={item.id} className="transition hover:bg-surface-subtle/50">
                      <td className="py-3.5 pr-4 pl-2 align-middle">
                        <p className="line-clamp-2 text-sm font-bold text-ink">{item.title}</p>
                        <a
                          href={item.external_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 inline-flex items-center gap-1 text-xs text-primary hover:underline"
                        >
                          <ExternalLink className="h-3 w-3" />
                          <span>{item.source_name || extractDomain(item.external_url)}</span>
                        </a>
                      </td>
                      <td className="px-3 py-3.5 align-middle">
                        <CategoryBadge label={item.category || 'Berita Nasional'} />
                      </td>
                      <td className="px-3 py-3.5 text-center align-middle">
                        <button
                          type="button"
                          onClick={() => handleToggleHome(item)}
                          title="Klik untuk ubah status tampil di beranda"
                          className="cursor-pointer transition hover:opacity-80"
                        >
                          <StatusBadge status={item.show_at_home ? 'tampil' : 'hidden'} />
                        </button>
                      </td>
                      <td className="py-3.5 pr-2 pl-3 text-right align-middle">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            aria-label={`Edit ${item.title}`}
                            className="flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-surface text-ink transition hover:border-primary hover:bg-surface-muted"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            aria-label={`Hapus ${item.title}`}
                            className="flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-surface text-danger transition hover:border-danger/40 hover:bg-danger-bg"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Right: Tambah / Edit artikel */}
        <section className="rounded-2xl border border-border bg-surface p-6 shadow-[0_2px_10px_rgba(27,19,13,0.03)] lg:sticky lg:top-6 lg:col-span-4">
          <h2 className="text-base font-bold text-ink">
            {editingId ? 'Edit artikel' : 'Tambah artikel'}
          </h2>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <label htmlFor="art-url" className="block text-xs font-semibold text-ink">
                Tautan artikel
              </label>
              <input
                id="art-url"
                type="url"
                value={form.external_url}
                onChange={(e) => {
                  setForm((p) => ({ ...p, external_url: e.target.value }));
                  if (errors.external_url) setErrors((p) => ({ ...p, external_url: '' }));
                }}
                placeholder="https://"
                className="mt-1.5 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-primary"
              />
              <p className="mt-1 text-xs text-ink-muted">Dibuka di tab baru saat kartu diklik.</p>
              {errors.external_url && (
                <p className="mt-1 text-xs text-danger">{errors.external_url}</p>
              )}
            </div>

            <div>
              <label htmlFor="art-title" className="block text-xs font-semibold text-ink">
                Judul
              </label>
              <input
                id="art-title"
                type="text"
                value={form.title}
                onChange={(e) => {
                  setForm((p) => ({ ...p, title: e.target.value }));
                  if (errors.title) setErrors((p) => ({ ...p, title: '' }));
                }}
                placeholder="[Judul artikel]"
                className="mt-1.5 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-primary"
              />
              {errors.title && <p className="mt-1 text-xs text-danger">{errors.title}</p>}
            </div>

            <div>
              <label htmlFor="art-source" className="block text-xs font-semibold text-ink">
                Sumber
              </label>
              <input
                id="art-source"
                type="text"
                value={form.source_name}
                onChange={(e) => {
                  setForm((p) => ({ ...p, source_name: e.target.value }));
                  if (errors.source_name) setErrors((p) => ({ ...p, source_name: '' }));
                }}
                placeholder="[Nama situs atau penerbit]"
                className="mt-1.5 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-primary"
              />
              {errors.source_name && (
                <p className="mt-1 text-xs text-danger">{errors.source_name}</p>
              )}
            </div>

            <div>
              <label htmlFor="art-cat" className="block text-xs font-semibold text-ink">
                Kategori
              </label>
              <select
                id="art-cat"
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                className="mt-1.5 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-primary"
              >
                {ARTICLE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-semibold text-ink">Gambar sampul</span>
              <MediaDropzone
                variant="compact"
                value={form.cover_image_url}
                onChange={(url) => setForm((p) => ({ ...p, cover_image_url: url }))}
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-ink">
              <input
                type="checkbox"
                checked={form.show_at_home}
                onChange={(e) => setForm((p) => ({ ...p, show_at_home: e.target.checked }))}
                className="h-4 w-4 rounded accent-primary"
              />
              <span>Tampilkan di beranda</span>
            </label>

            <div className="space-y-2 pt-1">
              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-full bg-primary py-2.5 text-xs font-semibold text-white transition hover:bg-primary-dark disabled:opacity-60"
              >
                {saving
                  ? 'Menyimpan...'
                  : editingId
                  ? 'Simpan perubahan'
                  : 'Simpan artikel'}
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="w-full rounded-full py-2 text-xs font-semibold text-ink-muted transition hover:text-ink"
              >
                Batal
              </button>
            </div>
          </form>
        </section>
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus artikel eksternal?"
        message={`Tautan artikel "${deleteTarget?.title}" akan dihapus dari daftar.`}
        confirmLabel="Ya, hapus"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

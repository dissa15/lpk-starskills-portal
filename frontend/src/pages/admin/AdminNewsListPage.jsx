import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from 'lucide-react';
import ConfirmModal from '../../components/admin/ConfirmModal';
import MediaPreview from '../../components/admin/MediaPreview';
import { CategoryBadge, StatusBadge } from '../../components/admin/StatusBadge';
import { deleteNews, getNewsList } from '../../services/adminNewsService';
import { formatDateId } from '../../utils/formatters';

const PAGE_SIZE = 5;
const CATEGORIES = ['Kegiatan', 'Pengumuman', 'Tips & Trik'];

export default function AdminNewsListPage() {
  const { showToast, searchQuery } = useOutletContext();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [localSearch, setLocalSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const res = await getNewsList();
      setItems(res.items);
    } catch {
      showToast('Gagal memuat daftar berita acara.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    let active = true;
    getNewsList()
      .then((res) => {
        if (active) setItems(res.items);
      })
      .catch(() => {
        if (active) showToast('Gagal memuat daftar berita acara.', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  const effectiveSearch = (localSearch || searchQuery).trim().toLowerCase();

  const counts = useMemo(() => {
    const published = items.filter((item) => item.status === 'published').length;
    const draft = items.filter((item) => item.status !== 'published').length;
    return { all: items.length, published, draft };
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (statusFilter === 'published' && item.status !== 'published') return false;
      if (statusFilter === 'draft' && item.status === 'published') return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (effectiveSearch) {
        const hay = `${item.title} ${item.excerpt || ''} ${item.category || ''}`.toLowerCase();
        if (!hay.includes(effectiveSearch)) return false;
      }
      return true;
    });
  }, [items, statusFilter, categoryFilter, effectiveSearch]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const paginatedItems = filteredItems.slice(startIndex, startIndex + PAGE_SIZE);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteNews(deleteTarget.id);
      setDeleteTarget(null);
      await loadData();
      showToast('Berita acara berhasil dihapus.');
    } catch {
      showToast('Gagal menghapus berita acara.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const tabBtnClass = (active) =>
    `rounded-full px-4 py-2 text-xs font-semibold transition ${
      active
        ? 'bg-primary text-white shadow-xs'
        : 'border border-border bg-surface text-ink hover:bg-surface-muted'
    }`;

  return (
    <div className="space-y-5">
      {/* Top Filter Pills + Add CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setStatusFilter('all');
              setPage(1);
            }}
            className={tabBtnClass(statusFilter === 'all')}
          >
            Semua {counts.all}
          </button>
          <button
            type="button"
            onClick={() => {
              setStatusFilter('published');
              setPage(1);
            }}
            className={tabBtnClass(statusFilter === 'published')}
          >
            Terbit {counts.published}
          </button>
          <button
            type="button"
            onClick={() => {
              setStatusFilter('draft');
              setPage(1);
            }}
            className={tabBtnClass(statusFilter === 'draft')}
          >
            Draf {counts.draft}
          </button>
        </div>

        <Link
          to="/admin/berita/tambah"
          className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-primary-dark"
        >
          <Plus className="h-4 w-4" />
          Tambah berita acara
        </Link>
      </div>

      {/* Main Card */}
      <section className="rounded-2xl border border-border bg-surface p-6 shadow-[0_2px_10px_rgba(27,19,13,0.03)]">
        {/* Search & Dropdown Filters */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            type="search"
            value={localSearch}
            onChange={(e) => {
              setLocalSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Cari judul berita acara..."
            aria-label="Cari judul berita acara"
            className="flex-1 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink placeholder:text-ink-muted/80 outline-none focus:border-primary"
          />

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter kategori berita"
              className="rounded-xl border border-border bg-surface px-4 py-2.5 text-xs font-medium text-ink outline-none focus:border-primary"
            >
              <option value="all">Semua kategori</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter status berita"
              className="rounded-xl border border-border bg-surface px-4 py-2.5 text-xs font-medium text-ink outline-none focus:border-primary"
            >
              <option value="all">Semua status</option>
              <option value="published">Terbit</option>
              <option value="draft">Draf</option>
            </select>
          </div>
        </div>

        {/* Table */}
        {loading ? (
          <div className="mt-5 h-64 animate-pulse rounded-xl bg-surface-subtle" />
        ) : paginatedItems.length === 0 ? (
          <p className="py-12 text-center text-sm text-ink-muted">
            Tidak ada berita acara yang sesuai dengan filter.
          </p>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left">
              <thead>
                <tr className="border-y border-border/80 bg-surface-subtle/70 text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                  <th className="py-2.5 pr-4 pl-2">Judul</th>
                  <th className="px-3 py-2.5">Kategori</th>
                  <th className="px-3 py-2.5">Tanggal</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="py-2.5 pr-2 pl-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {paginatedItems.map((item) => (
                  <tr key={item.id} className="transition hover:bg-surface-subtle/50">
                    <td className="py-3.5 pr-4 pl-2 align-middle">
                      <div className="flex items-center gap-3.5">
                        <MediaPreview
                          src={item.cover_image_url}
                          alt={item.title}
                          className="h-12 w-12 shrink-0 rounded-xl"
                        />
                        <div className="min-w-0">
                          <Link
                            to={`/admin/berita/${item.id}/edit`}
                            className="line-clamp-1 text-sm font-bold text-ink transition hover:text-primary"
                          >
                            {item.title}
                          </Link>
                          <p className="line-clamp-1 text-xs text-ink-muted">
                            {item.excerpt || '[Ringkasan singkat berita acara.]'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3.5 align-middle">
                      <CategoryBadge label={item.category || 'Kegiatan'} />
                    </td>
                    <td className="px-3 py-3.5 align-middle text-xs whitespace-nowrap text-ink-muted">
                      {formatDateId(item.published_at || item.created_at)}
                    </td>
                    <td className="px-3 py-3.5 align-middle">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="py-3.5 pr-2 pl-3 text-right align-middle">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          to={`/admin/berita/${item.id}/edit`}
                          aria-label={`Edit ${item.title}`}
                          className="flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-surface text-ink transition hover:border-primary hover:bg-surface-muted"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Link>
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

        {/* Footer & Pagination */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-4">
          <p className="text-xs text-ink-muted">
            {filteredItems.length === 0
              ? 'Menampilkan 0 berita acara'
              : `Menampilkan ${startIndex + 1}–${Math.min(
                  startIndex + PAGE_SIZE,
                  filteredItems.length
                )} dari ${filteredItems.length} berita acara`}
          </p>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Halaman sebelumnya"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-ink transition hover:bg-surface-muted disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setPage(num)}
                className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold transition ${
                  num === safePage
                    ? 'bg-primary text-white shadow-xs'
                    : 'border border-border bg-surface text-ink hover:bg-surface-muted'
                }`}
              >
                {num}
              </button>
            ))}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              aria-label="Halaman berikutnya"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-ink transition hover:bg-surface-muted disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus berita acara?"
        message={`Berita "${deleteTarget?.title}" akan dihapus secara permanen.`}
        confirmLabel="Ya, hapus"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

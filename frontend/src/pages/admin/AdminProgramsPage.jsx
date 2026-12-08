import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Pencil, Trash2 } from 'lucide-react';
import ConfirmModal from '../../components/admin/ConfirmModal';
import MediaDropzone from '../../components/admin/MediaDropzone';
import MediaPreview from '../../components/admin/MediaPreview';
import { StatusBadge } from '../../components/admin/StatusBadge';
import {
  createProgram,
  deleteProgram,
  getProgramsData,
  saveProgramSectionHeader,
  updateProgram,
} from '../../services/adminProgramService';
import { isRequired, isValidUrlOrPath } from '../../utils/validation';

const EMPTY_FORM = {
  title: '',
  description: '',
  cover_image_url: '',
  gform_url: '',
  recommendation_order: 1,
  is_recommended: true,
};

export default function AdminProgramsPage() {
  const { showToast, searchQuery } = useOutletContext();

  const [sectionHeader, setSectionHeader] = useState({ judul_bagian: '', subjudul: '' });
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingHeader, setSavingHeader] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [savingProgram, setSavingProgram] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const res = await getProgramsData();
      setSectionHeader(res.section);
      setItems(res.items);
      if (!editingId) {
        setForm((prev) => ({ ...prev, recommendation_order: res.items.length + 1 }));
      }
    } catch {
      showToast('Gagal memuat daftar program.', 'error');
    } finally {
      setLoading(false);
    }
  }, [editingId, showToast]);

  useEffect(() => {
    let active = true;
    getProgramsData()
      .then((res) => {
        if (!active) return;
        setSectionHeader(res.section);
        setItems(res.items);
        setForm((prev) => ({ ...prev, recommendation_order: res.items.length + 1 }));
      })
      .catch(() => {
        if (active) showToast('Gagal memuat daftar program.', 'error');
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
        (item.description || '').toLowerCase().includes(q)
    );
  }, [items, searchQuery]);

  const handleSaveHeader = async (event) => {
    event.preventDefault();
    if (!isRequired(sectionHeader.judul_bagian)) {
      showToast('Judul bagian wajib diisi.', 'error');
      return;
    }
    setSavingHeader(true);
    try {
      await saveProgramSectionHeader(sectionHeader);
      showToast('Judul bagian program berhasil disimpan.');
    } catch {
      showToast('Gagal menyimpan judul bagian.', 'error');
    } finally {
      setSavingHeader(false);
    }
  };

  const startEdit = (item) => {
    setEditingId(item.id);
    setErrors({});
    setForm({
      title: item.title || '',
      description: item.description || '',
      cover_image_url: item.cover_image_url || '',
      gform_url: item.gform_url || '',
      recommendation_order: item.recommendation_order || 1,
      is_recommended: Boolean(item.is_recommended),
    });
  };

  const resetForm = () => {
    setEditingId(null);
    setErrors({});
    setForm({ ...EMPTY_FORM, recommendation_order: items.length + 1 });
  };

  const validateProgram = () => {
    const next = {};
    if (!isRequired(form.title)) next.title = 'Nama program wajib diisi.';
    if (!isRequired(form.description)) next.description = 'Deskripsi singkat wajib diisi.';
    if (!isValidUrlOrPath(form.gform_url, { allowEmpty: true, allowInternalPath: false })) {
      next.gform_url = 'Masukkan tautan valid diawali https:// atau http://.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmitProgram = async (event) => {
    event.preventDefault();
    if (!validateProgram()) return;

    setSavingProgram(true);
    try {
      if (editingId) {
        await updateProgram(editingId, form);
        showToast('Program unggulan berhasil diperbarui.');
      } else {
        await createProgram(form);
        showToast('Program unggulan baru berhasil ditambahkan.');
      }
      resetForm();
      await loadData();
    } catch (err) {
      showToast(err?.response?.data?.message || 'Gagal menyimpan program.', 'error');
    } finally {
      setSavingProgram(false);
    }
  };

  const handleToggleHome = async (item) => {
    try {
      await updateProgram(item.id, {
        title: item.title,
        description: item.description,
        cover_image_url: item.cover_image_url,
        gform_url: item.gform_url,
        recommendation_order: item.recommendation_order,
        is_recommended: !item.is_recommended,
      });
      await loadData();
      showToast('Status tampil di beranda diperbarui.');
    } catch {
      showToast('Gagal mengubah status program.', 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteProgram(deleteTarget.id);
      if (editingId === deleteTarget.id) resetForm();
      setDeleteTarget(null);
      await loadData();
      showToast('Program unggulan berhasil dihapus.');
    } catch {
      showToast('Gagal menghapus program.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Section Header Editor */}
      <form
        onSubmit={handleSaveHeader}
        className="rounded-2xl border border-border bg-surface p-5 shadow-[0_2px_10px_rgba(27,19,13,0.03)]"
      >
        <div className="grid items-end gap-4 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <label htmlFor="prog-sec-title" className="block text-xs font-semibold text-ink">
              Judul bagian
            </label>
            <input
              id="prog-sec-title"
              type="text"
              value={sectionHeader.judul_bagian}
              onChange={(e) =>
                setSectionHeader((prev) => ({ ...prev, judul_bagian: e.target.value }))
              }
              className="mt-1.5 w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink outline-none focus:border-primary"
            />
          </div>

          <div className="lg:col-span-6">
            <label htmlFor="prog-sec-sub" className="block text-xs font-semibold text-ink">
              Subjudul
            </label>
            <input
              id="prog-sec-sub"
              type="text"
              value={sectionHeader.subjudul}
              onChange={(e) =>
                setSectionHeader((prev) => ({ ...prev, subjudul: e.target.value }))
              }
              className="mt-1.5 w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink outline-none focus:border-primary"
            />
          </div>

          <div className="lg:col-span-2">
            <button
              type="submit"
              disabled={savingHeader}
              className="w-full rounded-full border border-primary/50 bg-surface px-4 py-2.5 text-xs font-semibold text-ink transition hover:bg-surface-muted disabled:opacity-50"
            >
              {savingHeader ? 'Menyimpan...' : 'Simpan judul'}
            </button>
          </div>
        </div>
      </form>

      {/* Main 2-Column Layout */}
      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Left: Daftar program */}
        <section className="rounded-2xl border border-border bg-surface p-6 shadow-[0_2px_10px_rgba(27,19,13,0.03)] lg:col-span-8">
          <h2 className="text-base font-bold text-ink">Daftar program</h2>

          {loading ? (
            <div className="mt-4 h-64 animate-pulse rounded-xl bg-surface-subtle" />
          ) : filteredItems.length === 0 ? (
            <p className="py-12 text-center text-sm text-ink-muted">
              Belum ada program yang sesuai dengan pencarian.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[580px] border-collapse text-left">
                <thead>
                  <tr className="border-y border-border/80 bg-surface-subtle/70 text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                    <th className="py-2.5 pr-2 pl-2">No</th>
                    <th className="px-2 py-2.5">Program</th>
                    <th className="px-3 py-2.5 text-center">Di Beranda</th>
                    <th className="py-2.5 pr-2 pl-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {filteredItems.map((item, idx) => (
                    <tr key={item.id} className="transition hover:bg-surface-subtle/50">
                      <td className="py-3.5 pr-2 pl-2 align-middle">
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-warning-bg text-xs font-bold text-primary-dark">
                          {item.recommendation_order || idx + 1}
                        </span>
                      </td>
                      <td className="px-2 py-3.5 align-middle">
                        <div className="flex items-center gap-3.5">
                          <MediaPreview
                            src={item.cover_image_url}
                            alt={item.title}
                            className="h-12 w-12 shrink-0 rounded-xl"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-ink">{item.title}</p>
                            <p className="line-clamp-2 text-xs text-ink-muted">
                              {item.description}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3.5 text-center align-middle">
                        <button
                          type="button"
                          onClick={() => handleToggleHome(item)}
                          title="Klik untuk ubah status tampil di beranda"
                          className="cursor-pointer transition hover:opacity-80"
                        >
                          <StatusBadge status={item.is_recommended ? 'tampil' : 'hidden'} />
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

        {/* Right: Tambah / Edit program */}
        <section className="rounded-2xl border border-border bg-surface p-6 shadow-[0_2px_10px_rgba(27,19,13,0.03)] lg:sticky lg:top-6 lg:col-span-4">
          <h2 className="text-base font-bold text-ink">
            {editingId ? 'Edit program' : 'Tambah program'}
          </h2>

          <form onSubmit={handleSubmitProgram} className="mt-4 space-y-4">
            <div>
              <label htmlFor="prog-name" className="block text-xs font-semibold text-ink">
                Nama program
              </label>
              <input
                id="prog-name"
                type="text"
                value={form.title}
                onChange={(e) => {
                  setForm((p) => ({ ...p, title: e.target.value }));
                  if (errors.title) setErrors((p) => ({ ...p, title: '' }));
                }}
                placeholder="[Nama program]"
                className="mt-1.5 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-primary"
              />
              {errors.title && <p className="mt-1 text-xs text-danger">{errors.title}</p>}
            </div>

            <div>
              <label htmlFor="prog-desc" className="block text-xs font-semibold text-ink">
                Deskripsi singkat
              </label>
              <textarea
                id="prog-desc"
                rows={3}
                value={form.description}
                onChange={(e) => {
                  setForm((p) => ({ ...p, description: e.target.value }));
                  if (errors.description) setErrors((p) => ({ ...p, description: '' }));
                }}
                placeholder="[Deskripsi singkat program]"
                className="mt-1.5 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-primary"
              />
              {errors.description && (
                <p className="mt-1 text-xs text-danger">{errors.description}</p>
              )}
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-semibold text-ink">Poster atau flyer</span>
              <MediaDropzone
                variant="compact"
                value={form.cover_image_url}
                onChange={(url) => setForm((p) => ({ ...p, cover_image_url: url }))}
              />
            </div>

            <div>
              <label htmlFor="prog-gform" className="block text-xs font-semibold text-ink">
                Tautan pendaftaran
              </label>
              <input
                id="prog-gform"
                type="url"
                value={form.gform_url}
                onChange={(e) => {
                  setForm((p) => ({ ...p, gform_url: e.target.value }));
                  if (errors.gform_url) setErrors((p) => ({ ...p, gform_url: '' }));
                }}
                placeholder="https://forms.gle/..."
                className="mt-1.5 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-primary"
              />
              <p className="mt-1 text-xs text-ink-muted">
                Tujuan tombol Daftar Sekarang (Google Form).
              </p>
              {errors.gform_url && (
                <p className="mt-1 text-xs text-danger">{errors.gform_url}</p>
              )}
            </div>

            <div>
              <label htmlFor="prog-order" className="block text-xs font-semibold text-ink">
                Urutan tampil
              </label>
              <input
                id="prog-order"
                type="number"
                min={1}
                value={form.recommendation_order}
                onChange={(e) =>
                  setForm((p) => ({ ...p, recommendation_order: e.target.value }))
                }
                className="mt-1.5 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-primary"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-ink">
              <input
                type="checkbox"
                checked={form.is_recommended}
                onChange={(e) =>
                  setForm((p) => ({ ...p, is_recommended: e.target.checked }))
                }
                className="h-4 w-4 rounded accent-primary"
              />
              <span>Tampilkan di beranda</span>
            </label>

            <div className="space-y-2 pt-1">
              <button
                type="submit"
                disabled={savingProgram}
                className="w-full rounded-full bg-primary py-2.5 text-xs font-semibold text-white transition hover:bg-primary-dark disabled:opacity-60"
              >
                {savingProgram
                  ? 'Menyimpan...'
                  : editingId
                  ? 'Simpan perubahan'
                  : 'Simpan program'}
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
        title="Hapus program unggulan?"
        message={`Program "${deleteTarget?.title}" akan dihapus dari daftar CMS.`}
        confirmLabel="Ya, hapus"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

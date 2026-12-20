import { useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Pencil, Trash2 } from '../../components/admin/DuoIcons';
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
import { programSectionTitle } from '../../utils/homeStats';
import { isRequired } from '../../utils/validation';
import { registrationLinkError } from '../../utils/registrationTarget';

const EMPTY_FORM = {
  title: '',
  description: '',
  cover_image_url: '',
  gform_url: '',
  recommendation_order: 1,
  is_recommended: true,
  is_open: true,
};

function resolveIsOpen(val) {
  if (val === undefined || val === null || val === '') return true;
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val !== 0;
  const str = String(val).trim().toLowerCase();
  return !['false', '0', 'off', 'no'].includes(str);
}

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

  useEffect(() => {
    let active = true;
    getProgramsData()
      .then((res) => {
        if (!active) return;
        const nextItems = Array.isArray(res.items) ? res.items : [];
        setSectionHeader(res.section || { judul_bagian: '', subjudul: '' });
        if (res.section?.fromBrowser) {
          showToast('Sub-judul lama dari browser ini dimuat. Klik Simpan judul bagian agar tersimpan di server.');
        }
        setItems(nextItems);
        setForm((prev) => ({ ...prev, recommendation_order: nextItems.length + 1 }));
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

  // Judul bagian tetap "PROGRAM UNGGULAN" (sama dengan website publik)
  const autoSectionTitle = programSectionTitle();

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
    setSavingHeader(true);
    try {
      await saveProgramSectionHeader({ ...sectionHeader, judul_bagian: autoSectionTitle });
      showToast('Judul bagian program berhasil disimpan.');
    } catch (err) {
      showToast(err?.response?.data?.message || 'Gagal menyimpan judul bagian.', 'error');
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
      is_open: resolveIsOpen(item.is_open),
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
    const linkError = registrationLinkError(form.gform_url, resolveIsOpen(form.is_open));
    if (linkError) next.gform_url = linkError;
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmitProgram = async (event) => {
    event.preventDefault();
    if (!validateProgram()) return;

    setSavingProgram(true);
    const payload = {
      ...form,
      is_recommended: Boolean(form.is_recommended),
      is_open: resolveIsOpen(form.is_open),
    };

    try {
      if (editingId) {
        const res = await updateProgram(editingId, payload);
        const updated = res?.data || { id: editingId, ...payload };
        setItems((prev) =>
          prev.map((row) =>
            row.id === editingId
              ? { ...row, ...updated, is_open: resolveIsOpen(updated.is_open) }
              : row
          )
        );
        showToast('Program unggulan berhasil diperbarui.');
      } else {
        const res = await createProgram(payload);
        if (res?.data) {
          setItems((prev) => [...prev, res.data]);
        }
        showToast('Program unggulan baru berhasil ditambahkan.');
      }
      resetForm();
    } catch (err) {
      showToast(err?.response?.data?.message || 'Gagal menyimpan program.', 'error');
    } finally {
      setSavingProgram(false);
    }
  };

  const handleToggleHome = async (item) => {
    const nextRecommended = !Boolean(item.is_recommended);
    const currentIsOpen = resolveIsOpen(item.is_open);

    setItems((prev) =>
      prev.map((row) =>
        row.id === item.id ? { ...row, is_recommended: nextRecommended } : row
      )
    );

    try {
      await updateProgram(item.id, {
        title: item.title,
        description: item.description,
        cover_image_url: item.cover_image_url,
        gform_url: item.gform_url,
        recommendation_order: item.recommendation_order,
        is_recommended: nextRecommended,
        is_open: currentIsOpen,
      });
      showToast('Status tampil di beranda diperbarui.');
    } catch {
      setItems((prev) =>
        prev.map((row) =>
          row.id === item.id ? { ...row, is_recommended: !nextRecommended } : row
        )
      );
      showToast('Gagal mengubah status program.', 'error');
    }
  };

  const handleToggleOpen = async (item) => {
    const prevIsOpen = resolveIsOpen(item.is_open);
    const nextIsOpen = !prevIsOpen;

    // Membuka pendaftaran wajib punya tautan Google Form (https)
    const linkError = registrationLinkError(item.gform_url, nextIsOpen);
    if (linkError) {
      showToast(`${linkError} Isi tautannya lewat tombol edit program.`, 'error');
      return;
    }

    setItems((prev) =>
      prev.map((row) => (row.id === item.id ? { ...row, is_open: nextIsOpen } : row))
    );

    try {
      const res = await updateProgram(item.id, {
        title: item.title,
        description: item.description,
        cover_image_url: item.cover_image_url,
        gform_url: item.gform_url,
        recommendation_order: item.recommendation_order,
        is_recommended: Boolean(item.is_recommended),
        is_open: nextIsOpen,
      });

      const confirmedOpen =
        res?.data?.is_open !== undefined ? resolveIsOpen(res.data.is_open) : nextIsOpen;

      setItems((prev) =>
        prev.map((row) => (row.id === item.id ? { ...row, is_open: confirmedOpen } : row))
      );

      showToast(
        confirmedOpen
          ? 'Pendaftaran program dibuka ("Daftar Sekarang!").'
          : 'Pendaftaran program ditutup ("Pendaftaran Belum Dibuka!").'
      );
    } catch (err) {
      setItems((prev) =>
        prev.map((row) => (row.id === item.id ? { ...row, is_open: prevIsOpen } : row))
      );
      showToast(err?.response?.data?.message || 'Gagal mengubah status pendaftaran program.', 'error');
    }
  };

  const removeFromList = (item) => {
    if (editingId === item.id) resetForm();
    setItems((prev) => prev.filter((row) => row.id !== item.id));
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleting(true);
    try {
      await deleteProgram(target.id);
      removeFromList(target);
      setDeleteTarget(null);
      showToast('Program unggulan berhasil dihapus.');
    } catch (err) {
      showToast(err?.response?.data?.message || 'Gagal menghapus program.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSaveHeader}
        className="rounded-2xl border border-border bg-surface p-5 shadow-[0_2px_10px_rgba(27,19,13,0.03)]"
      >
        {/* Rata atas: label & isian setinggi sama di semua kolom, petunjuk di bawah tidak menggeser isian */}
        <div className="grid items-start gap-4 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <label htmlFor="prog-sec-title" className="flex h-5 items-center gap-2 text-xs font-semibold text-ink">
              Judul bagian
              <span className="rounded-full bg-success-bg px-2 py-0.5 text-[10px] font-semibold text-success-text">
                Tetap
              </span>
            </label>
            <input
              id="prog-sec-title"
              type="text"
              readOnly
              value={autoSectionTitle}
              title="Judul bagian ini tetap"
              aria-describedby="prog-sec-title-hint"
              className="mt-1.5 h-11 w-full cursor-not-allowed rounded-xl border border-border bg-surface-muted px-4 text-sm font-semibold text-ink outline-none"
            />
            <p id="prog-sec-title-hint" className="mt-1 text-[11px] text-ink-muted">
              Judul bagian ini tetap dan tidak bisa diubah.
            </p>
          </div>

          <div className="lg:col-span-6">
            <label htmlFor="prog-sec-sub" className="flex h-5 items-center text-xs font-semibold text-ink">
              Subjudul
            </label>
            <input
              id="prog-sec-sub"
              type="text"
              value={sectionHeader.subjudul}
              onChange={(e) =>
                setSectionHeader((prev) => ({ ...prev, subjudul: e.target.value }))
              }
              className="mt-1.5 h-11 w-full rounded-xl border border-border bg-surface px-4 text-sm text-ink outline-none focus:border-primary"
            />
          </div>

          <div className="lg:col-span-2">
            {/* Pengganti label agar tombol sejajar dengan isian */}
            <span aria-hidden="true" className="hidden h-5 lg:block" />
            <button
              type="submit"
              disabled={savingHeader}
              className="btn-secondary h-11 w-full rounded-full px-4 text-xs font-semibold disabled:opacity-50 lg:mt-1.5"
            >
              {savingHeader ? 'Menyimpan...' : 'Simpan judul'}
            </button>
          </div>
        </div>
      </form>

      <div className="grid items-start gap-6 lg:grid-cols-12">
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
              <table className="w-full min-w-[640px] border-collapse text-left">
                <thead>
                  <tr className="border-y border-border/80 bg-surface-subtle text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                    <th className="py-2.5 pr-2 pl-2">No</th>
                    <th className="px-2 py-2.5">Program</th>
                    <th className="px-3 py-2.5 text-center">Di Beranda</th>
                    <th className="px-3 py-2.5 text-center">Pendaftaran</th>
                    <th className="py-2.5 pr-2 pl-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredItems.map((item, idx) => {
                    const isOpen = resolveIsOpen(item.is_open);
                    return (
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
                        <td className="px-3 py-3.5 text-center align-middle">
                          <button
                            type="button"
                            onClick={() => handleToggleOpen(item)}
                            title="Klik untuk buka atau tutup pendaftaran program"
                            className={`inline-flex cursor-pointer items-center rounded-full px-2.5 py-1 text-[11px] font-bold transition hover:opacity-85 ${
                              isOpen
                                ? 'bg-success-bg text-success-text'
                                : 'bg-warning-bg text-warning-text'
                            }`}
                          >
                            {isOpen ? 'Dibuka' : 'Belum Dibuka'}
                          </button>
                        </td>
                        <td className="py-3.5 pr-2 pl-3 text-right align-middle">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => startEdit(item)}
                              aria-label={`Edit ${item.title}`}
                              className="btn-soft flex h-8 w-8 items-center justify-center rounded-xl"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
                              aria-label={`Hapus ${item.title}`}
                              className="btn-danger flex h-8 w-8 items-center justify-center rounded-xl"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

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
                {resolveIsOpen(form.is_open) && <span className="text-danger"> *</span>}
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
                aria-required={resolveIsOpen(form.is_open)}
                aria-invalid={errors.gform_url ? 'true' : undefined}
                aria-describedby="prog-gform-help"
                className="mt-1.5 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-primary"
              />
              <p id="prog-gform-help" className="mt-1 text-xs text-ink-muted">
                Tujuan tombol Daftar Sekarang (Google Form, diawali https://). Wajib diisi jika pendaftaran dibuka.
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
                checked={Boolean(form.is_recommended)}
                onChange={(e) =>
                  setForm((p) => ({ ...p, is_recommended: e.target.checked }))
                }
                className="h-4 w-4 rounded accent-primary"
              />
              <span>Tampilkan di beranda</span>
            </label>

            <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-ink">
              <input
                type="checkbox"
                checked={Boolean(form.is_open)}
                onChange={(e) =>
                  setForm((p) => ({ ...p, is_open: e.target.checked }))
                }
                className="h-4 w-4 rounded accent-primary"
              />
              <span>Buka pendaftaran</span>
            </label>

            <div className="space-y-2 pt-1">
              <button
                type="submit"
                disabled={savingProgram}
                className="btn-primary w-full rounded-full py-2.5 text-xs font-semibold disabled:opacity-60"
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
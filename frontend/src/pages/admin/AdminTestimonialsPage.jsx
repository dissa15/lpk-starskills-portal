import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Pencil, Trash2 } from 'lucide-react';
import ConfirmModal from '../../components/admin/ConfirmModal';
import MediaDropzone from '../../components/admin/MediaDropzone';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { useMediaUrl } from '../../hooks/useMediaUrl';
import {
  createTestimonial,
  deleteTestimonial,
  getTestimonials,
  updateTestimonial,
} from '../../services/adminTestimonialService';
import { getInitials } from '../../utils/formatters';
import { isRequired } from '../../utils/validation';

const EMPTY_FORM = {
  alumni_name: '',
  program_title: '',
  achievement: '',
  story: '',
  photo_url: '',
  is_published: true,
};

function AlumniAvatar({ photoUrl, name }) {
  const resolved = useMediaUrl(photoUrl);
  if (resolved) {
    return (
      <img
        src={resolved}
        alt={name}
        className="h-11 w-11 shrink-0 rounded-full border border-border object-cover"
      />
    );
  }
  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-surface-muted text-xs font-bold text-primary-dark">
      {getInitials(name)}
    </div>
  );
}

export default function AdminTestimonialsPage() {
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
      const res = await getTestimonials();
      setItems(res.items);
    } catch {
      showToast('Gagal memuat daftar testimoni.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    let active = true;
    getTestimonials()
      .then((res) => {
        if (active) setItems(res.items);
      })
      .catch(() => {
        if (active) showToast('Gagal memuat daftar testimoni.', 'error');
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
        item.alumni_name.toLowerCase().includes(q) ||
        (item.program_title || item.title || '').toLowerCase().includes(q) ||
        (item.achievement || '').toLowerCase().includes(q) ||
        (item.story || '').toLowerCase().includes(q)
    );
  }, [items, searchQuery]);

  const startEdit = (item) => {
    setEditingId(item.id);
    setErrors({});
    setForm({
      alumni_name: item.alumni_name || '',
      program_title: item.program_title || item.title || '',
      achievement: item.achievement || '',
      story: item.story || '',
      photo_url: item.photo_url || '',
      is_published: Boolean(item.is_published),
    });
  };

  const resetForm = () => {
    setEditingId(null);
    setErrors({});
    setForm(EMPTY_FORM);
  };

  const validate = () => {
    const next = {};
    if (!isRequired(form.alumni_name)) next.alumni_name = 'Nama alumni wajib diisi.';
    if (!isRequired(form.program_title)) next.program_title = 'Program pelatihan wajib diisi.';
    if (!isRequired(form.achievement)) next.achievement = 'Pekerjaan atau usaha wajib diisi.';
    if (!isRequired(form.story)) next.story = 'Kutipan testimoni wajib diisi.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;

    setSaving(true);
    try {
      if (editingId) {
        await updateTestimonial(editingId, form);
        showToast('Testimoni alumni berhasil diperbarui.');
      } else {
        await createTestimonial(form);
        showToast('Testimoni alumni baru berhasil disimpan.');
      }
      resetForm();
      await loadData();
    } catch (err) {
      showToast(err?.response?.data?.message || 'Gagal menyimpan testimoni.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleHome = async (item) => {
    try {
      await updateTestimonial(item.id, {
        alumni_name: item.alumni_name,
        program_title: item.program_title || item.title || '',
        achievement: item.achievement || '',
        story: item.story,
        photo_url: item.photo_url || '',
        is_published: !item.is_published,
      });
      await loadData();
      showToast('Status tampil testimoni diperbarui.');
    } catch {
      showToast('Gagal mengubah status testimoni.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteTestimonial(deleteTarget.id);
      if (editingId === deleteTarget.id) resetForm();
      setDeleteTarget(null);
      await loadData();
      showToast('Testimoni alumni berhasil dihapus.');
    } catch {
      showToast('Gagal menghapus testimoni.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-12">
      {/* Left: Daftar testimoni */}
      <section className="rounded-2xl border border-border bg-surface p-6 shadow-[0_2px_10px_rgba(27,19,13,0.03)] lg:col-span-8">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-ink">Daftar testimoni</h2>
          <span className="text-xs font-semibold text-primary">
            {filteredItems.length} testimoni
          </span>
        </div>

        {loading ? (
          <div className="mt-4 h-64 animate-pulse rounded-xl bg-surface-subtle" />
        ) : filteredItems.length === 0 ? (
          <p className="py-12 text-center text-sm text-ink-muted">
            Tidak ada testimoni alumni yang sesuai.
          </p>
        ) : (
          <div className="mt-4">
            <div className="grid grid-cols-12 border-y border-border/80 bg-surface-subtle/70 px-2 py-2.5 text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
              <div className="col-span-8">Alumni & Kutipan</div>
              <div className="col-span-2 text-center">Di Beranda</div>
              <div className="col-span-2 text-right">Aksi</div>
            </div>

            <div className="divide-y divide-border/60">
              {filteredItems.map((item) => (
                <div
                  key={item.id}
                  className="grid grid-cols-12 items-start gap-3 px-2 py-4 transition hover:bg-surface-subtle/40"
                >
                  <div className="col-span-12 space-y-2.5 sm:col-span-8">
                    <div className="flex items-center gap-3">
                      <AlumniAvatar photoUrl={item.photo_url} name={item.alumni_name} />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-ink">{item.alumni_name}</p>
                        <p className="text-xs font-semibold text-primary">
                          Alumni {item.program_title || item.title || 'Pelatihan'}
                        </p>
                        {item.achievement && (
                          <p className="text-xs text-ink-muted">{item.achievement}</p>
                        )}
                      </div>
                    </div>
                    <p className="text-xs leading-relaxed italic text-ink-muted">
                      &ldquo;{item.story}&rdquo;
                    </p>
                  </div>

                  <div className="col-span-6 pt-1 sm:col-span-2 sm:text-center">
                    <button
                      type="button"
                      onClick={() => handleToggleHome(item)}
                      title="Klik untuk ubah status tampil di beranda"
                      className="cursor-pointer transition hover:opacity-80"
                    >
                      <StatusBadge status={item.is_published ? 'tampil' : 'hidden'} />
                    </button>
                  </div>

                  <div className="col-span-6 flex justify-end gap-2 pt-0.5 sm:col-span-2">
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      aria-label={`Edit testimoni ${item.alumni_name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-surface text-ink transition hover:border-primary hover:bg-surface-muted"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      aria-label={`Hapus testimoni ${item.alumni_name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-surface text-danger transition hover:border-danger/40 hover:bg-danger-bg"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Right: Tambah / Edit testimoni */}
      <section className="rounded-2xl border border-border bg-surface p-6 shadow-[0_2px_10px_rgba(27,19,13,0.03)] lg:sticky lg:top-6 lg:col-span-4">
        <h2 className="text-base font-bold text-ink">
          {editingId ? 'Edit testimoni' : 'Tambah testimoni'}
        </h2>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label htmlFor="testi-name" className="block text-xs font-semibold text-ink">
              Nama alumni
            </label>
            <input
              id="testi-name"
              type="text"
              value={form.alumni_name}
              onChange={(e) => {
                setForm((p) => ({ ...p, alumni_name: e.target.value }));
                if (errors.alumni_name) setErrors((p) => ({ ...p, alumni_name: '' }));
              }}
              placeholder="Contoh: Budi Santoso"
              className="mt-1.5 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-primary"
            />
            {errors.alumni_name && (
              <p className="mt-1 text-xs text-danger">{errors.alumni_name}</p>
            )}
          </div>

          <div>
            <label htmlFor="testi-program" className="block text-xs font-semibold text-ink">
              Program pelatihan
            </label>
            <input
              id="testi-program"
              type="text"
              value={form.program_title}
              onChange={(e) => {
                setForm((p) => ({ ...p, program_title: e.target.value }));
                if (errors.program_title) setErrors((p) => ({ ...p, program_title: '' }));
              }}
              placeholder="Contoh: Teknik AC"
              className="mt-1.5 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-primary"
            />
            {errors.program_title && (
              <p className="mt-1 text-xs text-danger">{errors.program_title}</p>
            )}
          </div>

          <div>
            <label htmlFor="testi-job" className="block text-xs font-semibold text-ink">
              Pekerjaan atau usaha
            </label>
            <input
              id="testi-job"
              type="text"
              value={form.achievement}
              onChange={(e) => {
                setForm((p) => ({ ...p, achievement: e.target.value }));
                if (errors.achievement) setErrors((p) => ({ ...p, achievement: '' }));
              }}
              placeholder="Contoh: Teknisi di PT Jaya Makmur"
              className="mt-1.5 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-primary"
            />
            {errors.achievement && (
              <p className="mt-1 text-xs text-danger">{errors.achievement}</p>
            )}
          </div>

          <div>
            <label htmlFor="testi-story" className="block text-xs font-semibold text-ink">
              Kutipan testimoni
            </label>
            <textarea
              id="testi-story"
              rows={3}
              value={form.story}
              onChange={(e) => {
                setForm((p) => ({ ...p, story: e.target.value }));
                if (errors.story) setErrors((p) => ({ ...p, story: '' }));
              }}
              placeholder="Tulis pengalaman alumni..."
              className="mt-1.5 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-primary"
            />
            {errors.story && <p className="mt-1 text-xs text-danger">{errors.story}</p>}
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-semibold text-ink">Foto profil</span>
            <MediaDropzone
              variant="compact"
              previewShape="circle"
              value={form.photo_url}
              onChange={(url) => setForm((p) => ({ ...p, photo_url: url }))}
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-ink">
            <input
              type="checkbox"
              checked={form.is_published}
              onChange={(e) => setForm((p) => ({ ...p, is_published: e.target.checked }))}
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
                : 'Simpan testimoni'}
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

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus testimoni alumni?"
        message={`Testimoni dari "${deleteTarget?.alumni_name}" akan dihapus permanen.`}
        confirmLabel="Ya, hapus"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

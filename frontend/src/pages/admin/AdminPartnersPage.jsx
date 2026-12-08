import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { ExternalLink, Pencil, Trash2 } from 'lucide-react';
import ConfirmModal from '../../components/admin/ConfirmModal';
import MediaDropzone from '../../components/admin/MediaDropzone';
import MediaPreview from '../../components/admin/MediaPreview';
import { StatusBadge } from '../../components/admin/StatusBadge';
import {
  createPartner,
  deletePartner,
  getPartners,
  updatePartner,
} from '../../services/adminPartnerService';
import { isRequired, isValidExternalUrl } from '../../utils/validation';
import { removeLogoBackground } from '../../utils/imageBackgroundRemover';

const EMPTY_FORM = {
  name: '',
  description: '',
  logo_url: '',
  website_url: '',
  display_order: 1,
  is_active: true,
};

export default function AdminPartnersPage() {
  const { showToast } = useOutletContext();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [autoRemoveBg, setAutoRemoveBg] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const res = await getPartners();
      setItems(res.items);
      if (!editingId) {
        setForm((p) => ({ ...p, display_order: res.items.length + 1 }));
      }
    } catch {
      showToast('Gagal memuat daftar mitra.', 'error');
    } finally {
      setLoading(false);
    }
  }, [editingId, showToast]);

  useEffect(() => {
    let active = true;
    getPartners()
      .then((res) => {
        if (!active) return;
        setItems(res.items);
        setForm((p) => ({ ...p, display_order: res.items.length + 1 }));
      })
      .catch(() => {
        if (active) showToast('Gagal memuat daftar mitra.', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  const startEdit = (item) => {
    setEditingId(item.id);
    setErrors({});
    setForm({
      name: item.name || '',
      description: item.description || '',
      logo_url: item.logo_url || '',
      website_url: item.website_url || '',
      display_order: item.display_order || 1,
      is_active: Boolean(item.is_active),
    });
  };

  const resetForm = () => {
    setEditingId(null);
    setErrors({});
    setForm({ ...EMPTY_FORM, display_order: items.length + 1 });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const next = {};
    if (!isRequired(form.name)) next.name = 'Nama mitra wajib diisi.';
    if (!form.logo_url || form.logo_url === '/favicon.svg') {
      next.logo_url = 'Unggah logo mitra terlebih dahulu sampai pratinjau muncul.';
    }
    if (!isValidExternalUrl(form.website_url, { allowEmpty: true })) {
      next.website_url = 'Masukkan tautan valid diawali https:// atau http://.';
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);
    try {
      if (editingId) {
        await updatePartner(editingId, form);
        showToast('Data mitra berhasil diperbarui.');
      } else {
        await createPartner(form);
        showToast('Mitra kerja sama berhasil ditambahkan.');
      }
      resetForm();
      await loadData();
    } catch {
      showToast('Gagal menyimpan data mitra.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deletePartner(deleteTarget.id);
      if (editingId === deleteTarget.id) resetForm();
      setDeleteTarget(null);
      await loadData();
      showToast('Mitra berhasil dihapus.');
    } catch {
      showToast('Gagal menghapus mitra.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-12">
      <section className="rounded-2xl border border-border bg-surface p-6 shadow-[0_2px_10px_rgba(27,19,13,0.03)] lg:col-span-8">
        <h2 className="text-base font-bold text-ink">Daftar mitra kerja sama</h2>
        {loading ? (
          <div className="mt-4 h-48 animate-pulse rounded-xl bg-surface-subtle" />
        ) : items.length === 0 ? (
          <p className="py-12 text-center text-sm text-ink-muted">Belum ada data mitra.</p>
        ) : (
          <div className="mt-4 divide-y divide-border/60">
            {items.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-4 py-3.5">
                <div className="flex min-w-0 items-center gap-3.5">
                  <MediaPreview
                    src={item.logo_url === '/favicon.svg' ? '' : item.logo_url}
                    alt={item.name}
                    fit="contain"
                    surfaceClassName="bg-[#17120E] p-1.5"
                    className="h-12 w-16 shrink-0 rounded-xl"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-ink">{item.name}</p>
                    <p className="line-clamp-1 text-xs text-ink-muted">{item.description}</p>
                    {item.website_url && (
                      <a
                        href={item.website_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-0.5 inline-flex items-center gap-1 text-xs text-primary hover:underline"
                      >
                        <ExternalLink className="h-3 w-3" />
                        <span>{item.website_url}</span>
                      </a>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2.5">
                  <StatusBadge status={item.is_active ? 'tampil' : 'hidden'} />
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    aria-label={`Edit ${item.name}`}
                    className="flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-surface text-ink hover:bg-surface-muted"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    aria-label={`Hapus ${item.name}`}
                    className="flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-surface text-danger hover:bg-danger-bg"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-border bg-surface p-6 shadow-[0_2px_10px_rgba(27,19,13,0.03)] lg:col-span-4">
        <h2 className="text-base font-bold text-ink">
          {editingId ? 'Edit mitra' : 'Tambah mitra'}
        </h2>
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label htmlFor="part-name" className="block text-xs font-semibold text-ink">
              Nama mitra
            </label>
            <input
              id="part-name"
              type="text"
              value={form.name}
              onChange={(e) => {
                setForm((p) => ({ ...p, name: e.target.value }));
                if (errors.name) setErrors((p) => ({ ...p, name: '' }));
              }}
              className="mt-1.5 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-primary"
            />
            {errors.name && <p className="mt-1 text-xs text-danger">{errors.name}</p>}
          </div>
          <div>
            <label htmlFor="part-desc" className="block text-xs font-semibold text-ink">
              Keterangan
            </label>
            <textarea
              id="part-desc"
              rows={2}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              className="mt-1.5 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-primary"
            />
          </div>
          <div>
            <label htmlFor="part-url" className="block text-xs font-semibold text-ink">
              Situs web
            </label>
            <input
              id="part-url"
              type="url"
              value={form.website_url}
              onChange={(e) => {
                setForm((p) => ({ ...p, website_url: e.target.value }));
                if (errors.website_url) setErrors((p) => ({ ...p, website_url: '' }));
              }}
              placeholder="https://"
              className="mt-1.5 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-primary"
            />
            {errors.website_url && (
              <p className="mt-1 text-xs text-danger">{errors.website_url}</p>
            )}
          </div>
          <div>
            <span className="mb-1.5 block text-xs font-semibold text-ink">Logo mitra</span>
            <MediaDropzone
              variant="compact"
              allowSvg
              maxSizeMB={5}
              previewFit="contain"
              previewSurfaceClassName="bg-[#17120E] p-1.5"
              transformFile={autoRemoveBg ? removeLogoBackground : undefined}
              onUploadingChange={setUploadingLogo}
              helperText="JPG, PNG, WEBP, atau SVG (maks 5 MB)"
              value={form.logo_url === '/favicon.svg' ? '' : form.logo_url}
              onChange={(url) => {
                setForm((p) => ({ ...p, logo_url: url }));
                if (errors.logo_url) setErrors((p) => ({ ...p, logo_url: '' }));
              }}
            />
            {errors.logo_url && <p className="mt-1 text-xs text-danger">{errors.logo_url}</p>}
            <label className="mt-2.5 flex cursor-pointer items-center gap-2 text-xs text-ink-muted">
              <input
                type="checkbox"
                checked={autoRemoveBg}
                onChange={(e) => setAutoRemoveBg(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-primary"
              />
              <span>Hapus background otomatis saat unggah</span>
            </label>
          </div>
          <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-ink">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))}
              className="h-4 w-4 rounded accent-primary"
            />
            <span>Tampilkan di website</span>
          </label>
          <button
            type="submit"
            disabled={saving || uploadingLogo}
            className="w-full rounded-full bg-primary py-2.5 text-xs font-semibold text-white transition hover:bg-primary-dark disabled:opacity-60"
          >
            {uploadingLogo
              ? 'Memproses logo...'
              : saving
                ? 'Menyimpan...'
                : editingId
                  ? 'Simpan perubahan'
                  : 'Simpan mitra'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="w-full py-1.5 text-xs font-semibold text-ink-muted hover:text-ink"
            >
              Batal
            </button>
          )}
        </form>
      </section>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus mitra?"
        message={`Data mitra "${deleteTarget?.name}" akan dihapus.`}
        confirmLabel="Ya, hapus"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { ExternalLink, Plus, Trash2 } from '../../components/admin/DuoIcons';
import ConfirmModal from '../../components/admin/ConfirmModal';
import AdminErrorState from '../../components/admin/AdminErrorState';
import MediaDropzone from '../../components/admin/MediaDropzone';
import MediaPreview from '../../components/admin/MediaPreview';
import { useUnsavedChanges } from '../../hooks/useUnsavedChanges';
import { discardLocalProfile, getProfileData, saveProfileData } from '../../services/adminProfileService';
import { generateDemoId } from '../../services/adminStorage';
import { uploadAdminImage } from '../../services/adminUploadService';
import { formatDateTimeId } from '../../utils/formatters';
import { MAX_PROFILE_MISSIONS, MAX_PROFILE_PHOTOS } from '../../utils/profileContent';
import { isRequired, isValidUrlOrPath, validateImageFile } from '../../utils/validation';

export default function AdminProfilePage() {
  const { showToast } = useOutletContext();
  const galleryInputRef = useRef(null);

  const [form, setForm] = useState(null);
  const [initialJson, setInitialJson] = useState('');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  // Isi profil lama di browser ini yang bisa dipindahkan ke server (sekali saja)
  const [migration, setMigration] = useState(null);
  const [migrating, setMigrating] = useState(false);

  useEffect(() => {
    let active = true;
    getProfileData()
      .then((res) => {
        if (!active) return;
        setForm(res.data);
        setInitialJson(JSON.stringify(res.data));
        setMigration(res.migration || null);
        setLoadError('');
        if (res.clearedLocal) {
          showToast('Data profil lama di browser ini dibersihkan. Yang dipakai adalah isi dari server.');
        }
      })
      .catch((err) => {
        if (active) {
          setLoadError(err?.response?.data?.message || 'Gagal memuat data profil.');
          showToast('Gagal memuat data profil.', 'error');
        }
      });
    return () => {
      active = false;
    };
  }, [showToast, reloadKey]);

  const isDirty = Boolean(form) && JSON.stringify(form) !== initialJson;
  const blocker = useUnsavedChanges(isDirty);

  if (loadError && !form) {
    return (
      <AdminErrorState
        message={loadError}
        onRetry={() => {
          setLoadError('');
          setReloadKey((k) => k + 1);
        }}
      />
    );
  }

  if (!form) {
    return <div className="h-96 animate-pulse rounded-2xl border border-border bg-surface" />;
  }

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: '' }));
    }
  };

  const handleAddGalleryPhoto = async (file) => {
    if (!file) return;
    if (form.foto_profil.length >= MAX_PROFILE_PHOTOS) {
      showToast(`Foto profil maksimal ${MAX_PROFILE_PHOTOS} buah. Hapus salah satu foto dulu.`, 'error');
      if (galleryInputRef.current) galleryInputRef.current.value = '';
      return;
    }
    const errMsg = validateImageFile(file, { maxSizeMB: 3 });
    if (errMsg) {
      showToast(errMsg, 'error');
      return;
    }

    setUploadingPhoto(true);
    try {
      const uploaded = await uploadAdminImage(file);
      setForm((prev) => ({
        ...prev,
        foto_profil: [
          ...prev.foto_profil,
          { id: generateDemoId('gal'), url: uploaded.url, name: uploaded.filename },
        ],
      }));
    } catch {
      showToast('Gagal mengunggah foto profil.', 'error');
    } finally {
      setUploadingPhoto(false);
      if (galleryInputRef.current) galleryInputRef.current.value = '';
    }
  };

  const handleRemoveGalleryPhoto = (id) => {
    setForm((prev) => ({
      ...prev,
      foto_profil: prev.foto_profil.filter((item) => item.id !== id),
    }));
  };

  const handleAddMission = () => {
    if (form.misi.length >= MAX_PROFILE_MISSIONS) {
      showToast(`Misi maksimal ${MAX_PROFILE_MISSIONS} butir.`, 'error');
      return;
    }
    setForm((prev) => ({
      ...prev,
      misi: [
        ...prev.misi,
        { id: generateDemoId('misi'), judul: '', deskripsi: '' },
      ],
    }));
  };

  const handleUpdateMission = (id, key, value) => {
    setForm((prev) => ({
      ...prev,
      misi: prev.misi.map((item) => (item.id === id ? { ...item, [key]: value } : item)),
    }));
  };

  const handleDeleteMission = (id) => {
    setForm((prev) => ({
      ...prev,
      misi: prev.misi.filter((item) => item.id !== id),
    }));
  };

  const validate = () => {
    const nextErrors = {};
    if (!isRequired(form.judul)) nextErrors.judul = 'Judul profil wajib diisi.';
    if (!isRequired(form.paragraf_1)) nextErrors.paragraf_1 = 'Paragraf 1 wajib diisi.';
    if (!isValidUrlOrPath(form.tombol_tautan, { allowEmpty: true })) {
      nextErrors.tombol_tautan = 'Tautan harus berupa rute (/) atau URL (https://).';
    }
    if (!isRequired(form.visi_kalimat)) nextErrors.visi_kalimat = 'Kalimat visi wajib diisi.';
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (!validate()) {
      showToast('Periksa kembali isian yang wajib diisi.', 'error');
      return;
    }

    setSaving(true);
    try {
      const res = await saveProfileData(form);
      setForm(res.data);
      setInitialJson(JSON.stringify(res.data));
      setMigration(null);
      showToast('Profil & Visi Misi berhasil disimpan.');
    } catch (err) {
      showToast(err?.response?.data?.message || 'Gagal menyimpan profil LPK.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleMigrate = async () => {
    if (!migration) return;
    setMigrating(true);
    try {
      const res = await saveProfileData(migration.profile);
      setForm(res.data);
      setInitialJson(JSON.stringify(res.data));
      setMigration(null);
      showToast('Isi profil dari browser ini berhasil disimpan ke server.');
    } catch (err) {
      showToast(err?.response?.data?.message || 'Gagal menyimpan isi profil ke server.', 'error');
    } finally {
      setMigrating(false);
    }
  };

  const handleDiscardMigration = () => {
    discardLocalProfile();
    setMigration(null);
    showToast('Isi profil lama di browser ini diabaikan dan dihapus.');
  };

  return (
    <>
      {migration && (
        <div
          role="status"
          className="mb-6 flex flex-col gap-3 rounded-2xl border border-gold/40 bg-warning-bg px-5 py-4 text-sm text-primary-dark sm:flex-row sm:items-center sm:justify-between"
        >
          <p>
            <strong>Ditemukan isi profil yang tersimpan di browser ini</strong>
            {migration.updatedAt ? ` (terakhir diubah ${formatDateTimeId(migration.updatedAt)})` : ''}. Isi ini
            belum ada di server sehingga belum tampil untuk pengunjung. Simpan ke server?
          </p>
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={handleDiscardMigration}
              disabled={migrating}
              className="rounded-full border border-border bg-surface px-4 py-2 text-xs font-semibold text-ink disabled:opacity-60"
            >
              Abaikan
            </button>
            <button
              type="button"
              onClick={handleMigrate}
              disabled={migrating}
              className="btn-primary rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-60"
            >
              {migrating ? 'Menyimpan…' : 'Simpan ke server'}
            </button>
          </div>
        </div>
      )}
      <form onSubmit={handleSave} className="grid items-start gap-6 lg:grid-cols-12">
        {/* Main Column */}
        <div className="space-y-6 lg:col-span-8">
          {/* Card: Profil LPK */}
          <section className="rounded-2xl border border-border bg-surface p-6 shadow-[0_2px_10px_rgba(27,19,13,0.03)]">
            <h2 className="text-base font-bold text-ink">Profil LPK</h2>

            <div className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="prof-judul" className="block text-xs font-semibold text-ink">
                    Judul
                  </label>
                  <input
                    id="prof-judul"
                    type="text"
                    value={form.judul}
                    onChange={(e) => updateField('judul', e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink outline-none focus:border-primary"
                  />
                  {errors.judul && <p className="mt-1 text-xs text-danger">{errors.judul}</p>}
                </div>

                <div>
                  <label htmlFor="prof-aksen" className="block text-xs font-semibold text-ink">
                    Kata beraksen
                  </label>
                  <input
                    id="prof-aksen"
                    type="text"
                    value={form.kata_beraksen}
                    onChange={(e) => updateField('kata_beraksen', e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="prof-p1" className="block text-xs font-semibold text-ink">
                  Paragraf 1
                </label>
                <textarea
                  id="prof-p1"
                  rows={3}
                  value={form.paragraf_1}
                  onChange={(e) => updateField('paragraf_1', e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink outline-none focus:border-primary"
                />
                {errors.paragraf_1 && (
                  <p className="mt-1 text-xs text-danger">{errors.paragraf_1}</p>
                )}
              </div>

              <div>
                <label htmlFor="prof-p2" className="block text-xs font-semibold text-ink">
                  Paragraf 2
                </label>
                <textarea
                  id="prof-p2"
                  rows={3}
                  value={form.paragraf_2}
                  onChange={(e) => updateField('paragraf_2', e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink outline-none focus:border-primary"
                />
              </div>

              <div>
                <label htmlFor="prof-p3" className="block text-xs font-semibold text-ink">
                  Paragraf 3
                </label>
                <textarea
                  id="prof-p3"
                  rows={3}
                  value={form.paragraf_3}
                  onChange={(e) => updateField('paragraf_3', e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink outline-none focus:border-primary"
                />
              </div>

              <div>
                <label htmlFor="prof-quote" className="block text-xs font-semibold text-ink">
                  Kutipan
                </label>
                <textarea
                  id="prof-quote"
                  rows={2}
                  value={form.kutipan}
                  onChange={(e) => updateField('kutipan', e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink outline-none focus:border-primary"
                />
                <p className="mt-1.5 text-xs text-ink-muted">
                  Tampil miring di bawah paragraf, dalam kotak kutipan.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="prof-btn" className="block text-xs font-semibold text-ink">
                    Teks tombol
                  </label>
                  <input
                    id="prof-btn"
                    type="text"
                    value={form.tombol_teks}
                    onChange={(e) => updateField('tombol_teks', e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label htmlFor="prof-btn-url" className="block text-xs font-semibold text-ink">
                    Tautan Google Drive (Galeri Kegiatan)
                  </label>
                  <input
                    id="prof-btn-url"
                    type="text"
                    value={form.tombol_tautan}
                    onChange={(e) => updateField('tombol_tautan', e.target.value)}
                    placeholder="https://drive.google.com/drive/folders/..."
                    className="mt-1.5 w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink outline-none focus:border-primary"
                  />
                  {errors.tombol_tautan && (
                    <p className="mt-1 text-xs text-danger">{errors.tombol_tautan}</p>
                  )}
                </div>
              </div>

              {/* Foto profil / galeri */}
              <div id="foto-profil">
                <span className="mb-1.5 block text-xs font-semibold text-ink">Foto profil</span>
                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => handleAddGalleryPhoto(e.target.files?.[0])}
                />
                <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-dashed border-border-dashed bg-surface-subtle p-4">
                  {(form.foto_profil.length > 0
                    ? form.foto_profil
                    : [
                        { id: 'placeholder-1', url: '' },
                        { id: 'placeholder-2', url: '' },
                        { id: 'placeholder-3', url: '' },
                      ]
                  ).map((item) => (
                    <div key={item.id} className="relative">
                      <MediaPreview
                        src={item.url}
                        alt={item.name || 'Foto profil LPK'}
                        className="h-16 w-24 rounded-xl"
                      />
                      {item.url && (
                        <button
                          type="button"
                          onClick={() => handleRemoveGalleryPhoto(item.id)}
                          aria-label="Hapus foto galeri"
                          className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-danger text-on-danger shadow hover:bg-danger/90"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    disabled={uploadingPhoto}
                    className="inline-flex items-center gap-2 rounded-full border border-primary/50 bg-surface px-4 py-2 text-xs font-semibold text-primary-dark transition hover:bg-surface-muted disabled:opacity-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {uploadingPhoto ? 'Mengunggah...' : 'Tambah foto'}
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Card: Visi dan misi */}
          <section className="rounded-2xl border border-border bg-surface p-6 shadow-[0_2px_10px_rgba(27,19,13,0.03)]">
            <h2 className="text-base font-bold text-ink">Visi dan misi</h2>

            <div className="mt-4 space-y-4">
              <p className="text-xs font-bold text-ink">Visi</p>

              <div>
                <label htmlFor="visi-kalimat" className="block text-xs font-semibold text-ink">
                  Kalimat visi
                </label>
                <input
                  id="visi-kalimat"
                  type="text"
                  value={form.visi_kalimat}
                  onChange={(e) => updateField('visi_kalimat', e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink outline-none focus:border-primary"
                />
                {errors.visi_kalimat && (
                  <p className="mt-1 text-xs text-danger">{errors.visi_kalimat}</p>
                )}
              </div>

              <div>
                <label htmlFor="visi-aksen" className="block text-xs font-semibold text-ink">
                  Kata beraksen
                </label>
                <input
                  id="visi-aksen"
                  type="text"
                  value={form.visi_aksen}
                  onChange={(e) => updateField('visi_aksen', e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink outline-none focus:border-primary"
                />
                <p className="mt-1.5 text-xs text-ink-muted">
                  Bagian yang tampil miring dan berwarna coklat.
                </p>
              </div>

              <div>
                <label htmlFor="visi-lanjut" className="block text-xs font-semibold text-ink">
                  Kalimat lanjutan
                </label>
                <input
                  id="visi-lanjut"
                  type="text"
                  value={form.visi_lanjutan}
                  onChange={(e) => updateField('visi_lanjutan', e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink outline-none focus:border-primary"
                />
              </div>

              <div className="pt-2">
                <p className="mb-3 text-xs font-bold text-ink">Misi</p>
                <div className="space-y-3">
                  {form.misi.map((misi, idx) => (
                    <div
                      key={misi.id}
                      className="rounded-2xl border border-border bg-surface-subtle p-4"
                    >
                      <div className="flex items-start gap-3">
                        <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-on-primary">
                          {idx + 1}
                        </span>
                        <div className="min-w-0 flex-1 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <label className="text-xs font-semibold text-ink">
                              Judul misi {idx + 1}
                            </label>
                            {form.misi.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleDeleteMission(misi.id)}
                                aria-label={`Hapus misi ${idx + 1}`}
                                className="btn-danger rounded-lg p-1.5"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                          <input
                            type="text"
                            value={misi.judul}
                            onChange={(e) => handleUpdateMission(misi.id, 'judul', e.target.value)}
                            placeholder="Judul misi"
                            className="w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-sm text-ink outline-none focus:border-primary"
                          />
                          <div>
                            <label className="mb-1 block text-xs font-semibold text-ink">
                              Deskripsi misi {idx + 1}
                            </label>
                            <textarea
                              rows={2}
                              value={misi.deskripsi}
                              onChange={(e) =>
                                handleUpdateMission(misi.id, 'deskripsi', e.target.value)
                              }
                              placeholder="Deskripsi singkat misi"
                              className="w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-sm text-ink outline-none focus:border-primary"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleAddMission}
                  className="btn-secondary mt-4 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold"
                >
                  <Plus className="h-3.5 w-3.5 text-primary" />
                  Tambah misi
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* Right Side Column */}
        <div className="space-y-6 lg:sticky lg:top-6 lg:col-span-4">
          <section className="rounded-2xl border border-border bg-surface p-5 shadow-[0_2px_10px_rgba(27,19,13,0.03)]">
            <h2 className="text-base font-bold text-ink">Simpan</h2>
            <div className="mt-3 flex items-center justify-between text-xs">
              <span className="text-ink-muted">Terakhir diperbarui</span>
              <span className="font-semibold text-ink">{formatDateTimeId(form.updated_at)}</span>
            </div>

            <div className="mt-4 space-y-2.5">
              <button
                type="submit"
                disabled={saving}
                className="btn-primary w-full rounded-full py-2.5 text-xs font-semibold disabled:opacity-60"
              >
                {saving ? 'Menyimpan...' : 'Simpan perubahan'}
              </button>
              <a
                href="/#tentang-kami"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-xs font-semibold"
              >
                <ExternalLink className="h-3.5 w-3.5 text-primary" />
                <span>Lihat di website</span>
              </a>
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-surface p-5 shadow-[0_2px_10px_rgba(27,19,13,0.03)]">
            <h2 className="mb-3 text-base font-bold text-ink">Logo LPK</h2>
            <MediaDropzone
              variant="box"
              previewShape="square"
              allowSvg
              value={form.logo_url}
              buttonLabel="Ganti logo"
              dropTitle="Unggah logo LPK"
              helperText="PNG atau SVG, latar transparan lebih baik"
              onChange={(url) => updateField('logo_url', url)}
            />
          </section>
        </div>
      </form>

      <ConfirmModal
        open={blocker.state === 'blocked'}
        title="Perubahan belum disimpan"
        message="Anda memiliki perubahan pada Profil & Visi Misi yang belum disimpan. Yakin ingin keluar?"
        confirmLabel="Keluar tanpa simpan"
        cancelLabel="Tetap di halaman"
        onConfirm={() => blocker.proceed()}
        onCancel={() => blocker.reset()}
      />
    </>
  );
}

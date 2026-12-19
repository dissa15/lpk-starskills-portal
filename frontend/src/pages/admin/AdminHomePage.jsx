import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { ExternalLink } from '../../components/admin/DuoIcons';
import ConfirmModal from '../../components/admin/ConfirmModal';
import AdminErrorState from '../../components/admin/AdminErrorState';
import MediaDropzone from '../../components/admin/MediaDropzone';
import { useMediaUrl } from '../../hooks/useMediaUrl';
import { useUnsavedChanges } from '../../hooks/useUnsavedChanges';
import { getHomeSettings, saveHomeSettings } from '../../services/adminHomeService';
import { getProgramsData } from '../../services/adminProgramService';
import { getPartners } from '../../services/adminPartnerService';
import { formatDateTimeId } from '../../utils/formatters';
import { isRequired, isValidUrlOrPath } from '../../utils/validation';
import {
  applyAutoStats,
  autoStatKind,
  countActivePartners,
  countPublishedPrograms,
  normalizeStatValue,
} from '../../utils/homeStats';

const DEFAULT_STATISTIK = [
  { id: 's1', value: '2', label: 'Program Pelatihan' },
  { id: 's2', value: '10', label: 'Staf Operasional' },
  { id: 's3', value: '0', label: 'Mitra Disnaker' },
  { id: 's4', value: '100%', label: 'Gratis & Bersertifikat BNSP' },
];

export default function AdminHomePage() {
  const { showToast } = useOutletContext();
  const [form, setForm] = useState(null);
  const [initialJson, setInitialJson] = useState('');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  // Angka otomatis: jumlah program terbit & mitra aktif (null = belum/ gagal dimuat)
  const [autoCounts, setAutoCounts] = useState({ programs: null, partners: null });

  useEffect(() => {
    let active = true;
    getProgramsData()
      .then((res) => {
        if (active) setAutoCounts((prev) => ({ ...prev, programs: countPublishedPrograms(res.items) }));
      })
      .catch(() => {});
    getPartners()
      .then((res) => {
        if (active) setAutoCounts((prev) => ({ ...prev, partners: countActivePartners(res.items) }));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [reloadKey]);

  useEffect(() => {
    let active = true;
    getHomeSettings()
      .then((res) => {
        if (!active) return;
        const baseForm = res.data || {};
        const statistik =
          Array.isArray(baseForm.statistik) && baseForm.statistik.length > 0
            ? baseForm.statistik
            : DEFAULT_STATISTIK;

        const normalizedForm = { ...baseForm, statistik };
        setForm(normalizedForm);
        setInitialJson(JSON.stringify(normalizedForm));
        setLoadError('');
      })
      .catch((err) => {
        if (active) {
          setLoadError(err?.response?.data?.message || 'Gagal memuat pengaturan beranda.');
          showToast('Gagal memuat pengaturan beranda.', 'error');
        }
      });
    return () => {
      active = false;
    };
  }, [showToast, reloadKey]);

  const isDirty = Boolean(form) && JSON.stringify(form) !== initialJson;
  const blocker = useUnsavedChanges(isDirty);
  const previewBgUrl = useMediaUrl(form?.foto_latar_url || '');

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

  const updateStat = (index, key, value) => {
    setForm((prev) => ({
      ...prev,
      statistik: prev.statistik.map((item, idx) =>
        idx === index ? { ...item, [key]: value } : item
      ),
    }));
  };

  const validate = () => {
    const nextErrors = {};
    if (!isRequired(form.judul_utama)) {
      nextErrors.judul_utama = 'Judul utama wajib diisi.';
    }
    if (!isRequired(form.kalimat_pembuka)) {
      nextErrors.kalimat_pembuka = 'Kalimat pembuka wajib diisi.';
    }
    if (!isRequired(form.tombol_1_teks)) {
      nextErrors.tombol_1_teks = 'Teks tombol 1 wajib diisi.';
    }
    if (!isValidUrlOrPath(form.tombol_1_tautan, { allowEmpty: false })) {
      nextErrors.tombol_1_tautan = 'Tautan harus berupa rute (/) atau URL (https://).';
    }
    if (!isRequired(form.tombol_2_teks)) {
      nextErrors.tombol_2_teks = 'Teks tombol 2 wajib diisi.';
    }
    if (!isValidUrlOrPath(form.tombol_2_tautan, { allowEmpty: false })) {
      nextErrors.tombol_2_tautan = 'Tautan harus berupa rute (/) atau URL (https://).';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (!validate()) {
      showToast('Periksa kembali isian yang masih salah.', 'error');
      return;
    }

    setSaving(true);
    try {
      // Nilai otomatis ikut disimpan agar data beranda selalu sama dengan jumlah sebenarnya
      const payload = {
        ...form,
        statistik: applyAutoStats(form.statistik, autoCounts).map((stat) => ({
          ...stat,
          value: normalizeStatValue(stat.value), // "1650" disimpan sebagai 1650
        })),
      };
      const res = await saveHomeSettings(payload);
      const savedData = res?.data
        ? {
            ...res.data,
            statistik: Array.isArray(res.data.statistik) ? res.data.statistik : form.statistik,
          }
        : payload;
      setForm(savedData);
      setInitialJson(JSON.stringify(savedData));
      showToast('Perubahan beranda berhasil disimpan.');
    } catch (err) {
      showToast(err?.response?.data?.message || 'Gagal menyimpan perubahan beranda.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <form onSubmit={handleSave} className="grid items-start gap-6 lg:grid-cols-12">
        {/* Main Column */}
        <div className="space-y-6 lg:col-span-8">
          {/* Card: Bagian atas (hero) */}
          <section className="rounded-2xl border border-border bg-surface p-6 shadow-[0_2px_10px_rgba(27,19,13,0.03)]">
            <h2 className="text-base font-bold text-ink">Bagian atas (hero)</h2>

            <div className="mt-5 space-y-4">
              <div>
                <label htmlFor="hero-judul" className="block text-xs font-semibold text-ink">
                  Judul utama
                </label>
                <input
                  id="hero-judul"
                  type="text"
                  value={form.judul_utama}
                  onChange={(e) => updateField('judul_utama', e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink outline-none focus:border-primary"
                />
                {errors.judul_utama && (
                  <p className="mt-1 text-xs font-medium text-danger">{errors.judul_utama}</p>
                )}
              </div>

              <div>
                <label htmlFor="hero-aksen" className="block text-xs font-semibold text-ink">
                  Kata beraksen
                </label>
                <input
                  id="hero-aksen"
                  type="text"
                  value={form.kata_beraksen}
                  onChange={(e) => updateField('kata_beraksen', e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink outline-none focus:border-primary"
                />
                <p className="mt-1.5 text-xs text-ink-muted">
                  Tampil miring dan berwarna coklat di bawah judul utama.
                </p>
              </div>

              <div>
                <label htmlFor="hero-pembuka" className="block text-xs font-semibold text-ink">
                  Kalimat pembuka
                </label>
                <textarea
                  id="hero-pembuka"
                  rows={3}
                  value={form.kalimat_pembuka}
                  onChange={(e) => updateField('kalimat_pembuka', e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink outline-none focus:border-primary"
                />
                {errors.kalimat_pembuka && (
                  <p className="mt-1 text-xs font-medium text-danger">{errors.kalimat_pembuka}</p>
                )}
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-semibold text-ink">Foto latar</span>
                <MediaDropzone
                  variant="horizontal"
                  value={form.foto_latar_url}
                  fileName={form.foto_latar_name}
                  buttonLabel="Ganti foto"
                  helperText="JPG atau PNG, disarankan lebar minimal 1600 px"
                  maxSizeMB={5}
                  onChange={(url, name) =>
                    setForm((prev) => ({
                      ...prev,
                      foto_latar_url: url,
                      foto_latar_name: name || 'foto-hero-saat-ini.jpg',
                    }))
                  }
                />
              </div>

              {/* Tombol 1 & Tombol 2 */}
              <div className="grid gap-4 pt-1 sm:grid-cols-2">
                <div className="space-y-3 rounded-2xl border border-border bg-surface-subtle p-4">
                  <p className="text-xs font-bold text-ink">Tombol 1</p>
                  <div>
                    <label htmlFor="btn1-text" className="block text-xs font-semibold text-ink">
                      Teks tombol
                    </label>
                    <input
                      id="btn1-text"
                      type="text"
                      value={form.tombol_1_teks}
                      onChange={(e) => updateField('tombol_1_teks', e.target.value)}
                      className="mt-1 w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-sm text-ink outline-none focus:border-primary"
                    />
                    {errors.tombol_1_teks && (
                      <p className="mt-1 text-xs text-danger">{errors.tombol_1_teks}</p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="btn1-url" className="block text-xs font-semibold text-ink">
                      Tautan tujuan
                    </label>
                    <input
                      id="btn1-url"
                      type="text"
                      value={form.tombol_1_tautan}
                      onChange={(e) => updateField('tombol_1_tautan', e.target.value)}
                      placeholder="/programs"
                      className="mt-1 w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-sm text-ink outline-none focus:border-primary"
                    />
                    {errors.tombol_1_tautan && (
                      <p className="mt-1 text-xs text-danger">{errors.tombol_1_tautan}</p>
                    )}
                  </div>
                </div>

                <div className="space-y-3 rounded-2xl border border-border bg-surface-subtle p-4">
                  <p className="text-xs font-bold text-ink">Tombol 2</p>
                  <div>
                    <label htmlFor="btn2-text" className="block text-xs font-semibold text-ink">
                      Teks tombol
                    </label>
                    <input
                      id="btn2-text"
                      type="text"
                      value={form.tombol_2_teks}
                      onChange={(e) => updateField('tombol_2_teks', e.target.value)}
                      className="mt-1 w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-sm text-ink outline-none focus:border-primary"
                    />
                    {errors.tombol_2_teks && (
                      <p className="mt-1 text-xs text-danger">{errors.tombol_2_teks}</p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="btn2-url" className="block text-xs font-semibold text-ink">
                      Tautan Google Form (Daftar Sekarang)
                    </label>
                    <input
                      id="btn2-url"
                      type="text"
                      value={form.tombol_2_tautan}
                      onChange={(e) => updateField('tombol_2_tautan', e.target.value)}
                      placeholder="https://forms.gle/..."
                      className="mt-1 w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-sm text-ink outline-none focus:border-primary"
                    />
                    {errors.tombol_2_tautan && (
                      <p className="mt-1 text-xs text-danger">{errors.tombol_2_tautan}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Card: Statistik */}
          <section
            id="statistik"
            className="rounded-2xl border border-border bg-surface p-6 shadow-[0_2px_10px_rgba(27,19,13,0.03)]"
          >
            <h2 className="text-base font-bold text-ink">Statistik</h2>
            <p className="mt-1 text-xs text-ink-muted">
              Angka dan label pada pita coklat di halaman depan. Program Pelatihan dan Mitra
              Disnaker dihitung otomatis dari data program terbit dan mitra aktif, jadi tidak
              bisa diubah manual.
            </p>

            <div className="mt-4 space-y-3">
              {form.statistik.map((stat, idx) =>
                // "Staf Operasional" tidak tampil lagi di website, jadi disembunyikan (datanya tetap)
                /staf\s*operasional/i.test(stat.label || '') ? null : autoStatKind(stat.label) ? (
                  // Baris otomatis: hanya tampil, tidak bisa diedit
                  <div key={stat.id || idx} className="grid grid-cols-12 items-center gap-3">
                    <input
                      type="text"
                      readOnly
                      value={applyAutoStats([stat], autoCounts)[0].value ?? ''}
                      aria-label={`Nilai statistik ${idx + 1} (otomatis)`}
                      title="Dihitung otomatis"
                      className="col-span-3 cursor-not-allowed rounded-xl border border-border bg-surface-muted px-3.5 py-2.5 text-sm font-semibold text-ink outline-none"
                    />
                    <div className="col-span-9 flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-muted px-4 py-2.5">
                      <span className="truncate text-sm text-ink">{stat.label}</span>
                      <span className="shrink-0 rounded-full bg-success-bg px-2.5 py-0.5 text-[11px] font-semibold text-success-text">
                        Otomatis
                      </span>
                    </div>
                  </div>
                ) : (
                  <div key={stat.id || idx} className="grid grid-cols-12 items-center gap-3">
                    <input
                      type="text"
                      value={stat.value ?? ''}
                      aria-label={`Nilai statistik ${idx + 1}`}
                      onChange={(e) => updateStat(idx, 'value', e.target.value)}
                      className="col-span-3 rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm font-semibold text-ink outline-none focus:border-primary"
                    />
                    <input
                      type="text"
                      value={stat.label ?? ''}
                      aria-label={`Label statistik ${idx + 1}`}
                      onChange={(e) => updateStat(idx, 'label', e.target.value)}
                      className="col-span-9 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink outline-none focus:border-primary"
                    />
                  </div>
                )
              )}
            </div>
          </section>
        </div>

        {/* Right Sticky Column */}
        <div className="space-y-6 lg:sticky lg:top-6 lg:col-span-4">
          {/* Card: Pratinjau */}
          <section className="rounded-2xl border border-border bg-surface p-5 shadow-[0_2px_10px_rgba(27,19,13,0.03)]">
            <h2 className="text-base font-bold text-ink">Pratinjau</h2>

            <div className="relative mt-4 overflow-hidden rounded-2xl bg-espresso p-5 text-white">
              {previewBgUrl && (
                <img
                  src={previewBgUrl}
                  alt="Latar hero"
                  className="absolute inset-0 h-full w-full object-cover opacity-30"
                />
              )}
              <div className="relative z-10">
                <p className="text-lg font-extrabold leading-snug">
                  {form.judul_utama || 'Judul Utama'}
                </p>
                {form.kata_beraksen && (
                  <p className="font-serif italic text-base font-bold text-gold">
                    {form.kata_beraksen}
                  </p>
                )}
                <p className="mt-2 line-clamp-2 text-[11px] leading-relaxed text-stone-300">
                  {form.kalimat_pembuka}
                </p>
                <div className="mt-4 flex flex-col items-start gap-2">
                  <span className="rounded-full bg-primary px-3.5 py-1.5 text-[11px] font-semibold text-on-primary">
                    {form.tombol_1_teks || 'Lihat Program'}
                  </span>
                  <span className="rounded-full bg-white px-3.5 py-1.5 text-[11px] font-semibold text-espresso">
                    {form.tombol_2_teks || 'Cek Rekomendasi Jurusan'}
                  </span>
                </div>
              </div>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-ink-muted">
              Pratinjau kasar, tampilan di website bisa sedikit berbeda.
            </p>
          </section>

          {/* Card: Simpan */}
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
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-xs font-semibold"
              >
                <ExternalLink className="h-3.5 w-3.5 text-primary" />
                <span>Lihat di website</span>
              </a>
            </div>
          </section>
        </div>
      </form>

      <ConfirmModal
        open={blocker.state === 'blocked'}
        title="Perubahan belum disimpan"
        message="Anda memiliki perubahan pada halaman Beranda yang belum disimpan. Yakin ingin keluar dan membuang perubahan?"
        confirmLabel="Keluar tanpa simpan"
        cancelLabel="Tetap di halaman"
        onConfirm={() => blocker.proceed()}
        onCancel={() => blocker.reset()}
      />
    </>
  );
}
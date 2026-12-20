import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Activity, CheckCircle2, ExternalLink, RefreshCw, Sparkles } from '../../components/admin/DuoIcons';
import {
  DS_API_BASE_URL,
  checkDsApiHealth,
  DEFAULT_DS_CONFIG,
  getAdminDsConfig,
  saveAdminDsConfig,
} from '../../services/dsRecommendationService';

export default function AdminQuizPage() {
  const { showToast } = useOutletContext();
  // Teks kuis disimpan di server (site_settings ds_quiz_config), sama untuk semua pengunjung
  const [config, setConfig] = useState(DEFAULT_DS_CONFIG);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    getAdminDsConfig()
      .then((res) => {
        if (!active) return;
        setConfig(res.config);
        if (res.fromBrowser) {
          showToast('Teks kuis lama dari browser ini dimuat. Klik Simpan agar tersimpan di server dan terlihat pengunjung.');
        }
      })
      .catch(() => showToast('Gagal memuat pengaturan kuis dari server.', 'error'))
      .finally(() => active && setLoaded(true));
    return () => {
      active = false;
    };
  }, [showToast]);
  const [checkingApi, setCheckingApi] = useState(false);
  const [apiStatus, setApiStatus] = useState(null);

  const handleCheckApi = async () => {
    setCheckingApi(true);
    try {
      const res = await checkDsApiHealth();
      setApiStatus(res);
      if (res.ok) {
        showToast('API ML Rekomendasi DS aktif dan siap digunakan.');
      } else {
        showToast('Endpoint prediksi tidak ditemukan di server DS.', 'error');
      }
    } catch {
      setApiStatus({ ok: false, error: 'Tidak dapat terhubung ke endpoint DS Railway.' });
      showToast('Gagal memeriksa koneksi ke API DS.', 'error');
    } finally {
      setCheckingApi(false);
    }
  };

  const updateDimension = (index, field, value) => {
    setConfig((prev) => ({
      ...prev,
      dimensions: prev.dimensions.map((d, idx) =>
        idx === index ? { ...d, [field]: value } : d
      ),
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!loaded) return;
    setSaving(true);
    try {
      const saved = await saveAdminDsConfig(config);
      setConfig(saved);
      showToast('Pengaturan halaman rekomendasi DS berhasil disimpan.');
    } catch (err) {
      showToast(err?.response?.data?.message || 'Gagal menyimpan pengaturan rekomendasi.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Status Koneksi Endpoint ML Tim DS */}
      <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              <h2 className="text-base font-bold text-ink">
                Integrasi Sistem Rekomendasi Tim Data Science
              </h2>
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              Halaman <code className="font-semibold text-ink">/rekomendasi</code> kini terhubung
              langsung ke model Machine Learning Random Forest + Analisis CV milik tim DS.
            </p>
            <p className="mt-2 text-xs text-ink-muted">
              Endpoint aktif:{' '}
              <a
                href={`${DS_API_BASE_URL}/docs`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
              >
                {DS_API_BASE_URL}/predict-rekomendasi
                <ExternalLink className="h-3 w-3" />
              </a>
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleCheckApi}
              disabled={checkingApi}
              className="btn-secondary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-50"
            >
              {checkingApi ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin text-primary" />
              ) : (
                <Activity className="h-3.5 w-3.5 text-primary" />
              )}
              {checkingApi ? 'Memeriksa...' : 'Cek Koneksi API DS'}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-primary rounded-full px-6 py-2 text-xs font-semibold disabled:opacity-60"
            >
              {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
            </button>
          </div>
        </div>

        {apiStatus && (
          <div
            className={`mt-4 flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium ${
              apiStatus.ok
                ? 'border-success-text/25 bg-success-bg text-success-text'
                : 'border-danger/30 bg-danger-bg text-danger'
            }`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>
              {apiStatus.ok
                ? `Terhubung: ${apiStatus.title} (endpoint tersedia: ${apiStatus.paths.join(', ')})`
                : apiStatus.error}
            </span>
          </div>
        )}
      </section>

      {/* Pengaturan Umum & Mode LLM */}
      <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-ink">Tampilan &amp; Analisis CV</h3>

        <div>
          <label htmlFor="ds-subtitle" className="block text-xs font-semibold text-ink">
            Kalimat pembuka halaman /rekomendasi
          </label>
          <textarea
            id="ds-subtitle"
            rows={2}
            value={config.subtitle}
            onChange={(e) => setConfig((p) => ({ ...p, subtitle: e.target.value }))}
            className="mt-1.5 w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink outline-none focus:border-primary"
          />
        </div>

        <div className="space-y-2.5 pt-1">
          <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-ink">
            <input
              type="checkbox"
              checked={Boolean(config.pakai_llm_default)}
              onChange={(e) => setConfig((p) => ({ ...p, pakai_llm_default: e.target.checked }))}
              className="h-4 w-4 rounded accent-primary"
            />
            <span>Aktifkan analisis CV berbasis AI LLM secara default (`pakai_llm = true`)</span>
          </label>

          <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-ink">
            <input
              type="checkbox"
              checked={Boolean(config.allow_user_llm_toggle)}
              onChange={(e) =>
                setConfig((p) => ({ ...p, allow_user_llm_toggle: e.target.checked }))
              }
              className="h-4 w-4 rounded accent-primary"
            />
            <span>Izinkan pengunjung memilih opsi analisis AI LLM sendiri saat mengisi form</span>
          </label>
        </div>
      </section>

      {/* 4 Pertanyaan Skala Kepribadian MBTI DS */}
      <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs space-y-4">
        <div>
          <h3 className="text-sm font-bold text-ink">
            Label 4 Skala Gaya Kerja (Parameter Model DS 0–10)
          </h3>
          <p className="mt-0.5 text-xs text-ink-muted">
            Sesuaikan bahasa pertanyaan agar mudah dipahami pendaftar tanpa mengubah nama field ML.
          </p>
        </div>

        <div className="space-y-4">
          {config.dimensions.map((dim, idx) => (
            <div
              key={dim.key}
              className="rounded-xl border border-border bg-surface-subtle p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-ink">
                  Parameter #{idx + 1}: {dim.apiField}
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[11px] font-semibold text-ink-muted">
                    Judul singkat
                  </label>
                  <input
                    type="text"
                    value={dim.title}
                    onChange={(e) => updateDimension(idx, 'title', e.target.value)}
                    className="mt-1 w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-xs text-ink outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-ink-muted">
                    Pertanyaan untuk pendaftar
                  </label>
                  <input
                    type="text"
                    value={dim.question}
                    onChange={(e) => updateDimension(idx, 'question', e.target.value)}
                    className="mt-1 w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-xs text-ink outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-ink-muted">
                    Keterangan nilai 0 (kiri)
                  </label>
                  <input
                    type="text"
                    value={dim.leftLabel}
                    onChange={(e) => updateDimension(idx, 'leftLabel', e.target.value)}
                    className="mt-1 w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-xs text-ink outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-ink-muted">
                    Keterangan nilai 10 (kanan)
                  </label>
                  <input
                    type="text"
                    value={dim.rightLabel}
                    onChange={(e) => updateDimension(idx, 'rightLabel', e.target.value)}
                    className="mt-1 w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-xs text-ink outline-none focus:border-primary"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </form>
  );
}

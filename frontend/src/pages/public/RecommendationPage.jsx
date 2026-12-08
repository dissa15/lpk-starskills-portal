import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  FileText,
  Loader2,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { publicApi } from '../../api/portalApi';
import {
  DS_INTEREST_OPTIONS,
  DS_MAJOR_CATALOG,
  getDsRecommendationConfig,
  predictProgramRecommendation,
} from '../../services/dsRecommendationService';

function findMatchedProgramSlug(dsProgramName, activePrograms) {
  if (!dsProgramName || !Array.isArray(activePrograms) || activePrograms.length === 0) {
    return null;
  }
  const normalizedTarget = dsProgramName.toLowerCase();
  const match = activePrograms.find((p) => {
    const title = (p.title || '').toLowerCase();
    if (title === normalizedTarget) return true;
    const keywords = normalizedTarget.split(/\s+/).filter((w) => w.length > 3);
    const hitCount = keywords.filter((w) => title.includes(w)).length;
    return hitCount >= 2;
  });
  return match ? `/programs/${match.slug}` : null;
}

export default function RecommendationPage() {
  const [config] = useState(() => getDsRecommendationConfig());
  const [activePrograms, setActivePrograms] = useState([]);
  const [age, setAge] = useState('20');
  const [gender, setGender] = useState('Male');
  const [education, setEducation] = useState('0');
  const [interest, setInterest] = useState('Technology');
  const [scores, setScores] = useState({
    introversionScore: 5,
    sensingScore: 5,
    thinkingScore: 5,
    judgingScore: 5,
  });
  const [cvFile, setCvFile] = useState(null);
  const [pakaiLlm, setPakaiLlm] = useState(() => Boolean(config.pakai_llm_default));
  const [dragActive, setDragActive] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [result, setResult] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    publicApi
      .getPrograms(false)
      .then((res) => setActivePrograms(res.data?.data || []))
      .catch(() => {});
  }, []);

  const handlePickedFile = (file) => {
    if (!file) return;
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setErrorMsg('File CV wajib berformat PDF (.pdf) agar dapat dibaca sistem.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Ukuran file CV maksimal 5 MB.');
      return;
    }
    setErrorMsg('');
    setCvFile(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numAge = Number(age);
    if (!Number.isFinite(numAge) || numAge < 15 || numAge > 70) {
      setErrorMsg('Masukkan usia yang valid antara 15 hingga 70 tahun.');
      return;
    }
    if (!cvFile) {
      setErrorMsg('Silakan unggah file CV PDF kamu terlebih dahulu.');
      return;
    }

    setErrorMsg('');
    setSubmitting(true);
    try {
      const data = await predictProgramRecommendation({
        age: numAge,
        gender,
        education: Number(education),
        introversionScore: scores.introversionScore,
        sensingScore: scores.sensingScore,
        thinkingScore: scores.thinkingScore,
        judgingScore: scores.judgingScore,
        interest,
        cvFile,
        pakaiLlm,
      });
      setResult(data);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      const detail = err?.response?.data?.detail;
      setErrorMsg(
        detail ||
          'Gagal menganalisis rekomendasi dari server DS. Pastikan PDF CV berisi teks (bukan scan gambar) dan coba kembali.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setResult(null);
    setErrorMsg('');
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-warning-bg px-3.5 py-1 text-xs font-bold text-primary">
          <Sparkles className="h-3.5 w-3.5" />
          Sistem Rekomendasi Program AI &amp; ML
        </span>
        <h1 className="mt-3 text-3xl font-extrabold text-ink sm:text-4xl">
          Temukan Jurusan yang{' '}
          <span className="font-bold italic text-[#BF8E63]">Paling Cocok</span>
        </h1>
        <p className="mx-auto mt-2 max-w-2xl text-xs text-ink-muted sm:text-sm">
          {config.subtitle}
        </p>
      </div>

      {!result ? (
        <form onSubmit={handleSubmit} className="mt-9 space-y-6">
          {/* Bagian 1: Data Diri & Minat */}
          <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs">
            <h2 className="text-base font-bold text-ink">1. Profil Singkat &amp; Bidang Minat</h2>
            <p className="mt-1 text-xs text-ink-muted">
              Digunakan oleh model klasifikasi profil untuk mencocokkan latar belakangmu.
            </p>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="ds-age" className="block text-xs font-semibold text-ink">
                  Usia (tahun)
                </label>
                <input
                  id="ds-age"
                  type="number"
                  min={15}
                  max={70}
                  step="1"
                  required
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink outline-none focus:border-primary"
                />
              </div>

              <div>
                <label htmlFor="ds-gender" className="block text-xs font-semibold text-ink">
                  Jenis Kelamin
                </label>
                <select
                  id="ds-gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink outline-none focus:border-primary"
                >
                  <option value="Male">Laki-laki</option>
                  <option value="Female">Perempuan</option>
                </select>
              </div>

              <div>
                <label htmlFor="ds-education" className="block text-xs font-semibold text-ink">
                  Pendidikan Terakhir
                </label>
                <select
                  id="ds-education"
                  value={education}
                  onChange={(e) => setEducation(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink outline-none focus:border-primary"
                >
                  <option value="0">SMA / SMK / Diploma / Sarjana (S1)</option>
                  <option value="1">Pascasarjana (S2 / S3)</option>
                </select>
              </div>

              <div>
                <label htmlFor="ds-interest" className="block text-xs font-semibold text-ink">
                  Bidang Minat Utama
                </label>
                <select
                  id="ds-interest"
                  value={interest}
                  onChange={(e) => setInterest(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink outline-none focus:border-primary"
                >
                  {DS_INTEREST_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Bagian 2: 4 Skala Kepribadian MBTI (0-10) */}
          <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs">
            <h2 className="text-base font-bold text-ink">2. Skala Gaya Kerja &amp; Kepribadian</h2>
            <p className="mt-1 text-xs text-ink-muted">
              Geser setiap skala dari 0 sampai 10 sesuai kebiasaan dirimu.
            </p>

            <div className="mt-5 space-y-5">
              {config.dimensions.map((dim, idx) => {
                const val = scores[dim.key] ?? 5;
                return (
                  <div
                    key={dim.key}
                    className="rounded-xl border border-border/80 bg-surface-subtle p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold text-ink">
                          {idx + 1}. {dim.title}
                        </p>
                        <p className="mt-0.5 text-xs text-ink-muted">{dim.question}</p>
                      </div>
                      <span className="shrink-0 rounded-full bg-primary/15 px-3 py-1 text-xs font-extrabold text-primary-dark">
                        {val} / 10
                      </span>
                    </div>

                    <input
                      type="range"
                      min={0}
                      max={10}
                      step={0.5}
                      value={val}
                      aria-label={dim.title}
                      onChange={(e) =>
                        setScores((prev) => ({ ...prev, [dim.key]: Number(e.target.value) }))
                      }
                      className="mt-3.5 h-2 w-full cursor-pointer accent-primary"
                    />

                    <div className="mt-1.5 flex items-center justify-between gap-4 text-[11px] text-ink-muted">
                      <span>0 — {dim.leftLabel}</span>
                      <span className="text-right">10 — {dim.rightLabel}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Bagian 3: Unggah CV PDF */}
          <section className="rounded-2xl border border-border bg-surface p-6 shadow-xs">
            <h2 className="text-base font-bold text-ink">3. Unggah CV (Format PDF)</h2>
            <p className="mt-1 text-xs text-ink-muted">
              Sistem akan mengekstrak pengalaman kerja, pendidikan, dan keahlianmu dari isi CV.
            </p>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              onChange={(e) => handlePickedFile(e.target.files?.[0])}
            />

            {!cvFile ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  handlePickedFile(e.dataTransfer?.files?.[0]);
                }}
                className={`mt-4 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition ${
                  dragActive
                    ? 'border-primary bg-warning-bg/40'
                    : 'border-border-dashed bg-surface-subtle'
                }`}
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Upload className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-semibold text-ink">
                  Seret file CV PDF ke sini atau pilih dari perangkat
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  Wajib PDF berbasis teks (bukan foto/scan gambar), maksimal 5 MB.
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-4 rounded-full border border-primary/50 bg-surface px-5 py-2 text-xs font-bold text-primary-dark transition hover:bg-surface-muted"
                >
                  Pilih File CV (.pdf)
                </button>
              </div>
            ) : (
              <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-warning-bg/35 p-4">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-ink">{cvFile.name}</p>
                    <p className="text-xs text-ink-muted">
                      {(cvFile.size / 1024).toFixed(1)} KB • Siap dianalisis
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCvFile(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  aria-label="Hapus file CV"
                  className="rounded-xl border border-border bg-surface p-2 text-danger hover:bg-danger-bg"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            )}

            {config.allow_user_llm_toggle && (
              <label className="mt-4 flex cursor-pointer items-center gap-2.5 text-xs font-medium text-ink">
                <input
                  type="checkbox"
                  checked={pakaiLlm}
                  onChange={(e) => setPakaiLlm(e.target.checked)}
                  className="h-4 w-4 rounded accent-primary"
                />
                <span>
                  Gunakan analisis CV mendalam berbasis AI LLM (butuh beberapa detik lebih lama)
                </span>
              </label>
            )}
          </section>

          {errorMsg && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-danger/30 bg-danger-bg px-4 py-3 text-xs font-medium text-danger">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex justify-center pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-8 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Menganalisis Profil &amp; CV...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Dapatkan Rekomendasi Jurusan
                </>
              )}
            </button>
          </div>
        </form>
      ) : (
        <div className="mt-9 space-y-6 rounded-2xl border border-primary/30 bg-surface p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border/70 pb-5">
            <div>
              <span className="inline-block rounded-full bg-warning-bg px-3 py-1 text-[11px] font-bold text-primary-dark">
                Profil Kepribadian: {result.profil_mbti || '-'} &bull; Metode CV:{' '}
                {(result.metode_cv || 'keyword').toUpperCase()}
              </span>
              <h2 className="mt-2.5 text-xl font-extrabold text-ink">
                Top 3 Rekomendasi Program Pelatihan
              </h2>
              {result.ringkasan_cv && result.ringkasan_cv !== '-' && (
                <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                  <strong className="text-ink">Ringkasan CV:</strong> {result.ringkasan_cv}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-xs font-semibold text-ink hover:bg-surface-muted"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Analisis Ulang
            </button>
          </div>

          <div className="space-y-4">
            {(result.rekomendasi_teratas || []).map((item, idx) => {
              const matchedHref =
                findMatchedProgramSlug(item.program, activePrograms) || '/programs';
              const scorePct = Math.max(0, Math.min(100, Number(item.skor_akhir) || 0));

              return (
                <div
                  key={item.program}
                  className={`rounded-2xl border p-5 ${
                    idx === 0
                      ? 'border-primary bg-warning-bg/45'
                      : 'border-border bg-surface-subtle'
                  }`}
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-block rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-bold text-white">
                          Peringkat #{item.peringkat || idx + 1}
                        </span>
                        <span className="rounded-full border border-primary/30 bg-surface px-2.5 py-0.5 text-[11px] font-bold text-primary-dark">
                          Kecocokan {scorePct}%
                        </span>
                      </div>

                      <h3 className="mt-2.5 text-base font-extrabold text-ink">{item.program}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                        {DS_MAJOR_CATALOG[item.program] ||
                          'Program pelatihan berbasis praktik industri bersertifikat resmi BNSP.'}
                      </p>

                      {/* Progress bar skor */}
                      <div className="mt-3 max-w-md">
                        <div className="h-2 w-full overflow-hidden rounded-full bg-border/60">
                          <div
                            className="h-full rounded-full bg-primary transition-all"
                            style={{ width: `${scorePct}%` }}
                          />
                        </div>
                        <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-ink-muted">
                          <span>Skor Kuesioner: {item.skor_kuesioner_rf ?? 0}%</span>
                          <span>Skor CV: {item.skor_cv ?? 0}%</span>
                        </div>
                      </div>

                      {Array.isArray(item.skill_relevan_cv) && item.skill_relevan_cv.length > 0 && (
                        <div className="mt-3 flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-semibold text-ink">
                            Skill relevan di CV:
                          </span>
                          {item.skill_relevan_cv.map((skill) => (
                            <span
                              key={skill}
                              className="rounded-full border border-border bg-surface px-2.5 py-0.5 text-[11px] font-medium text-ink"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      )}

                      {item.alasan_cv && item.alasan_cv !== '-' && (
                        <p className="mt-2 text-xs italic text-ink-muted">
                          &ldquo;{item.alasan_cv}&rdquo;
                        </p>
                      )}
                    </div>

                    <Link
                      to={matchedHref}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-white transition hover:bg-primary-dark"
                    >
                      Lihat Program <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

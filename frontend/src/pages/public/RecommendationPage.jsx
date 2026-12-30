import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useOutletContext } from 'react-router-dom';
import { isProgramRegistrationOpen } from '../../features/home/shared/constants';
import { EXTERNAL_LINK_PROPS, getRegistrationTarget } from '../../utils/registrationTarget';
import { usePageTitle } from '../../hooks/usePageTitle';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Heart,
  Lightbulb,
  LineChart,
  ListTodo,
  Loader2,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  User,
  Users,
  Waves,
  Wrench,
} from 'lucide-react';
import { publicApi } from '../../api/portalApi';
import {
  DS_INTEREST_OPTIONS,
  DS_MAJOR_CATALOG,
  parseDsConfig,
  predictProgramRecommendation,
} from '../../services/dsRecommendationService';
import { useUnsavedChanges } from '../../hooks/useUnsavedChanges';
import ConfirmModal from '../../components/admin/ConfirmModal';
import { RETURN_TO_HERO_KEY } from '../../utils/returnToHero';
import { CV_TOO_LARGE_MESSAGE, MAX_CV_BYTES, validateCvFile } from '../../utils/cvFile';

const MIN_AGE = 15;
const MAX_AGE = 60;

const STEPS = [
  { id: 'langkah-profil', label: 'Profil' },
  { id: 'langkah-gaya-kerja', label: 'Gaya Kerja' },
  { id: 'langkah-cv', label: 'Unggah CV' },
];

// Ikon outline di kedua ujung tiap slider sesuai desain UI/UX (kunci = dimension.key)
const SLIDER_ICONS = {
  introversionScore: [Users, User],
  sensingScore: [Lightbulb, Wrench],
  thinkingScore: [Heart, LineChart],
  judgingScore: [Waves, ListTodo],
};

const GENDER_OPTIONS = [
  { value: 'Male', label: 'Laki-laki' },
  { value: 'Female', label: 'Perempuan' },
];
const EDUCATION_OPTIONS = [
  { value: '0', label: 'SMA / SMK / Diploma / Sarjana (S1)' },
  { value: '1', label: 'Pascasarjana (S2 / S3)' },
];

function findMatchedProgram(dsProgramName, activePrograms) {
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
  return match || null;
}

function formatFileSize(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}

function ageError(age) {
  if (age === '') return 'Isi usia kamu.';
  const num = Number(age);
  if (!Number.isInteger(num)) return 'Usia harus berupa angka bulat.';
  if (num < MIN_AGE || num > MAX_AGE) return `Usia harus antara ${MIN_AGE} dan ${MAX_AGE} tahun.`;
  return '';
}

const fieldClass = (invalid) =>
  `h-11 w-full rounded-xl border bg-surface px-4 text-sm text-ink outline-none transition placeholder:text-ink-muted/60 focus:border-primary focus:ring-2 focus:ring-primary/15 ${
    invalid ? 'border-danger' : 'border-border'
  }`;

function FieldError({ children }) {
  if (!children) return null;
  return <p className="mt-1.5 text-[11px] font-medium text-danger">{children}</p>;
}

function SelectField({ id, label, value, onChange, placeholder, options, error, fieldRef }) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-ink">
        {label}
      </label>
      <div className="relative mt-1.5">
        <select
          ref={fieldRef}
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={Boolean(error)}
          className={`${fieldClass(Boolean(error))} cursor-pointer appearance-none pr-10 ${
            value === '' ? 'text-ink-muted/70' : ''
          }`}
        >
          <option value="" disabled>
            {placeholder}
          </option>
          {options.map((opt) => (
            <option key={opt.value} value={opt.value} className="text-ink">
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-primary" />
      </div>
      <FieldError>{error}</FieldError>
    </div>
  );
}

function SectionTitle({ number, title, description }) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">
        {number}
      </span>
      <div>
        <h2 className="text-base font-bold text-ink">{title}</h2>
        {description && <p className="mt-0.5 text-xs text-ink-muted">{description}</p>}
      </div>
    </div>
  );
}

function Stepper({ steps, currentIdx, complete, onStepClick }) {
  return (
    <ol className="flex items-start">
      {steps.map((step, idx) => {
        const done = complete[idx];
        const active = done || idx === currentIdx;
        return (
          <li key={step.id} className={`flex items-start ${idx < steps.length - 1 ? 'flex-1' : ''}`}>
            <button
              type="button"
              onClick={() => onStepClick(idx)}
              className="group flex w-16 shrink-0 cursor-pointer flex-col items-center gap-1.5 sm:w-24"
              aria-current={idx === currentIdx ? 'step' : undefined}
            >
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold transition-colors duration-300 ${
                  active
                    ? 'border-primary bg-primary text-white'
                    : 'border-stone-300 bg-surface text-stone-400 group-hover:border-stone-400'
                }`}
              >
                {done ? <Check className="h-4 w-4" strokeWidth={3} /> : idx + 1}
              </span>
              <span
                className={`text-center text-[11px] leading-tight font-semibold transition-colors duration-300 sm:text-xs ${
                  active ? 'text-primary-dark' : 'text-stone-400'
                }`}
              >
                {step.label}
              </span>
            </button>
            {idx < steps.length - 1 && (
              <span className="mt-4 h-0.5 flex-1 overflow-hidden rounded-full bg-stone-200">
                <span
                  className={`block h-full bg-primary transition-transform duration-500 ease-out origin-left ${
                    done ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export default function RecommendationPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { settings } = useOutletContext() || {};
  // Teks kuis dari server (pengaturan publik), cadangan teks bawaan
  const config = parseDsConfig(settings?.ds_quiz_config);
  usePageTitle('Rekomendasi Jurusan');
  const [activePrograms, setActivePrograms] = useState([]);
  const [age, setAge] = useState('');
  const [ageTouched, setAgeTouched] = useState(false);
  const [gender, setGender] = useState('');
  const [education, setEducation] = useState('');
  const [interest, setInterest] = useState('');
  const [scores, setScores] = useState({
    introversionScore: 5,
    sensingScore: 5,
    thinkingScore: 5,
    judgingScore: 5,
  });
  // Slider baru dianggap terisi setelah benar-benar digeser
  const [touchedScores, setTouchedScores] = useState({});
  const [cvFile, setCvFile] = useState(null);
  const [cvError, setCvError] = useState('');
  const [pakaiLlm, setPakaiLlm] = useState(() => Boolean(config.pakai_llm_default));
  // Pengaturan server dimuat setelah halaman tampil: ikuti nilai bawaan admin selama pengunjung
  // belum mengubah pilihan sendiri (penyesuaian state saat render, tanpa effect)
  const [llmDefaultSeen, setLlmDefaultSeen] = useState(config.pakai_llm_default);
  const [llmTouched, setLlmTouched] = useState(false);
  if (llmDefaultSeen !== config.pakai_llm_default) {
    setLlmDefaultSeen(config.pakai_llm_default);
    if (!llmTouched) setPakaiLlm(Boolean(config.pakai_llm_default));
  }
  const [dragActive, setDragActive] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [result, setResult] = useState(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [stickyTop, setStickyTop] = useState(78);

  const fileInputRef = useRef(null);
  const submittingRef = useRef(false);
  const stepperRef = useRef(null);
  const sectionRefs = useRef([]);
  const fieldRefs = useRef({});

  useEffect(() => {
    publicApi
      .getPrograms(false)
      .then((res) => setActivePrograms(res.data?.data || []))
      .catch(() => {});
  }, []);

  // Halaman dibuka dari tengah beranda: mulai dari atas
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  // Stepper menempel tepat di bawah navbar
  useLayoutEffect(() => {
    const measure = () => {
      const header = document.querySelector('header');
      if (header) setStickyTop(header.getBoundingClientRect().height);
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  const dims = config.dimensions;
  const ageMsg = ageError(age);
  const profileComplete = !ageMsg && gender !== '' && education !== '' && interest !== '';
  const styleComplete = dims.every((dim) => touchedScores[dim.key]);
  const cvComplete = Boolean(cvFile);
  const stepComplete = [profileComplete, styleComplete, cvComplete];

  const hasAnyInput =
    age !== '' ||
    gender !== '' ||
    education !== '' ||
    interest !== '' ||
    Object.keys(touchedScores).length > 0 ||
    Boolean(cvFile);
  const blocker = useUnsavedChanges(hasAnyInput && !result && !submitting);

  // Langkah yang sedang dilihat mengikuti posisi scroll
  useEffect(() => {
    if (result) return undefined;
    const onScroll = () => {
      const offset = stickyTop + (stepperRef.current?.offsetHeight || 0) + 48;
      let idx = 0;
      sectionRefs.current.forEach((section, i) => {
        if (section && section.getBoundingClientRect().top <= offset) idx = i;
      });
      // Sudah mentok bawah: langkah terakhir
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        idx = STEPS.length - 1;
      }
      setCurrentStep(idx);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [result, stickyTop]);

  const scrollToElement = useCallback(
    (el, focusEl) => {
      if (!el) return;
      const offset = stickyTop + (stepperRef.current?.offsetHeight || 0) + 24;
      const top = el.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      focusEl?.focus({ preventScroll: true });
    },
    [stickyTop]
  );

  const goHome = () => {
    sessionStorage.setItem(RETURN_TO_HERO_KEY, '1');
    const cameFromHome = location.state?.from === 'home-hero' && window.history.state?.idx > 0;
    if (cameFromHome) navigate(-1);
    else navigate('/');
  };

  const handlePickedFile = async (file) => {
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (!file) return;
    // Hanya PDF, maks. 2 MB; file yang ditolak tidak disimpan sehingga tidak ikut terkirim
    const error = await validateCvFile(file);
    if (error) {
      setCvError(error);
      return;
    }
    setCvError('');
    setCvFile(file);
  };

  // Daftar isian wajib sesuai urutan tampil, untuk mencari yang pertama belum diisi
  const missingFields = [
    ageMsg && { key: 'age', step: 0 },
    gender === '' && { key: 'gender', step: 0 },
    education === '' && { key: 'education', step: 0 },
    interest === '' && { key: 'interest', step: 0 },
    ...dims.filter((dim) => !touchedScores[dim.key]).map((dim) => ({ key: dim.key, step: 1 })),
    !cvFile && { key: 'cv', step: 2 },
  ].filter(Boolean);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submittingRef.current) return;
    // Pengaman terakhir: CV di atas 2 MB tidak pernah dikirim
    if (cvFile && cvFile.size > MAX_CV_BYTES) {
      setCvFile(null);
      setCvError(CV_TOO_LARGE_MESSAGE);
      return;
    }

    if (missingFields.length > 0) {
      setShowErrors(true);
      setAgeTouched(true);
      setErrorMsg('');
      const first = missingFields[0];
      const target = fieldRefs.current[first.key];
      scrollToElement(target?.closest('[data-field]') || target, target);
      return;
    }

    submittingRef.current = true;
    setErrorMsg('');
    setSubmitting(true);
    try {
      const data = await predictProgramRecommendation({
        age: Number(age),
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
      const status = err?.response?.status;
      const detail = err?.response?.data?.detail;
      setErrorMsg(
        (status === 429 && 'Terlalu banyak percobaan, coba lagi dalam 1 menit.') ||
          (status === 413 && CV_TOO_LARGE_MESSAGE) ||
          (typeof detail === 'string' && detail) ||
          'Gagal menganalisis rekomendasi. Pastikan PDF CV berisi teks (bukan hasil scan gambar), lalu coba lagi.'
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setResult(null);
    setErrorMsg('');
  };

  const isIncomplete = missingFields.length > 0;
  const fieldErr = (key) => showErrors && missingFields.some((f) => f.key === key);

  return (
    <div className="mx-auto max-w-4xl px-4 pt-6 pb-36 sm:px-6 sm:pt-8 sm:pb-24 lg:px-8">
      <button
        type="button"
        onClick={goHome}
        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-primary px-4 text-sm font-semibold text-primary transition-colors duration-200 hover:bg-primary hover:text-white focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:outline-none"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke Beranda
      </button>

      <div className="mt-6 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-warning-bg px-3.5 py-1 text-xs font-bold text-primary">
          <Sparkles className="h-3.5 w-3.5" />
          Rekomendasi Jurusan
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
        <form onSubmit={handleSubmit} noValidate className="mt-8">
          <div
            ref={stepperRef}
            className="sticky z-30 -mx-4 bg-cream/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-2xl"
            style={{ top: stickyTop }}
          >
            <div className="mx-auto max-w-md">
              <Stepper
                steps={STEPS}
                currentIdx={currentStep}
                complete={stepComplete}
                onStepClick={(idx) => scrollToElement(sectionRefs.current[idx])}
              />
            </div>
          </div>

          <div className="mt-4 space-y-6">
            {/* Langkah 1: Profil */}
            <section
              id={STEPS[0].id}
              ref={(el) => {
                sectionRefs.current[0] = el;
              }}
              className="rounded-2xl border border-border bg-surface p-5 shadow-xs sm:p-6"
            >
              <SectionTitle
                number={1}
                title="Profil Singkat & Bidang Minat"
                description="Bantu kami mengenal latar belakangmu."
              />

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div data-field>
                  <label htmlFor="ds-age" className="block text-xs font-semibold text-ink">
                    Usia (tahun)
                  </label>
                  <input
                    ref={(el) => {
                      fieldRefs.current.age = el;
                    }}
                    id="ds-age"
                    type="number"
                    inputMode="numeric"
                    min={MIN_AGE}
                    max={MAX_AGE}
                    step="1"
                    placeholder="Contoh: 20"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    onBlur={() => age !== '' && setAgeTouched(true)}
                    aria-invalid={Boolean(ageTouched && ageMsg)}
                    className={`mt-1.5 ${fieldClass(Boolean(ageTouched && ageMsg))}`}
                  />
                  <FieldError>{ageTouched ? ageMsg : ''}</FieldError>
                </div>

                <div data-field>
                  <SelectField
                    id="ds-gender"
                    label="Jenis Kelamin"
                    value={gender}
                    onChange={setGender}
                    placeholder="Pilih jenis kelamin"
                    options={GENDER_OPTIONS}
                    error={fieldErr('gender') ? 'Pilih jenis kelamin.' : ''}
                    fieldRef={(el) => {
                      fieldRefs.current.gender = el;
                    }}
                  />
                </div>

                <div data-field>
                  <SelectField
                    id="ds-education"
                    label="Pendidikan Terakhir"
                    value={education}
                    onChange={setEducation}
                    placeholder="Pilih pendidikan terakhir"
                    options={EDUCATION_OPTIONS}
                    error={fieldErr('education') ? 'Pilih pendidikan terakhir.' : ''}
                    fieldRef={(el) => {
                      fieldRefs.current.education = el;
                    }}
                  />
                </div>

                <div data-field>
                  <SelectField
                    id="ds-interest"
                    label="Bidang Minat Utama"
                    value={interest}
                    onChange={setInterest}
                    placeholder="Pilih bidang minat"
                    options={DS_INTEREST_OPTIONS}
                    error={fieldErr('interest') ? 'Pilih bidang minat.' : ''}
                    fieldRef={(el) => {
                      fieldRefs.current.interest = el;
                    }}
                  />
                </div>
              </div>
            </section>

            {/* Langkah 2: Gaya Kerja (4 skala 0-10) */}
            <section
              id={STEPS[1].id}
              ref={(el) => {
                sectionRefs.current[1] = el;
              }}
              className="rounded-2xl border border-border bg-surface p-5 shadow-xs sm:p-6"
            >
              <SectionTitle
                number={2}
                title="Gaya Kerja"
                description="Geser setiap skala sesuai kebiasaanmu. Tidak ada jawaban benar atau salah."
              />

              <div className="mt-3 divide-y divide-border/70">
                {dims.map((dim, idx) => {
                  const val = scores[dim.key] ?? 5;
                  const touched = Boolean(touchedScores[dim.key]);
                  const [LeftIcon, RightIcon] = SLIDER_ICONS[dim.key] || [ArrowLeft, ArrowRight];
                  const invalid = fieldErr(dim.key);
                  return (
                    <div key={dim.key} data-field className="py-5 last:pb-1">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-bold text-ink">
                            {idx + 1}. {dim.title}
                          </p>
                          <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                            {dim.question}
                          </p>
                        </div>
                        {touched ? (
                          <span className="shrink-0 rounded-full bg-primary px-3 py-1 text-xs font-bold text-white">
                            {val} / 10
                          </span>
                        ) : (
                          <span
                            className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                              invalid ? 'bg-danger-bg text-danger' : 'bg-stone-100 text-stone-500'
                            }`}
                          >
                            Belum diisi
                          </span>
                        )}
                      </div>

                      <div className="mt-3 flex items-center gap-3">
                        <span
                          aria-hidden="true"
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border/70 bg-surface-subtle text-primary/75"
                        >
                          <LeftIcon className="h-4 w-4" strokeWidth={1.9} />
                        </span>
                        <input
                          ref={(el) => {
                            fieldRefs.current[dim.key] = el;
                          }}
                          type="range"
                          min={0}
                          max={10}
                          step={0.5}
                          value={val}
                          aria-label={dim.title}
                          aria-valuetext={touched ? `${val} dari 10` : 'Belum diisi'}
                          data-touched={touched}
                          style={{ '--fill': touched ? `${val * 10}%` : '0%' }}
                          onChange={(e) => {
                            setScores((prev) => ({ ...prev, [dim.key]: Number(e.target.value) }));
                            setTouchedScores((prev) => ({ ...prev, [dim.key]: true }));
                          }}
                          className="range-lpk min-w-0 flex-1"
                        />
                        <span
                          aria-hidden="true"
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border/70 bg-surface-subtle text-primary/75"
                        >
                          <RightIcon className="h-4 w-4" strokeWidth={1.9} />
                        </span>
                      </div>

                      <div className="mt-1.5 flex items-start justify-between gap-4 text-[11px] leading-snug text-ink-muted">
                        <span>{dim.leftLabel}</span>
                        <span className="text-right">{dim.rightLabel}</span>
                      </div>
                      {invalid && <FieldError>Geser skala ini sesuai kebiasaanmu.</FieldError>}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Langkah 3: Unggah CV */}
            <section
              id={STEPS[2].id}
              ref={(el) => {
                sectionRefs.current[2] = el;
              }}
              className="rounded-2xl border border-border bg-surface p-5 shadow-xs sm:p-6"
            >
              <SectionTitle
                number={3}
                title="Unggah CV (PDF)"
                description="Kami membaca pengalaman, pendidikan, dan keahlian dari CV kamu."
              />
              <p className="mt-2 text-xs text-ink-muted">CV diproses AI hanya untuk memberi rekomendasi jurusan.</p>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={(e) => handlePickedFile(e.target.files?.[0])}
              />

              <div data-field className="mt-5">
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
                    className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-7 text-center transition ${
                      dragActive
                        ? 'border-primary bg-warning-bg/40'
                        : fieldErr('cv') || cvError
                          ? 'border-danger/60 bg-danger-bg/40'
                          : 'border-border-dashed bg-surface-subtle'
                    }`}
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <Upload className="h-5 w-5" />
                    </div>
                    <p className="mt-3 text-sm font-semibold text-ink">
                      Seret file CV ke sini atau pilih dari perangkat
                    </p>
                    <p className="mt-1 text-xs text-ink-muted">
                      PDF, maks. 2 MB · berisi teks (bukan foto/scan).
                    </p>
                    <button
                      ref={(el) => {
                        fieldRefs.current.cv = el;
                      }}
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="mt-4 min-h-11 rounded-full border border-primary px-5 text-sm font-semibold text-primary transition-colors hover:bg-primary hover:text-white"
                    >
                      Pilih File CV (.pdf)
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-surface-subtle p-4 ring-1 ring-primary/25">
                    <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-lg bg-primary text-white">
                      <span className="text-[10px] leading-none font-extrabold tracking-wide">PDF</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-ink">{cvFile.name}</p>
                      <p className="text-xs text-ink-muted">
                        {formatFileSize(cvFile.size)} &bull; Siap dianalisis
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-primary px-3.5 text-xs font-semibold text-primary transition-colors hover:bg-primary hover:text-white"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Ganti
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCvFile(null);
                          setCvError('');
                        }}
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-danger/40 px-3.5 text-xs font-semibold text-danger transition-colors hover:bg-danger-bg"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Hapus
                      </button>
                    </div>
                  </div>
                )}

                {cvError ? (
                  <p role="alert" className="mt-2 flex items-start gap-1.5 text-xs font-medium text-danger">
                    <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" />
                    {cvError}
                  </p>
                ) : (
                  fieldErr('cv') && <FieldError>Unggah CV kamu dalam format PDF.</FieldError>
                )}
              </div>

              {config.allow_user_llm_toggle && (
                <label className="mt-4 flex min-h-11 cursor-pointer items-center gap-2.5 text-xs font-medium text-ink">
                  <input
                    type="checkbox"
                    checked={pakaiLlm}
                    onChange={(e) => {
                      setLlmTouched(true);
                      setPakaiLlm(e.target.checked);
                    }}
                    className="h-4 w-4 rounded accent-primary"
                  />
                  <span>Analisis CV lebih detail (proses sedikit lebih lama)</span>
                </label>
              )}
            </section>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mt-6 flex items-start gap-2.5 rounded-2xl border border-danger/30 bg-danger-bg px-4 py-3 text-xs font-medium text-danger"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="mt-8 flex flex-col items-center gap-2">
            <button
              type="submit"
              disabled={submitting}
              aria-disabled={isIncomplete || submitting}
              aria-busy={submitting}
              className={`inline-flex min-h-12 items-center gap-2 rounded-full px-8 text-sm font-bold text-white shadow-md transition ${
                submitting
                  ? 'cursor-wait bg-primary/80'
                  : isIncomplete
                    ? 'bg-primary/45 hover:bg-primary/55'
                    : 'bg-primary hover:bg-primary-dark'
              }`}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Sedang menganalisis...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Dapatkan Rekomendasi Jurusan
                </>
              )}
            </button>
            {isIncomplete && !submitting && (
              <p className="text-center text-xs text-ink-muted">
                Lengkapi {missingFields.length} isian lagi untuk mendapatkan rekomendasi.
              </p>
            )}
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
              const matchedProgram = findMatchedProgram(item.program, activePrograms);
              // Program cocok & dibuka → langsung daftar (aturan bersama getRegistrationTarget)
              const canRegister = matchedProgram && isProgramRegistrationOpen(matchedProgram);
              const detailHref = matchedProgram ? `/programs/${matchedProgram.slug}` : '/#program-unggulan';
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

                    <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                      {canRegister ? (
                        <a
                          href={getRegistrationTarget(matchedProgram, settings).href}
                          {...EXTERNAL_LINK_PROPS}
                          className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-white transition hover:bg-primary-dark"
                        >
                          Daftar Sekarang <ArrowRight className="h-3.5 w-3.5" />
                        </a>
                      ) : null}
                      <Link
                        to={detailHref}
                        className={
                          canRegister
                            ? 'text-xs font-semibold text-primary underline-offset-2 hover:underline'
                            : 'inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-white transition hover:bg-primary-dark'
                        }
                      >
                        Lihat Program {canRegister ? null : <ArrowRight className="h-3.5 w-3.5" />}
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <ConfirmModal
        open={blocker.state === 'blocked'}
        title="Keluar dari halaman ini?"
        message="Isian rekomendasi yang sudah kamu isi akan hilang jika keluar sekarang."
        confirmLabel="Ya, keluar"
        cancelLabel="Lanjut mengisi"
        danger={false}
        onConfirm={() => blocker.proceed()}
        onCancel={() => {
          sessionStorage.removeItem(RETURN_TO_HERO_KEY);
          blocker.reset();
        }}
      />
    </div>
  );
}
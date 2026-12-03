import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Clock, CheckCircle2, ExternalLink } from 'lucide-react';
import { publicApi } from '../../api/portalApi';

export default function ProgramDetailPage() {
  const { slug } = useParams();
  const [program, setProgram] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submittedMessage, setSubmittedMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    education_level: 'SMA / SMK Sederajat',
    motivation: '',
  });

  useEffect(() => {
    publicApi
      .getProgramBySlug(slug)
      .then((res) => setProgram(res.data?.data || null))
      .catch(() => setProgram(null))
      .finally(() => setLoading(false));
  }, [slug]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setErrorMessage('');
    setSubmittedMessage('');

    try {
      const res = await publicApi.submitRegistration({
        training_program_id: program.id,
        ...form,
      });
      setSubmittedMessage(
        res.data?.message || 'Pendaftaran berhasil dikirim! Admin kami akan segera menghubungi Anda.'
      );
      setForm({
        full_name: '',
        email: '',
        phone: '',
        education_level: 'SMA / SMK Sederajat',
        motivation: '',
      });
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || 'Gagal mengirim formulir pendaftaran.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <div className="mx-auto max-w-5xl px-4 py-16 text-sm text-stone-500">Memuat detail program...</div>;
  }

  if (!program) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center">
        <p className="text-base font-semibold text-stone-700">Program pelatihan tidak ditemukan.</p>
        <Link to="/programs" className="mt-4 inline-block text-sm font-bold text-primary hover:underline">
          Kembali ke Katalog Program
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <Link
        to="/programs"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-primary"
      >
        <ArrowLeft className="h-4 w-4" /> Kembali ke Semua Program
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl border border-stone-200 bg-white p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-3 text-xs text-stone-500">
              {program.duration && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 font-semibold text-primary">
                  <Clock className="h-3.5 w-3.5" /> Durasi: {program.duration}
                </span>
              )}
              <span className="rounded-full bg-stone-100 px-3 py-1 font-semibold text-stone-700">
                Biaya:{' '}
                {Number(program.price) === 0
                  ? 'Gratis / Subsidi'
                  : `Rp ${Number(program.price).toLocaleString('id-ID')}`}
              </span>
            </div>

            <h1 className="mt-4 text-2xl font-extrabold text-stone-900 sm:text-3xl">
              {program.title}
            </h1>

            <div className="mt-6">
              <h2 className="text-base font-bold text-stone-900">Deskripsi & Materi Pelatihan</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-stone-600">
                {program.description}
              </p>
            </div>

            {program.requirements && (
              <div className="mt-6 border-t border-stone-100 pt-6">
                <h2 className="text-base font-bold text-stone-900">Persyaratan Peserta</h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-stone-600">
                  {program.requirements}
                </p>
              </div>
            )}
          </div>
        </div>

        <div>
          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-xs">
            <h2 className="text-lg font-bold text-stone-900">Formulir Pendaftaran</h2>
            <p className="mt-1 text-xs text-stone-500">
              Isi data diri Anda untuk mendaftar pada program ini.
            </p>

            {program.registration_type === 'gform' && program.gform_url ? (
              <div className="mt-5">
                <p className="text-sm text-stone-600">
                  Pendaftaran program ini dikelola melalui formulir resmi Google Form.
                </p>
                <a
                  href={program.gform_url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-bold text-white hover:bg-primary-dark"
                >
                  Buka Formulir Pendaftaran <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            ) : submittedMessage ? (
              <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                  <p>{submittedMessage}</p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-5 space-y-3.5 text-sm">
                {errorMessage && (
                  <div className="rounded-xl bg-red-50 p-3 text-xs text-red-700">{errorMessage}</div>
                )}

                <div>
                  <label className="mb-1 block font-medium text-stone-700">Nama Lengkap *</label>
                  <input
                    type="text"
                    required
                    value={form.full_name}
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 focus:border-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-medium text-stone-700">Email Aktif *</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 focus:border-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-medium text-stone-700">Nomor WhatsApp *</label>
                  <input
                    type="text"
                    required
                    placeholder="0812xxxxxxxx"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 focus:border-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-medium text-stone-700">Pendidikan Terakhir</label>
                  <select
                    value={form.education_level}
                    onChange={(e) => setForm({ ...form, education_level: e.target.value })}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 focus:border-primary focus:outline-none"
                  >
                    <option>SMP Sederajat</option>
                    <option>SMA / SMK Sederajat</option>
                    <option>Diploma (D1 - D4)</option>
                    <option>Sarjana (S1 / S2)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-medium text-stone-700">Motivasi Pelatihan</label>
                  <textarea
                    rows={3}
                    value={form.motivation}
                    onChange={(e) => setForm({ ...form, motivation: e.target.value })}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 focus:border-primary focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-full bg-primary px-4 py-2.5 font-bold text-white transition hover:bg-primary-dark disabled:opacity-50"
                >
                  {submitting ? 'Mengirim Pendaftaran...' : 'Kirim Pendaftaran'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
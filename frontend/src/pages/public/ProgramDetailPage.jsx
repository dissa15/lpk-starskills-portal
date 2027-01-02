import { useState, useEffect } from 'react';
import { useParams, Link, useOutletContext } from 'react-router-dom';
import { ArrowLeft, Clock, ExternalLink } from 'lucide-react';
import { publicApi } from '../../api/portalApi';
import { EXTERNAL_LINK_PROPS, getRegistrationTarget } from '../../utils/registrationTarget';
import { usePageTitle } from '../../hooks/usePageTitle';

export default function ProgramDetailPage() {
  const { slug } = useParams();
  const [program, setProgram] = useState(null);
  const [loading, setLoading] = useState(true);
  const { settings } = useOutletContext() || {};

  useEffect(() => {
    publicApi
      .getProgramBySlug(slug)
      .then((res) => setProgram(res.data?.data || null))
      .catch(() => setProgram(null))
      .finally(() => setLoading(false));
  }, [slug]);

  usePageTitle(program?.title || 'Program Pelatihan');

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-sm text-stone-500">
        Memuat detail program...
      </div>
    );
  }

  if (!program) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center">
        <p className="text-base font-semibold text-stone-700">Program pelatihan tidak ditemukan.</p>
        <Link
          to="/#program-unggulan"
          className="mt-4 inline-block text-sm font-bold text-primary hover:underline"
        >
          Kembali ke Semua Program
        </Link>
      </div>
    );
  }

  const isRegistrationOpen = Boolean(program.is_open);
  // Google Form bila ada, cadangan WhatsApp admin (aturan bersama getRegistrationTarget)
  const registration = getRegistrationTarget(program, settings);

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <Link
        to="/#program-unggulan"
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
              <span
                className={`inline-flex items-center rounded-full px-3 py-1 font-semibold ${
                  isRegistrationOpen
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {isRegistrationOpen ? 'Pendaftaran Dibuka' : 'Pendaftaran Belum Dibuka!'}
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
            <h2 className="text-lg font-bold text-stone-900">Pendaftaran</h2>

            {!isRegistrationOpen ? (
              <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                <p className="font-bold">Pendaftaran Belum Dibuka!</p>
                <p className="mt-1 text-xs leading-relaxed text-amber-800">
                  Pendaftaran untuk program ini sedang ditutup sementara oleh admin. Silakan cek
                  kembali secara berkala.
                </p>
              </div>
            ) : (
              <div className="mt-3">
                <p className="text-sm text-stone-600">
                  {registration.kind === 'gform'
                    ? 'Pendaftaran program ini dikelola melalui formulir resmi Google Form.'
                    : 'Hubungi admin LPK lewat WhatsApp untuk mendaftar program ini.'}
                </p>
                <a
                  href={registration.href}
                  {...EXTERNAL_LINK_PROPS}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-bold text-white hover:bg-primary-dark"
                >
                  {registration.kind === 'gform' ? 'Daftar Sekarang!' : 'Daftar via WhatsApp'}
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
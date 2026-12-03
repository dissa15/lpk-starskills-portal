import { useState, useEffect } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Star,
  Settings,
  Quote,
  Calendar,
} from 'lucide-react';
import { publicApi } from '../../api/portalApi';

const IMG = {
  hero: 'https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=1600',
  about1: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=600',
  about2: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=600',
  about3: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?w=600',
  news: 'https://images.unsplash.com/photo-1515187029135-18ee286d815b?w=800',
  doc1: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=600',
  doc2: 'https://images.unsplash.com/photo-1552664730-d307ca884978?w=600',
  doc3: 'https://images.unsplash.com/photo-1523580494863-6f3031224c94?w=600',
};

const VISI_MISI = [
  {
    no: '1',
    title: 'Pelatihan Berbasis Kebutuhan Industri',
    desc: 'Kurikulum praktis yang selaras dengan standar dunia industri.',
  },
  {
    no: '2',
    title: 'Pengembangan Kompetensi Berkelanjutan',
    desc: 'Pendampingan hard skill dan soft skill oleh praktisi ahli.',
  },
  {
    no: '3',
    title: 'Peningkatan Kesiapan Kerja & Profesionalisme',
    desc: 'Mencetak lulusan berdaya saing tinggi dan siap berkarya.',
  },
];

export default function HomePage() {
  const { settings } = useOutletContext() || { settings: {} };
  const [programs, setPrograms] = useState([]);
  const [news, setNews] = useState([]);
  const [docs, setDocs] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      publicApi.getPrograms(false),
      publicApi.getNews(false),
      publicApi.getDocumentations(),
      publicApi.getTestimonials(),
      publicApi.getStatistics(),
    ])
      .then(([pRes, nRes, dRes, tRes, sRes]) => {
        setPrograms((pRes.data?.data || []).slice(0, 6));
        setNews((nRes.data?.data || []).slice(0, 3));
        setDocs((dRes.data?.data || []).slice(0, 3));
        setTestimonials((tRes.data?.data || []).slice(0, 3));
        const statList = sRes.data?.data || [];
        if (statList.length > 0) setStats(statList[0]);
      })
      .catch((err) => console.error('Gagal memuat beranda:', err))
      .finally(() => setLoading(false));
  }, []);

  const heroBg = settings.hero_image_url || IMG.hero;

  const fallbackDocs = [
    { id: 'd1', title: 'Pembukaan Pelatihan Batch Baru', thumbnail_url: IMG.doc1 },
    { id: 'd2', title: 'Praktik Intensif Bersama Instruktur', thumbnail_url: IMG.doc2 },
    { id: 'd3', title: 'Uji Kompetensi & Sertifikasi', thumbnail_url: IMG.doc3 },
  ];

  const activeDocs = docs.length > 0 ? docs : fallbackDocs;

  return (
    <div className="overflow-x-hidden">
      {/* 1. HERO SECTION */}
      <section className="relative bg-espresso pt-32 pb-24 text-white sm:pt-40 sm:pb-32">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-35"
          style={{ backgroundImage: `url('${heroBg}')` }}
        />
        <div
          className={[
            'absolute inset-0 bg-gradient-to-r',
            'from-espresso/95 via-espresso/80 to-primary/50',
          ].join(' ')}
        />

        <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-extrabold leading-tight sm:text-5xl">
              {settings.hero_title || 'Tingkatkan Keahlian Bersama'}{' '}
              <span className="text-gold">Star Skills Innovations</span>
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-stone-200 sm:text-base">
              {settings.hero_subtitle ||
                'Lembaga Pelatihan Kerja dengan pembelajaran aplikatif, sertifikasi kompetensi, dan bimbingan karir menuju dunia industri.'}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to="/programs"
                className={[
                  'rounded-full bg-primary px-6 py-2.5 text-xs font-bold',
                  'text-white shadow-md hover:bg-primary-dark sm:text-sm',
                ].join(' ')}
              >
                Daftar Pelatihan
              </Link>
              <a
                href="#program-unggulan"
                className={[
                  'rounded-full border border-gold/60 bg-primary/40 px-6 py-2.5',
                  'text-xs font-bold text-white hover:bg-primary/70 sm:text-sm',
                ].join(' ')}
              >
                Lihat Program
              </a>
              <a
                href="#tentang-kami"
                className={[
                  'rounded-full bg-white px-6 py-2.5 text-xs font-bold',
                  'text-stone-900 shadow-md hover:bg-amber-50 sm:text-sm',
                ].join(' ')}
              >
                Kenali LPK Kami
              </a>
            </div>
          </div>
        </div>

        <div className="pointer-events-none absolute inset-x-0 -bottom-1">
          <svg
            viewBox="0 0 1440 70"
            className="h-10 w-full fill-cream sm:h-16"
            preserveAspectRatio="none"
          >
            <path d="M0,10 Q720,85 1440,10 L1440,70 L0,70 Z" />
          </svg>
        </div>
      </section>

      {/* 2. TENTANG KAMI */}
      <section
        id="tentang-kami"
        className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="relative mx-auto h-[340px] w-full max-w-md lg:col-span-5">
            <div
              className={[
                'absolute top-2 left-2 w-48 -rotate-6 overflow-hidden',
                'rounded-xl border-4 border-white shadow-lg sm:w-56',
              ].join(' ')}
            >
              <img
                src={IMG.about1}
                alt="Kegiatan 1"
                className="h-32 w-full object-cover"
              />
            </div>
            <div
              className={[
                'absolute top-24 right-2 z-10 w-52 rotate-2 overflow-hidden',
                'rounded-xl border-4 border-white shadow-xl sm:w-60',
              ].join(' ')}
            >
              <img
                src={IMG.about2}
                alt="Kegiatan 2"
                className="h-36 w-full object-cover"
              />
            </div>
            <div
              className={[
                'absolute bottom-2 left-10 z-20 w-48 -rotate-3 overflow-hidden',
                'rounded-xl border-4 border-white shadow-lg sm:w-56',
              ].join(' ')}
            >
              <img
                src={IMG.about3}
                alt="Praktik"
                className="h-32 w-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7">
            <h2 className="text-2xl font-extrabold text-stone-900 sm:text-3xl">
              Apa itu{' '}
              <span className="text-primary">Star Skills Innovations?</span>
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-stone-600">
              {settings.about_summary ||
                'LPK Star Skills Innovations adalah lembaga pelatihan kerja yang berfokus pada pengembangan kompetensi praktis, keterampilan teknologi, dan kesiapan kerja.'}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-stone-600">
              Dengan pembelajaran berbasis proyek nyata dan bimbingan praktisi,
              peserta dibekali portofolio dan sertifikasi relevan industri.
            </p>

            <div
              className={[
                'mt-5 rounded-r-xl border-l-4 border-primary bg-white p-4',
                'text-xs italic text-stone-600 shadow-xs',
              ].join(' ')}
            >
              Komitmen kami adalah menjembatani potensi setiap individu menjadi
              keahlian profesional yang siap berkarya.
            </div>

            <div className="mt-6 flex justify-end">
              <Link
                to="/programs"
                className={[
                  'rounded-full bg-primary px-6 py-2.5 text-xs font-bold',
                  'text-white hover:bg-primary-dark',
                ].join(' ')}
              >
                Jelajahi Kelas
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3. VISI & MISI */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="relative mx-auto w-full max-w-xs lg:col-span-5">
            <div className="absolute -top-5 -left-5 text-primary/80">
              <Settings className="h-14 w-14" />
            </div>
            <div
              className={[
                'relative flex aspect-square flex-col items-center justify-center',
                'rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-xl',
              ].join(' ')}
            >
              <div
                className={[
                  'flex h-24 w-24 items-center justify-center rounded-full',
                  'border-4 border-primary/30 bg-amber-50 text-3xl font-black text-primary',
                ].join(' ')}
              >
                SSI
              </div>
              <p className="mt-5 text-[11px] font-bold uppercase tracking-widest text-stone-500">
                Lembaga Pelatihan Kerja
              </p>
              <p className="mt-1 text-sm font-extrabold uppercase text-primary">
                Star Skills Innovations
              </p>
            </div>
          </div>

          <div className="relative lg:col-span-7">
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              Visi & Misi
            </span>
            <h2 className="mt-1.5 text-2xl font-extrabold text-stone-900 sm:text-3xl">
              Menjadi perusahaan pengembangan keterampilan dan inovasi terdepan
            </h2>

            <div className="mt-6 space-y-4">
              {VISI_MISI.map((item) => (
                <div key={item.no} className="flex items-start gap-4">
                  <div
                    className={[
                      'flex h-8 w-8 shrink-0 items-center justify-center',
                      'rounded-full bg-primary text-xs font-extrabold text-white',
                    ].join(' ')}
                  >
                    {item.no}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-stone-900">
                      {item.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-stone-600">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <Star
              className={[
                'pointer-events-none absolute -right-6 bottom-0 hidden',
                'h-20 w-20 fill-gold/25 text-gold/40 lg:block',
              ].join(' ')}
            />
          </div>
        </div>
      </section>

      {/* 4. PITA STATISTIK */}
      <section className="bg-primary py-9 text-white">
        <div className="mx-auto grid max-w-5xl grid-cols-2 gap-6 px-4 text-center sm:grid-cols-4">
          <div>
            <p className="text-3xl font-extrabold sm:text-4xl">
              {programs.length > 0 ? programs.length : 6}
            </p>
            <p className="mt-1 text-[11px] font-semibold uppercase text-amber-100">
              Program Pelatihan
            </p>
          </div>
          <div>
            <p className="text-3xl font-extrabold sm:text-4xl">
              {stats?.participant_total ?? 120}+
            </p>
            <p className="mt-1 text-[11px] font-semibold uppercase text-amber-100">
              Peserta Terlatih
            </p>
          </div>
          <div>
            <p className="text-3xl font-extrabold sm:text-4xl">
              {stats?.instructor_total ?? 8}
            </p>
            <p className="mt-1 text-[11px] font-semibold uppercase text-amber-100">
              Instruktur Praktisi
            </p>
          </div>
          <div>
            <p className="text-3xl font-extrabold sm:text-4xl">100%</p>
            <p className="mt-1 text-[11px] font-semibold uppercase text-amber-100">
              Pembelajaran Praktis
            </p>
          </div>
        </div>
      </section>

      {/* 5. PROGRAM UNGGULAN */}
      <section
        id="program-unggulan"
        className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="text-center">
          <h2 className="text-2xl font-extrabold uppercase text-stone-900 sm:text-3xl">
            {programs.length > 0
              ? `${programs.length} PROGRAM UNGGULAN`
              : 'PROGRAM UNGGULAN'}
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-xs text-stone-500 sm:text-sm">
            Pilih program pelatihan kerja terbaik untuk meningkatkan daya saing
            karir Anda.
          </p>
        </div>

        {loading ? (
          <p className="mt-10 text-center text-sm text-stone-500">
            Memuat program pelatihan...
          </p>
        ) : programs.length === 0 ? (
          <div
            className={[
              'mt-10 rounded-2xl border border-dashed border-stone-300',
              'bg-white p-8 text-center text-sm text-stone-500',
            ].join(' ')}
          >
            Belum ada program pelatihan yang dipublikasikan.
          </div>
        ) : (
          <div className="mt-10 grid gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {programs.map((prog) => (
              <div
                key={prog.id}
                className={[
                  'flex flex-col rounded-2xl border border-stone-200 bg-white',
                  'p-3.5 shadow-xs transition hover:-translate-y-1 hover:shadow-md',
                ].join(' ')}
              >
                <div
                  className={[
                    'flex aspect-[4/3] items-center justify-center',
                    'overflow-hidden rounded-xl bg-amber-50 text-primary',
                  ].join(' ')}
                >
                  {prog.cover_image_url ? (
                    <img
                      src={prog.cover_image_url}
                      alt={prog.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <BookOpen className="h-10 w-10 opacity-60" />
                  )}
                </div>

                <h3 className="mt-3.5 line-clamp-1 text-center text-sm font-bold text-stone-900">
                  {prog.title}
                </h3>
                <p className="mt-1.5 line-clamp-2 flex-1 text-center text-xs text-stone-500">
                  {prog.description}
                </p>

                <Link
                  to={`/programs/${prog.slug}`}
                  className={[
                    'mt-4 block w-full rounded-full bg-primary py-2',
                    'text-center text-xs font-bold text-white hover:bg-primary-dark',
                  ].join(' ')}
                >
                  Daftar Sekarang
                </Link>
              </div>
            ))}
          </div>
        )}

        <div className="mt-8 text-center">
          <Link
            to="/programs"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
          >
            Lihat Seluruh Katalog Program <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* 6. BERITA ACARA TERBARU */}
      <section
        id="berita-acara"
        className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8"
      >
        <div className="text-center">
          <h2 className="text-2xl font-extrabold uppercase text-stone-900 sm:text-3xl">
            BERITA ACARA TERBARU
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-xs text-stone-500 sm:text-sm">
            Perkembangan kegiatan pelatihan, kelulusan peserta, dan informasi
            karir terbaru.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {news.length > 0 ? (
            news.map((item) => (
              <article
                key={item.id}
                className={[
                  'flex flex-col overflow-hidden rounded-2xl',
                  'border border-stone-200 bg-white shadow-xs',
                ].join(' ')}
              >
                <div className="h-44 bg-stone-200">
                  <img
                    src={item.cover_image_url || IMG.news}
                    alt={item.title}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <span className="text-[11px] font-bold uppercase text-primary">
                    {item.category || 'Kegiatan LPK'}
                  </span>
                  <h3 className="mt-1.5 line-clamp-2 text-base font-bold text-stone-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 line-clamp-3 flex-1 text-xs text-stone-600">
                    {item.excerpt}
                  </p>
                  {item.external_url && (
                    <a
                      href={item.external_url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                    >
                      Baca Selengkapnya <ArrowRight className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </article>
            ))
          ) : (
            <div
              className={[
                'col-span-3 rounded-2xl border border-dashed border-stone-300',
                'bg-white p-8 text-center text-sm text-stone-500',
              ].join(' ')}
            >
              Belum ada berita acara yang dipublikasikan.
            </div>
          )}
        </div>
      </section>

      {/* 7. INFORMASI TERKINI */}
      <section
        id="informasi-terkini"
        className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8"
      >
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="text-2xl font-extrabold text-stone-900 sm:text-3xl">
              Temukan Informasi Terkini Seputar{' '}
              <span className="block text-primary">Star Skills Innovations</span>
            </h2>
            <p className="mt-3 text-xs leading-relaxed text-stone-600 sm:text-sm">
              Dokumentasi kelas, kunjungan industri, hingga pengumuman pembukaan
              gelombang pelatihan baru.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3 lg:col-span-7">
            {activeDocs.map((doc) => (
              <div
                key={doc.id}
                className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs"
              >
                <img
                  src={doc.thumbnail_url}
                  alt={doc.title}
                  className="h-32 w-full object-cover"
                />
                <div className="p-3.5">
                  {doc.activity_date && (
                    <span className="mb-1 inline-flex items-center gap-1 text-[10px] text-stone-400">
                      <Calendar className="h-3 w-3" />
                      {doc.activity_date.slice(0, 10)}
                    </span>
                  )}
                  <h3 className="line-clamp-2 text-xs font-bold text-stone-900">
                    {doc.title}
                  </h3>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. TESTIMONI ALUMNI */}
      <section
        id="testimoni"
        className="mx-auto max-w-6xl px-4 pt-12 pb-20 sm:px-6 lg:px-8"
      >
        <div className="text-center">
          <h2 className="text-2xl font-extrabold text-stone-900 sm:text-3xl">
            Kisah Sukses <span className="text-primary">Alumni Kami</span>
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-xs text-stone-500 sm:text-sm">
            Cerita nyata dari para alumni yang telah menyelesaikan pelatihan dan
            meniti karir profesional.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {testimonials.length > 0 ? (
            testimonials.map((item) => (
              <div
                key={item.id}
                className={[
                  'flex flex-col justify-between rounded-2xl',
                  'border border-stone-200 bg-white p-6 shadow-xs',
                ].join(' ')}
              >
                <div>
                  <div className="flex justify-end text-gold/50">
                    <Quote className="h-6 w-6" />
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-stone-600 sm:text-sm">
                    {item.story}
                  </p>
                </div>

                <div className="mt-6 flex items-center gap-3 border-t border-stone-100 pt-4">
                  <div
                    className={[
                      'flex h-10 w-10 shrink-0 items-center justify-center',
                      'rounded-full bg-amber-100 text-xs font-extrabold text-primary',
                    ].join(' ')}
                  >
                    {item.alumni_name?.charAt(0) || 'A'}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-stone-900">
                      {item.alumni_name}
                    </p>
                    <p className="text-[11px] text-primary">
                      {item.achievement || item.program_title || 'Alumni LPK'}
                    </p>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div
              className={[
                'col-span-3 rounded-2xl border border-dashed border-stone-300',
                'bg-white p-8 text-center text-sm text-stone-500',
              ].join(' ')}
            >
              Belum ada testimoni alumni yang dipublikasikan.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
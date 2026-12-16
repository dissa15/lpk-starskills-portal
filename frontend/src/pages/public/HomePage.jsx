import { useState, useEffect, useCallback } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { ArrowRight, ExternalLink, Quote, Calendar } from 'lucide-react';
import { publicApi } from '../../api/portalApi';
import { readDemoStore } from '../../services/adminStorage';
import { useMediaUrl } from '../../hooks/useMediaUrl';
import { formatDateId } from '../../utils/formatters';
import ParticipantTrendChart from '../../components/public/ParticipantTrendChart';
import NewsDetailModal from '../../components/public/NewsDetailModal';

import flyerMekanik from '../../assets/lpk/flyer-mekanik.jpg';
import flyerTeknisiAc from '../../assets/lpk/flyer-teknisi-ac.jpg';
import fotoBersama from '../../assets/lpk/foto-bersama.jpg';
import gear3d from '../../assets/lpk/gear-3d.png';
import logoSsi from '../../assets/lpk/logo-ssi.png';
import pemasanganCvt from '../../assets/lpk/pemasangan-cvt.jpg';
import pesertaUjian5 from '../../assets/lpk/peserta-ujian-5.jpg';
import pesertaUjian from '../../assets/lpk/peserta-ujian.jpg';
import star3d from '../../assets/lpk/star-3d.png';

const COLLAGE_FALLBACK = [fotoBersama, pesertaUjian5, pemasanganCvt];
const PROGRAM_FLYER_POOL = [
  flyerTeknisiAc,
  flyerMekanik,
  pemasanganCvt,
  pesertaUjian5,
  pesertaUjian,
  fotoBersama,
];

function LpkImage({ src, fallback, alt, className }) {
  const resolved = useMediaUrl(src);
  return <img src={resolved || fallback} alt={alt} className={className} />;
}

export default function HomePage() {
  const { settings, partners = [], partnersLoaded = false } = useOutletContext() || {
    settings: {},
    partners: [],
    partnersLoaded: false,
  };
  const [demoStore] = useState(() => readDemoStore());

  const [programs, setPrograms] = useState([]);
  const [news, setNews] = useState([]);
  const [articles, setArticles] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openedNews, setOpenedNews] = useState(null); // { item, fallback } berita yang sedang dibuka di pop-up
  const closeNews = useCallback(() => setOpenedNews(null), []);

  useEffect(() => {
    Promise.all([
      publicApi.getPrograms(false),
      publicApi.getNews(false),
      publicApi.getTestimonials(),
    ])
      .then(([pRes, nRes, tRes]) => {
        const apiPrograms = pRes.data?.data || [];
        const apiAllNews = nRes.data?.data || [];
        const apiTesti = tRes.data?.data || [];

        setPrograms(apiPrograms);
        setNews(apiAllNews.filter((item) => item.content_type !== 'career_trend'));
        setArticles(apiAllNews.filter((item) => item.content_type === 'career_trend'));
        setTestimonials(apiTesti);
      })
      .catch(() => {
        // Fallback jika backend belum aktif
      })
      .finally(() => setLoading(false));
  }, []);

  const homeCms = demoStore.home;
  const profileCms = demoStore.profile;
  const programSecCms = demoStore.programSection;

  const activePrograms = (programs.length > 0 ? programs : demoStore.programs || []).slice(0, 6);
  const activeNews = (news.length > 0 ? news : demoStore.news || []).slice(0, 3);
  const activeArticles = (articles.length > 0 ? articles : demoStore.articles || []).slice(0, 3);
  const activeTestimonials = (
    testimonials.length > 0 ? testimonials : demoStore.testimonials || []
  ).slice(0, 3);

  // Tampilkan kalimat resmi sesuai revisi apabila backend masih memakai teks bawaan lama
  const isLegacySeedTitle =
    settings.hero_title === 'Tingkatkan Kompetensi Kerja Bersama LPK Star Skills Innovations';
  const isLegacySeedSubtitle =
    settings.hero_subtitle ===
    'Lembaga pelatihan kerja berbasis praktik industri untuk mencetak talenta siap kerja dan berdaya saing.';

  const heroLine1 =
    !isLegacySeedTitle && settings.hero_title
      ? settings.hero_title
      : homeCms.judul_utama || 'Tingkatkan Keahlian';
  const heroLine2Accent = homeCms.kata_beraksen || 'Bersama Star Skills Innovations';
  const heroSubtitle =
    !isLegacySeedSubtitle && settings.hero_subtitle
      ? settings.hero_subtitle
      : homeCms.kalimat_pembuka ||
        'Pelatihan kerja gratis bersertifikat BNSP. Siapkan dirimu menjadi tenaga kerja terampil dan profesional siap kerja di dunia industri.';

  const gformHref = (homeCms.tombol_2_tautan || '').trim();
  const hasValidGform = gformHref.startsWith('http') && gformHref !== 'https://forms.gle/';

  const collagePhotos =
    profileCms.foto_profil && profileCms.foto_profil.length >= 3
      ? profileCms.foto_profil.slice(0, 3).map((item, idx) => ({
          src: item.url,
          fallback: COLLAGE_FALLBACK[idx % COLLAGE_FALLBACK.length],
        }))
      : [
          { src: '', fallback: fotoBersama },
          { src: '', fallback: pesertaUjian5 },
          { src: '', fallback: pemasanganCvt },
        ];

  const activePartnersCount =
    partners.length > 0
      ? partners.length
      : Array.isArray(demoStore.partners)
        ? demoStore.partners.filter((p) => p.is_active !== false).length
        : 0;

  const rawStats =
    homeCms.statistik && homeCms.statistik.length === 4
      ? homeCms.statistik
      : [
          { id: 's1', value: '2', label: 'Program Pelatihan' },
          { id: 's2', value: '10', label: 'Staf Operasional' },
          { id: 's3', value: String(activePartnersCount), label: 'Mitra Disnaker' },
          { id: 's4', value: '100%', label: 'Gratis & Bersertifikat BNSP' },
        ];

  const ribbonStats = rawStats.map((stat, idx) => {
    if (idx === 0) {
      return {
        ...stat,
        value: !loading ? String(programs.length) : stat.value,
      };
    }
    if (idx === 2) {
      return {
        ...stat,
        value: partnersLoaded ? String(activePartnersCount) : stat.value,
      };
    }
    return stat;
  });

  const galleryUrl =
    profileCms.tombol_tautan && profileCms.tombol_tautan !== '/#berita-acara'
      ? profileCms.tombol_tautan
      : 'https://drive.google.com/';
  const isExternalGallery = /^https?:\/\//i.test(galleryUrl);

  return (
    <div className="overflow-x-hidden">
      {/* 1. HERO SECTION */}
      <section className="relative bg-[#2b1c10] pt-32 pb-24 text-white sm:pt-40 sm:pb-32">
        <div className="absolute inset-0 overflow-hidden">
          <LpkImage
            src={settings.hero_image_url || homeCms.foto_latar_url}
            fallback={fotoBersama}
            alt="Kegiatan pelatihan LPK Star Skills Innovations"
            className="h-full w-full object-cover object-[center_62%] opacity-85"
          />
        </div>
        <div
          className={[
            'absolute inset-0 bg-gradient-to-r',
            'from-[#26170b]/90 via-[#3d2614]/65 to-[#5c3a1d]/25',
          ].join(' ')}
        />

        <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <h1 className="text-3xl font-extrabold leading-tight sm:text-5xl">
              {heroLine1}
              <span className="mt-1 block font-bold italic text-[#BF8E63]">
                {heroLine2Accent}
              </span>
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-stone-200 sm:text-base">
              {heroSubtitle}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a
                href="#program-unggulan"
                className="rounded-full bg-primary px-6 py-2.5 text-xs font-bold text-white shadow-md transition hover:bg-primary-dark sm:text-sm"
              >
                {homeCms.tombol_1_teks || 'Lihat Program'}
              </a>

              {hasValidGform ? (
                <a
                  href={gformHref}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-full border border-[#BF8E63] bg-primary/65 px-6 py-2.5 text-xs font-bold text-white backdrop-blur-xs transition hover:bg-primary sm:text-sm"
                >
                  {homeCms.tombol_2_teks || 'Daftar Sekarang'}
                </a>
              ) : (
                <Link
                  to="/programs"
                  className="rounded-full border border-[#BF8E63] bg-primary/65 px-6 py-2.5 text-xs font-bold text-white backdrop-blur-xs transition hover:bg-primary sm:text-sm"
                >
                  {homeCms.tombol_2_teks || 'Daftar Sekarang'}
                </Link>
              )}

              <Link
                to="/rekomendasi"
                className="rounded-full bg-white px-6 py-2.5 text-xs font-bold text-espresso shadow-md transition hover:bg-amber-50 sm:text-sm"
              >
                {homeCms.tombol_3_teks || 'Cek Rekomendasi Jurusan'}
              </Link>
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

      {/* 2. APA ITU STAR SKILLS INNOVATIONS? (Foto Diperbesar) */}
      <section
        id="tentang-kami"
        className="relative mx-auto max-w-6xl scroll-mt-24 px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="grid items-center gap-12 lg:grid-cols-12">
          {/* Kolase 3 Foto lebih besar sesuai permintaan */}
          <div className="relative mx-auto h-[410px] w-full max-w-lg lg:col-span-5">
            <div className="pointer-events-none absolute top-12 left-8 h-44 w-44 rounded-full bg-primary/20 blur-3xl" />
            <div className="pointer-events-none absolute right-6 bottom-8 h-48 w-48 rounded-full bg-[#BF8E63]/30 blur-3xl" />

            <div className="absolute top-2 left-0 w-60 -rotate-6 overflow-hidden rounded-2xl border-4 border-white shadow-lg sm:w-64">
              <LpkImage
                src={collagePhotos[0].src}
                fallback={collagePhotos[0].fallback}
                alt="Peserta pelatihan LPK Star Skills"
                className="h-40 w-full object-cover"
              />
            </div>
            <div className="absolute top-28 right-0 z-10 w-60 rotate-3 overflow-hidden rounded-2xl border-4 border-white shadow-xl sm:w-68">
              <LpkImage
                src={collagePhotos[1].src}
                fallback={collagePhotos[1].fallback}
                alt="Peserta ujian sertifikasi"
                className="h-44 w-full object-cover"
              />
            </div>
            <div className="absolute bottom-2 left-8 z-20 w-60 -rotate-3 overflow-hidden rounded-2xl border-4 border-white shadow-lg sm:w-64">
              <LpkImage
                src={collagePhotos[2].src}
                fallback={collagePhotos[2].fallback}
                alt="Praktik pemasangan CVT otomotif"
                className="h-40 w-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7">
            <h2 className="text-2xl font-extrabold text-ink sm:text-3xl">
              {profileCms.judul || 'Apa itu'}
              <span className="mt-0.5 block font-bold italic text-[#BF8E63]">
                {profileCms.kata_beraksen || 'Star Skills Innovations?'}
              </span>
            </h2>

            <p className="mt-4 text-sm leading-relaxed text-ink-muted">
              {settings.about_summary || profileCms.paragraf_1}
            </p>
            {profileCms.paragraf_2 && (
              <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                {profileCms.paragraf_2}
              </p>
            )}
            {profileCms.paragraf_3 && (
              <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                {profileCms.paragraf_3}
              </p>
            )}

            <div className="mt-5 rounded-r-xl border-l-4 border-primary bg-surface p-4 text-xs leading-relaxed italic text-ink-muted shadow-xs">
              {profileCms.kutipan}
            </div>

            <div className="mt-6 flex justify-end">
              <a
                href={galleryUrl}
                target={isExternalGallery ? '_blank' : undefined}
                rel={isExternalGallery ? 'noreferrer' : undefined}
                className="rounded-full bg-primary px-6 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-primary-dark"
              >
                {profileCms.tombol_teks || 'Lihat Galeri Kegiatan'}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 3. VISI DAN MISI (Sesuai Foto Referensi + Aset 3D) */}
      <section id="visi-misi" className="relative py-16">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          {/* Kartu Logo Putih + Gear 3D di belakang pojok kiri atas */}
          <div className="relative mx-auto w-full max-w-xs lg:col-span-5">
            <img
              src={gear3d}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 -left-14 z-0 h-36 w-36 object-contain sm:-top-14 sm:-left-16 sm:h-40 sm:w-40"
            />
            <div className="relative z-10 flex aspect-square items-center justify-center rounded-3xl border border-border bg-white p-6 shadow-[0_12px_40px_rgba(35,23,14,0.08)]">
              <LpkImage
                src={profileCms.logo_url}
                fallback={logoSsi}
                alt="Logo Resmi LPK Star Skills Innovations"
                className="h-full w-full object-contain"
              />
            </div>
          </div>

          <div className="relative z-10 lg:col-span-7">
            <span className="text-xs font-semibold text-ink-muted">Visi Dan Misi</span>
            <h2 className="mt-1 text-2xl font-extrabold leading-tight text-ink sm:text-3xl">
              {profileCms.visi_kalimat || 'Menjadi perusahaan pengembangan'}
              <span className="block font-extrabold italic text-[#BF8E63]">
                {profileCms.visi_aksen || 'keterampilan dan inovasi terdepan'}
              </span>
            </h2>
            <p className="mt-2 text-xs text-ink-muted sm:text-sm">{profileCms.visi_lanjutan}</p>

            <div className="mt-6 space-y-4">
              {profileCms.misi.map((item, idx) => (
                <div key={item.id} className="flex items-start gap-4">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-extrabold text-white shadow-xs">
                    {idx + 1}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold italic text-[#BF8E63]">{item.judul}</h3>
                    <p className="mt-0.5 text-xs leading-relaxed text-ink">{item.deskripsi}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bintang 3D besar di tepi kanan menumpuk ke pita statistik coklat */}
        <img
          src={star3d}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute right-0 -bottom-24 z-20 hidden h-72 w-auto object-contain drop-shadow-xl lg:block xl:h-80"
        />
      </section>

      {/* 4. PITA STATISTIK COKLAT */}
      <section className="relative z-10 bg-primary py-9 text-white">
        <div className="mx-auto grid max-w-5xl grid-cols-2 gap-6 px-4 text-center sm:grid-cols-4">
          {ribbonStats.map((stat) => (
            <div key={stat.id}>
              <p className="text-3xl font-extrabold sm:text-4xl">{stat.value}</p>
              <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-amber-100">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. TREN SISWA LPK STARS SKILL INNOVATION (Sesuai Desain DS) */}
      <section id="tren-peserta" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <ParticipantTrendChart />
      </section>

      {/* 6. 6 PROGRAM UNGGULAN (Kosong bila belum diisi Admin) */}
      <section id="program-unggulan" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-14 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-2xl font-extrabold uppercase text-ink sm:text-3xl">
            {programSecCms.judul_bagian || '6 PROGRAM UNGGULAN'}
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-xs text-ink-muted sm:text-sm">
            {programSecCms.subjudul}
          </p>
        </div>

        {loading ? (
          <p className="mt-10 text-center text-sm text-ink-muted">Memuat program pelatihan...</p>
        ) : activePrograms.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-border bg-surface p-10 text-center text-sm text-ink-muted">
            Belum ada program unggulan yang ditambahkan. Admin dapat mengisinya melalui panel Admin CMS.
          </div>
        ) : (
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {activePrograms.map((prog, idx) => (
              <div
                key={prog.id}
                className="flex flex-col rounded-2xl border border-border bg-surface p-4 shadow-xs transition hover:-translate-y-1 hover:shadow-md"
              >
                <div className="aspect-[4/3] overflow-hidden rounded-xl bg-surface-muted">
                  <LpkImage
                    src={prog.cover_image_url}
                    fallback={PROGRAM_FLYER_POOL[idx % PROGRAM_FLYER_POOL.length]}
                    alt={prog.title}
                    className="h-full w-full object-cover"
                  />
                </div>

                <h3 className="mt-4 line-clamp-1 text-center text-sm font-bold text-ink">
                  {prog.title}
                </h3>
                <p className="mt-1.5 line-clamp-2 flex-1 text-center text-xs leading-relaxed text-ink-muted">
                  {prog.description}
                </p>

                {prog.registration_type === 'gform' && prog.gform_url ? (
                  <a
                    href={prog.gform_url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-4 block w-full rounded-full bg-primary py-2.5 text-center text-xs font-bold text-white transition hover:bg-primary-dark"
                  >
                    Daftar Sekarang
                  </a>
                ) : (
                  <Link
                    to={`/programs/${prog.slug}`}
                    className="mt-4 block w-full rounded-full bg-primary py-2.5 text-center text-xs font-bold text-white transition hover:bg-primary-dark"
                  >
                    Daftar Sekarang
                  </Link>
                )}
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

      {/* 7. BERITA ACARA TERBARU (Kosong bila belum diisi Admin) */}
      <section id="berita-acara" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-14 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-2xl font-extrabold uppercase text-ink sm:text-3xl">
            BERITA ACARA TERBARU
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-xs text-ink-muted sm:text-sm">
            Perkembangan kegiatan pelatihan, kelulusan peserta, dan informasi karir terbaru.
          </p>
        </div>

        {activeNews.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-border bg-surface p-10 text-center text-sm text-ink-muted">
            Belum ada berita acara yang diterbitkan.
          </div>
        ) : (
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {activeNews.map((item, idx) => {
              const fallback = PROGRAM_FLYER_POOL[(idx + 2) % PROGRAM_FLYER_POOL.length];
              const openThis = () => setOpenedNews({ item, fallback });
              return (
              <article
                key={item.id}
                onClick={openThis}
                className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="h-48 overflow-hidden bg-surface-muted">
                  <LpkImage
                    src={item.cover_image_url}
                    fallback={fallback}
                    alt={item.title}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold uppercase tracking-wide text-primary">
                      {item.category || 'Kegiatan'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-ink-muted">
                      <Calendar className="h-3 w-3" />
                      {formatDateId(item.published_at || item.created_at)}
                    </span>
                  </div>
                  <h3 className="mt-2 line-clamp-2 text-base font-bold leading-snug text-ink">
                    {item.title}
                  </h3>
                  <p className="mt-2 line-clamp-3 flex-1 text-xs leading-relaxed text-ink-muted">
                    {item.excerpt}
                  </p>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      openThis();
                    }}
                    className="mt-4 inline-flex items-center gap-1 self-start text-xs font-bold text-primary hover:underline"
                  >
                    Baca Selengkapnya <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
              );
            })}
          </div>
        )}

        <NewsDetailModal
          item={openedNews?.item}
          fallbackImage={openedNews?.fallback}
          onClose={closeNews}
        />
      </section>

      {/* 8. ARTIKEL TERKINI (Kosong bila belum diisi Admin) */}
      <section
        id="informasi-terkini"
        className="relative mx-auto max-w-6xl scroll-mt-24 px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="pointer-events-none absolute top-12 left-6 h-36 w-36 rounded-full bg-primary/15 blur-3xl" />
        <div className="pointer-events-none absolute bottom-10 left-32 h-32 w-32 rounded-full bg-gold/20 blur-3xl" />

        <div className="relative grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="text-2xl font-extrabold leading-snug text-ink sm:text-3xl">
              Temukan Informasi Terkini Seputar
              <span className="mt-0.5 block font-bold italic text-[#BF8E63]">
                Star Skills Innovations
              </span>
            </h2>
            <p className="mt-3 text-xs leading-relaxed text-ink-muted sm:text-sm">
              Dokumentasi uji kompetensi, liputan kerja sama industri, hingga informasi kebijakan
              pelatihan vokasi nasional.
            </p>
          </div>

          <div className="lg:col-span-8">
            {activeArticles.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center text-sm text-ink-muted">
                Belum ada artikel terkini yang ditambahkan.
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-3">
                {activeArticles.map((art, idx) => (
                  <a
                    key={art.id}
                    href={art.external_url || '#'}
                    target={art.external_url ? '_blank' : undefined}
                    rel="noreferrer"
                    className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <div className="h-32 overflow-hidden bg-surface-muted">
                      <LpkImage
                        src={art.cover_image_url}
                        fallback={PROGRAM_FLYER_POOL[(idx + 2) % PROGRAM_FLYER_POOL.length]}
                        alt={art.title}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    </div>
                    <div className="flex flex-1 flex-col p-3.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                        {art.category || 'Berita Nasional'}
                      </span>
                      <h3 className="mt-1 line-clamp-2 flex-1 text-xs font-bold leading-snug text-ink">
                        {art.title}
                      </h3>
                      <span className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-medium text-ink-muted">
                        <ExternalLink className="h-3 w-3 text-primary" />
                        {art.source_name || 'Sumber Eksternal'}
                      </span>
                    </div>
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 9. KISAH SUKSES ALUMNI KAMI */}
      <section id="testimoni" className="mx-auto max-w-6xl scroll-mt-24 px-4 pt-12 pb-20 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-2xl font-extrabold text-ink sm:text-3xl">
            Kisah Sukses{' '}
            <span className="font-bold italic text-[#BF8E63]">Alumni Kami</span>
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-xs text-ink-muted sm:text-sm">
            Cerita nyata dari para alumni yang telah menyelesaikan pelatihan dan meniti karir
            profesional maupun berwirausaha.
          </p>
        </div>

        {activeTestimonials.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-border bg-surface p-10 text-center text-sm text-ink-muted">
            Belum ada testimoni alumni yang ditambahkan.
          </div>
        ) : (
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {activeTestimonials.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-6 shadow-xs"
              >
                <div>
                  <div className="flex justify-end text-gold/45">
                    <Quote className="h-6 w-6" />
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-ink-muted sm:text-sm">
                    &ldquo;{item.story}&rdquo;
                  </p>
                </div>

                <div className="mt-6 flex items-center gap-3 border-t border-border/60 pt-4">
                  {item.photo_url ? (
                    <LpkImage
                      src={item.photo_url}
                      fallback={logoSsi}
                      alt={item.alumni_name}
                      className="h-10 w-10 shrink-0 rounded-full border border-border object-cover"
                    />
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-warning-bg text-xs font-extrabold text-primary">
                      {item.alumni_name?.charAt(0) || 'A'}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-ink">{item.alumni_name}</p>
                    <p className="truncate text-[11px] font-medium text-primary">
                      {item.achievement || item.program_title || 'Alumni LPK'}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

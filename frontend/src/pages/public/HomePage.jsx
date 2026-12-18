import { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { ArrowRight, Quote, Calendar } from 'lucide-react';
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

function isProgramRegistrationOpen(prog) {
  const raw =
    prog?.is_open !== undefined
      ? prog.is_open
      : prog?.isOpen !== undefined
        ? prog.isOpen
        : true;

  if (typeof raw === 'boolean') return raw;
  if (typeof raw === 'number') return raw !== 0;
  const normalized = String(raw).trim().toLowerCase();
  return !(
    normalized === 'false' ||
    normalized === '0' ||
    normalized === 'off' ||
    normalized === 'no' ||
    normalized === 'closed'
  );
}

function LpkImage({ src, fallback, alt, className }) {
  const resolved = useMediaUrl(src);
  return <img src={resolved || fallback} alt={alt} className={className} />;
}

export default function HomePage() {
  const { settings, partners = [] } = useOutletContext() || {
    settings: {},
    partners: [],
  };
  const [storeData, setStoreData] = useState(() => readDemoStore());

  const [programs, setPrograms] = useState([]);
  const [news, setNews] = useState([]);
  const [articles, setArticles] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [loading, setLoading] = useState(true);

  const [openedNews, setOpenedNews] = useState(null);
  const closeNews = useCallback(() => setOpenedNews(null), []);

  const newsTrackRef = useRef(null);
  const newsCardRefs = useRef([]);
  const prevScrollLeftRef = useRef(0);
  const scrollStopTimerRef = useRef(null);
  const hasInitializedCenterRef = useRef(false);

  const [centeredNewsIdx, setCenteredNewsIdx] = useState(0);
  const [scrollDirection, setScrollDirection] = useState('idle');

  useEffect(() => {
    let active = true;

    const syncAllPublicData = async () => {
      try {
        if (typeof readDemoStore === 'function') {
          const latestStore = readDemoStore();
          if (active && latestStore) {
            setStoreData(latestStore);
          }
        }

        const [pRes, nRes, tRes, hRes] = await Promise.all([
          publicApi.getPrograms(false, { _t: Date.now() }).catch(() => null),
          publicApi.getNews(false, { _t: Date.now() }).catch(() => null),
          publicApi.getTestimonials({ _t: Date.now() }).catch(() => null),
          typeof publicApi.getHomeSettings === 'function'
            ? publicApi.getHomeSettings({ _t: Date.now() }).catch(() => null)
            : Promise.resolve(null),
        ]);

        if (!active) return;

        const apiPrograms = pRes?.data?.data;
        const apiAllNews = nRes?.data?.data;
        const apiTesti = tRes?.data?.data;
        const apiHome = hRes?.data?.data || hRes?.data;

        if (Array.isArray(apiPrograms)) {
          setPrograms(apiPrograms);
          setStoreData((prev) => ({
            ...prev,
            programs: apiPrograms,
          }));
        }
        if (Array.isArray(apiAllNews)) {
          setNews(apiAllNews.filter((item) => item.content_type !== 'career_trend'));
          setArticles(apiAllNews.filter((item) => item.content_type === 'career_trend'));
        }
        if (Array.isArray(apiTesti)) {
          setTestimonials(apiTesti);
        }
        if (apiHome) {
          setStoreData((prev) => ({
            ...prev,
            home: {
              ...prev.home,
              ...apiHome,
              statistik:
                Array.isArray(apiHome.statistik) && apiHome.statistik.length > 0
                  ? apiHome.statistik
                  : prev.home?.statistik,
            },
          }));
        }
      } catch {
        // Pertahankan data yang sudah ada jika koneksi gagal
      } finally {
        if (active) setLoading(false);
      }
    };

    syncAllPublicData();

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        syncAllPublicData();
      }
    }, 5000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncAllPublicData();
      }
    };

    window.addEventListener('focus', syncAllPublicData);
    window.addEventListener('storage', syncAllPublicData);
    window.addEventListener('lpk-home-updated', syncAllPublicData);
    window.addEventListener('lpk-programs-updated', syncAllPublicData);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      active = false;
      window.clearInterval(intervalId);
      window.removeEventListener('focus', syncAllPublicData);
      window.removeEventListener('storage', syncAllPublicData);
      window.removeEventListener('lpk-home-updated', syncAllPublicData);
      window.removeEventListener('lpk-programs-updated', syncAllPublicData);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  const homeCms = storeData.home || {};
  const profileCms = storeData.profile || {};
  const programSecCms = storeData.programSection || {};

  const activePrograms = (programs.length > 0 ? programs : storeData.programs || []).slice(0, 6);
  const activeNews = news.length > 0 ? news : storeData.news || [];
  const activeArticles = (articles.length > 0 ? articles : storeData.articles || []).slice(0, 3);
  const activeTestimonials = (
    testimonials.length > 0 ? testimonials : storeData.testimonials || []
  ).slice(0, 3);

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
      : Array.isArray(storeData.partners)
        ? storeData.partners.filter((p) => p.is_active !== false).length
        : 0;

  const rawStats =
    Array.isArray(homeCms.statistik) && homeCms.statistik.length === 4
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
        value: !loading && programs.length > 0 ? String(programs.length) : stat.value,
      };
    }
    return stat;
  });

  const DEFAULT_LPK_DRIVE_URL =
    'https://drive.google.com/drive/folders/1D1cKygHbotpmwS_N8OvRy99zWUtRERxh';

  const rawGalleryUrl = (profileCms?.tombol_tautan || '').trim();
  const isValidCustomGallery =
    rawGalleryUrl &&
    rawGalleryUrl !== '/#berita-acara' &&
    rawGalleryUrl !== '/#Foto-Kegiatan' &&
    !/drive\.google\.com\/drive\/home/i.test(rawGalleryUrl) &&
    !/^https?:\/\/drive\.google\.com\/?$/i.test(rawGalleryUrl);

  const galleryUrl = isValidCustomGallery ? rawGalleryUrl : DEFAULT_LPK_DRIVE_URL;
  const isExternalGallery = /^https?:\/\//i.test(galleryUrl);

  const cycleCount = activeNews.length;
  const loopedNews = cycleCount > 0 ? [...activeNews, ...activeNews, ...activeNews] : [];

  const updateCenteredCard = useCallback(() => {
    const track = newsTrackRef.current;
    if (!track || cycleCount === 0) return;

    const trackCenter = track.scrollLeft + track.clientWidth / 2;
    let closestIdx = 0;
    let minDistance = Infinity;

    newsCardRefs.current.forEach((card, idx) => {
      if (!card) return;
      const cardCenter = card.offsetLeft + card.offsetWidth / 2;
      const distance = Math.abs(trackCenter - cardCenter);
      if (distance < minDistance) {
        minDistance = distance;
        closestIdx = idx;
      }
    });

    setCenteredNewsIdx(closestIdx);
  }, [cycleCount]);

  useEffect(() => {
    hasInitializedCenterRef.current = false;
    if (cycleCount === 0) return;

    const frame = window.requestAnimationFrame(() => {
      const track = newsTrackRef.current;
      if (!track) return;

      const singleCycleWidth = track.scrollWidth / 3;
      if (singleCycleWidth > 0) {
        const middleCard = newsCardRefs.current[cycleCount];
        if (middleCard) {
          track.scrollLeft =
            middleCard.offsetLeft - (track.clientWidth - middleCard.offsetWidth) / 2;
        } else {
          track.scrollLeft = singleCycleWidth;
        }
      }

      prevScrollLeftRef.current = track.scrollLeft;
      hasInitializedCenterRef.current = true;
      updateCenteredCard();
    });

    return () => window.cancelAnimationFrame(frame);
  }, [cycleCount, updateCenteredCard]);

  useEffect(() => {
    return () => {
      if (scrollStopTimerRef.current) {
        window.clearTimeout(scrollStopTimerRef.current);
      }
    };
  }, []);

  const handleNewsScroll = useCallback(() => {
    const track = newsTrackRef.current;
    if (!track || cycleCount === 0) return;

    const currentLeft = track.scrollLeft;
    const delta = currentLeft - prevScrollLeftRef.current;

    if (hasInitializedCenterRef.current && Math.abs(delta) > 0.5) {
      setScrollDirection(delta > 0 ? 'right' : 'left');
    }

    const singleCycleWidth = track.scrollWidth / 3;
    if (singleCycleWidth > 0) {
      if (track.scrollLeft <= singleCycleWidth * 0.2) {
        track.scrollLeft += singleCycleWidth;
      } else if (track.scrollLeft >= singleCycleWidth * 1.8) {
        track.scrollLeft -= singleCycleWidth;
      }
    }

    prevScrollLeftRef.current = track.scrollLeft;
    updateCenteredCard();

    if (scrollStopTimerRef.current) {
      window.clearTimeout(scrollStopTimerRef.current);
    }

    scrollStopTimerRef.current = window.setTimeout(() => {
      setScrollDirection('idle');
      updateCenteredCard();
    }, 140);
  }, [cycleCount, updateCenteredCard]);

  const handleNewsStep = useCallback(
    (stepDelta) => {
      const track = newsTrackRef.current;
      if (!track || cycleCount === 0) return;

      const baseIdx = centeredNewsIdx > 0 ? centeredNewsIdx : cycleCount;
      const targetIdx = Math.min(
        Math.max(baseIdx + stepDelta, 0),
        loopedNews.length - 1
      );
      const targetCard = newsCardRefs.current[targetIdx];
      if (!targetCard) return;

      setScrollDirection(stepDelta >= 0 ? 'right' : 'left');
      const targetLeft =
        targetCard.offsetLeft - (track.clientWidth - targetCard.offsetWidth) / 2;
      track.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
    },
    [centeredNewsIdx, cycleCount, loopedNews.length]
  );

  const handleIndicatorClick = (dotIndex) => {
    if (dotIndex === 0) handleNewsStep(-1);
    else if (dotIndex === 2) handleNewsStep(1);
    else updateCenteredCard();
  };

  const indicatorDots = [0, 1, 2].map((dotIndex) => {
    const isHiddenWhileScrolling =
      (scrollDirection === 'right' && dotIndex === 2) ||
      (scrollDirection === 'left' && dotIndex === 0);
    const isCenterActive = scrollDirection === 'idle' && dotIndex === 1;

    return {
      dotIndex,
      isHiddenWhileScrolling,
      isCenterActive,
    };
  });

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

      {/* 2. APA ITU STAR SKILLS INNOVATIONS? */}
      <section
        id="tentang-kami"
        className="relative mx-auto max-w-6xl scroll-mt-24 px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="group relative mx-auto h-[410px] w-full max-w-lg lg:col-span-5">
            <div
              aria-hidden="true"
              className="lpk-dot-gold anim-move-a pointer-events-none absolute -top-5 right-3 z-0 h-24 w-24 rounded-full blur-lg"
            />
            <div
              aria-hidden="true"
              className="lpk-dot-brown anim-move-b pointer-events-none absolute top-14 -left-7 z-0 h-20 w-20 rounded-full blur-lg"
            />
            <div
              aria-hidden="true"
              className="lpk-dot-amber anim-move-c pointer-events-none absolute top-36 -right-5 z-0 h-20 w-20 rounded-full blur-lg"
            />
            <div
              aria-hidden="true"
              className="lpk-dot-gold anim-move-d pointer-events-none absolute bottom-10 -left-8 z-0 h-24 w-24 rounded-full blur-lg"
            />
            <div
              aria-hidden="true"
              className="lpk-dot-brown anim-move-c pointer-events-none absolute -bottom-5 right-8 z-0 h-20 w-20 rounded-full blur-lg"
            />
            <div
              aria-hidden="true"
              className="lpk-dot-amber anim-move-b pointer-events-none absolute -top-2 left-20 z-0 h-20 w-20 rounded-full blur-lg"
            />
            <div
              aria-hidden="true"
              className="lpk-dot-gold anim-move-a pointer-events-none absolute bottom-16 right-20 z-0 h-24 w-24 rounded-full blur-lg"
            />
            <div
              aria-hidden="true"
              className="lpk-dot-amber anim-move-d pointer-events-none absolute top-52 left-2 z-0 h-20 w-20 rounded-full blur-lg"
            />

            <div className="absolute top-2 left-0 z-10 w-60 -rotate-6 overflow-hidden rounded-2xl border-4 border-white shadow-lg transition-all duration-300 ease-out hover:z-30 hover:-translate-y-1.5 hover:rotate-0 hover:scale-[1.03] hover:border-amber-100 hover:shadow-[0_14px_30px_rgba(191,142,99,0.35)] sm:w-64">
              <LpkImage
                src={collagePhotos[0].src}
                fallback={collagePhotos[0].fallback}
                alt="Peserta pelatihan LPK Star Skills"
                className="h-40 w-full object-cover transition-transform duration-500 hover:scale-105"
              />
            </div>

            <div className="absolute top-28 right-0 z-20 w-60 rotate-3 overflow-hidden rounded-2xl border-4 border-white shadow-xl transition-all duration-300 ease-out hover:z-30 hover:-translate-y-1.5 hover:rotate-0 hover:scale-[1.03] hover:border-amber-100 hover:shadow-[0_14px_30px_rgba(191,142,99,0.35)] sm:w-68">
              <LpkImage
                src={collagePhotos[1].src}
                fallback={collagePhotos[1].fallback}
                alt="Peserta ujian sertifikasi"
                className="h-44 w-full object-cover transition-transform duration-500 hover:scale-105"
              />
            </div>

            <div className="absolute bottom-2 left-8 z-20 w-60 -rotate-3 overflow-hidden rounded-2xl border-4 border-white shadow-lg transition-all duration-300 ease-out hover:z-30 hover:-translate-y-1.5 hover:rotate-0 hover:scale-[1.03] hover:border-amber-100 hover:shadow-[0_14px_30px_rgba(191,142,99,0.35)] sm:w-64">
              <LpkImage
                src={collagePhotos[2].src}
                fallback={collagePhotos[2].fallback}
                alt="Praktik pemasangan CVT otomotif"
                className="h-40 w-full object-cover transition-transform duration-500 hover:scale-105"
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

      {/* 3. VISI DAN MISI */}
      <section id="visi-misi" className="relative py-16">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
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
              {(profileCms.misi || []).map((item, idx) => (
                <div key={item.id || idx} className="flex items-start gap-4">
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

        <img
          src={star3d}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -right-4 -bottom-14 z-20 hidden h-40 w-auto object-contain drop-shadow-lg lg:block lg:h-44 xl:h-52"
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

      {/* 5. TREN SISWA */}
      <section id="tren-peserta" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <ParticipantTrendChart />
      </section>

      {/* 6. 6 PROGRAM UNGGULAN */}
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
          <div className="mt-10 flex gap-5 overflow-x-auto pb-4 snap-x snap-mandatory scroll-smooth">
            {activePrograms.slice(0, 6).map((prog, idx) => {
              const isOpen = isProgramRegistrationOpen(prog);

              return (
                <div
                  key={prog.id}
                  className="flex w-[82%] shrink-0 snap-start flex-col rounded-2xl border border-border bg-surface p-4 shadow-xs transition hover:-translate-y-1 hover:shadow-md sm:w-[46%] lg:w-[calc((100%-2.5rem)/3)]"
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

                  {isOpen ? (
                    prog.registration_type === 'gform' && prog.gform_url ? (
                      <a
                        href={prog.gform_url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-4 block w-full rounded-full bg-primary py-2.5 text-center text-xs font-bold text-white transition hover:bg-primary-dark"
                      >
                        Daftar Sekarang!
                      </a>
                    ) : (
                      <Link
                        to={`/programs/${prog.slug}`}
                        className="mt-4 block w-full rounded-full bg-primary py-2.5 text-center text-xs font-bold text-white transition hover:bg-primary-dark"
                      >
                        Daftar Sekarang!
                      </Link>
                    )
                  ) : (
                    <button
                      type="button"
                      disabled
                      aria-disabled="true"
                      className="mt-4 block w-full cursor-not-allowed rounded-full border border-border bg-surface-muted py-2.5 text-center text-xs font-bold text-ink-muted opacity-85"
                    >
                      Pendaftaran Belum Dibuka!
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 7. BERITA ACARA TERBARU */}
      <section id="berita-acara" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-14 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-2xl font-extrabold uppercase text-ink sm:text-3xl">
            BERITA ACARA TERBARU
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-xs text-ink-muted sm:text-sm">
            Dokumentasi kegiatan, pelatihan, dan informasi terbaru seputar LPK Star Skills Innovations.
          </p>
        </div>

        {loading && cycleCount === 0 ? (
          <p className="mt-10 text-center text-sm text-ink-muted">Memuat berita acara...</p>
        ) : cycleCount === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-border bg-surface p-10 text-center text-sm text-ink-muted">
            Belum ada berita acara yang dipublikasikan.
          </div>
        ) : (
          <>
            <style>{`
              #berita-acara-track::-webkit-scrollbar {
                display: none;
              }
            `}</style>
            <div
              id="berita-acara-track"
              ref={newsTrackRef}
              onScroll={handleNewsScroll}
              style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
              className="mt-10 flex gap-6 overflow-x-auto px-[10%] py-6 sm:px-[22%]"
            >
              {loopedNews.map((item, idx) => {
                const isCentered = idx === centeredNewsIdx;
                const fallbackImg = PROGRAM_FLYER_POOL[idx % PROGRAM_FLYER_POOL.length];
                const imgSrc = item.cover_image_url || item.image_url || item.image || '';
                const dateLabel = item.published_at
                  ? formatDateId(item.published_at)
                  : item.date || '';

                return (
                  <article
                    key={`${item.id ?? idx}-${idx}`}
                    ref={(el) => {
                      newsCardRefs.current[idx] = el;
                    }}
                    onClick={() => setOpenedNews({ item, fallback: fallbackImg })}
                    className={`flex w-[310px] shrink-0 cursor-pointer flex-col overflow-hidden rounded-2xl border bg-surface transition-all duration-300 ease-out sm:w-[360px] ${
                      isCentered
                        ? 'z-10 scale-105 border-primary shadow-xl ring-2 ring-primary/30'
                        : 'scale-95 border-border opacity-75 shadow-xs hover:opacity-95'
                    }`}
                  >
                    <div className="aspect-[16/10] overflow-hidden bg-surface-muted">
                      <LpkImage
                        src={imgSrc}
                        fallback={fallbackImg}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <div className="mb-2 flex items-center justify-between gap-2 text-[11px] font-semibold text-ink-muted">
                          <span className="uppercase text-primary">
                            {item.category || 'KEGIATAN'}
                          </span>
                          {dateLabel && (
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="h-3.5 w-3.5" />
                              {dateLabel}
                            </span>
                          )}
                        </div>
                        <h3 className="line-clamp-2 text-sm font-bold text-ink sm:text-base">
                          {item.title}
                        </h3>
                        {(item.summary || item.excerpt) && (
                          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-ink-muted">
                            {item.summary || item.excerpt}
                          </p>
                        )}
                      </div>
                      <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-primary">
                        Baca Selengkapnya <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>

            <div className="mt-4 flex h-6 items-center justify-center gap-3">
              {indicatorDots.map(({ dotIndex, isHiddenWhileScrolling, isCenterActive }) => (
                <button
                  key={dotIndex}
                  type="button"
                  aria-label={
                    dotIndex === 0
                      ? 'Geser berita ke kiri'
                      : dotIndex === 2
                        ? 'Geser berita ke kanan'
                        : 'Berita di tengah'
                  }
                  onClick={() => handleIndicatorClick(dotIndex)}
                  className={`rounded-full bg-primary transition-all duration-200 ${
                    isHiddenWhileScrolling
                      ? 'pointer-events-none h-2 w-2 scale-0 opacity-0'
                      : isCenterActive
                        ? 'h-3 w-8 opacity-100'
                        : 'h-2.5 w-2.5 opacity-60 hover:opacity-100'
                  }`}
                />
              ))}
            </div>
          </>
        )}

        <NewsDetailModal
          open={Boolean(openedNews)}
          news={openedNews?.item || null}
          fallbackImage={openedNews?.fallback}
          onClose={closeNews}
        />
      </section>

      {/* 8. ARTIKEL TERKINI (Kosong bila belum diisi Admin) */}
      <section
        id="informasi-terkini"
        className="relative mx-auto max-w-6xl scroll-mt-24 px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="relative grid items-center gap-8 lg:grid-cols-12">
          {/* Kolom kiri: Teks + 3 bola blur aktif sedikit lebih besar & 20% lebih jelas */}
          <div className="relative lg:col-span-4">
            {/* Bola 1: Karamel (#BF8E63) */}
            <div
              aria-hidden="true"
              className="lpk-dot-gold anim-move-a pointer-events-none absolute -top-5 left-1 z-0 h-20 w-20 rounded-full blur-lg"
            />
            {/* Bola 2: Emas Terang (#E8BC7E) */}
            <div
              aria-hidden="true"
              className="lpk-dot-amber anim-move-c pointer-events-none absolute top-9 left-28 z-0 h-16 w-16 rounded-full blur-lg"
            />
            {/* Bola 3: Cokelat Tua (#8E6735) */}
            <div
              aria-hidden="true"
              className="lpk-dot-brown anim-move-b pointer-events-none absolute -bottom-4 left-14 z-0 h-20 w-20 rounded-full blur-lg"
            />

            <div className="relative z-10">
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
          </div>

          {/* Kolom kanan: Daftar artikel */}
          <div className="relative z-10 lg:col-span-8">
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
      
      {/* 9. TESTIMONI ALUMNI */}
      {activeTestimonials.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="text-2xl font-extrabold uppercase text-ink sm:text-3xl">
              CERITA ALUMNI
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-xs text-ink-muted sm:text-sm">
              Pengalaman peserta pelatihan yang telah tersertifikasi dan berkarya.
            </p>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {activeTestimonials.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-6 shadow-xs"
              >
                <div>
                  <Quote className="h-6 w-6 text-primary/40" />
                  <p className="mt-3 text-xs leading-relaxed text-ink-muted">{item.story}</p>
                </div>
                <div className="mt-5 border-t border-border/70 pt-3">
                  <p className="text-xs font-bold text-ink">{item.alumni_name}</p>
                  <p className="text-[11px] text-ink-muted">
                    {item.title || item.program_title || 'Alumni LPK Star Skills'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
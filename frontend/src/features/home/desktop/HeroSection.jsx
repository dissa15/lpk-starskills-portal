import { Link } from 'react-router-dom';
import LpkImage from '../shared/LpkImage';
import { fotoBersama } from '../shared/constants';
import { HERO_CTA_ID } from '../../../utils/returnToHero';

// Section desktop (dipindah apa adanya dari HomePage lama)
export default function HeroSection({ settings, homeCms, heroLine1, heroLine2Accent, heroSubtitle }) {
  return (
    <>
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

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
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
              {/* Daftar Sekarang: gulir ke section Program Unggulan di halaman ini */}
              <a
                href="#program-unggulan"
                className="rounded-full bg-primary px-6 py-2.5 text-xs font-bold text-white shadow-md transition hover:bg-primary-dark sm:text-sm"
              >
                {homeCms.tombol_2_teks || 'Daftar Sekarang'}
              </a>

              <Link
                id={HERO_CTA_ID}
                to="/rekomendasi"
                state={{ from: 'home-hero' }}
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
    </>
  );
}

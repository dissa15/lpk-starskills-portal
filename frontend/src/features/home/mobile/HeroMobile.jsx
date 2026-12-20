import { Link } from 'react-router-dom';
import LpkImage from '../shared/LpkImage';
import { fotoBersama } from '../shared/constants';
import { HERO_CTA_ID } from '../../../utils/returnToHero';

/** Hero versi mobile: foto penuh, gradasi gelap vertikal, dua tombol bertumpuk. */
export default function HeroMobile({ settings, homeCms, heroLine1, heroLine2Accent, heroSubtitle, onRegister }) {
  return (
    <section data-hero className="relative overflow-hidden bg-hero pt-[104px] pb-[76px] text-white">
      <div className="absolute inset-0">
        {/* Foto hero tidak lazy (langsung terlihat) */}
        <LpkImage
          src={settings.hero_image_url || homeCms.foto_latar_url}
          fallback={fotoBersama}
          alt="Kegiatan pelatihan LPK Star Skills Innovations"
          className="h-full w-full object-cover object-[center_40%]"
        />
      </div>
      <div className="m-hero-shade absolute inset-0" />

      <div className="relative px-5">
        <h1 className="text-[32px] leading-[1.12] font-extrabold">
          {heroLine1}
          <span className="mt-1 block font-bold italic text-gold">{heroLine2Accent}</span>
        </h1>
        <p className="mt-3 text-[14px] leading-relaxed text-stone-200">{heroSubtitle}</p>

        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            onClick={onRegister}
            className="h-12 w-full rounded-full bg-primary text-[15px] font-bold text-white shadow-md transition active:bg-primary-dark"
          >
            {homeCms.tombol_2_teks || 'Daftar Sekarang'}
          </button>
          <Link
            id={HERO_CTA_ID}
            to="/rekomendasi"
            state={{ from: 'home-hero' }}
            className="flex h-12 w-full items-center justify-center rounded-full bg-white text-[15px] font-bold text-ink shadow-md transition active:bg-surface-muted"
          >
            {homeCms.tombol_3_teks || 'Cek Rekomendasi Jurusan'}
          </Link>
        </div>
      </div>

      {/* Lengkungan krem di bawah */}
      <div className="pointer-events-none absolute inset-x-0 -bottom-px">
        <svg viewBox="0 0 390 40" className="h-8 w-full fill-cream" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0,6 Q195,52 390,6 L390,40 L0,40 Z" />
        </svg>
      </div>
    </section>
  );
}

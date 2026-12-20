import LpkImage from '../shared/LpkImage';
import gear3d from '../../../assets/lpk/gear-3d.png';
import logoSsi from '../../../assets/lpk/logo-ssi.png';

/** Visi dan misi (mobile): kartu logo, judul, dan poin bernomor. */
export default function VisionMissionMobile({ profileCms }) {
  return (
    <section id="visi-misi" className="px-4 py-10">
      <div className="relative mx-auto w-[168px]">
        <img
          src={gear3d}
          alt=""
          aria-hidden="true"
          loading="lazy"
          className="pointer-events-none absolute -top-7 -left-9 z-0 h-20 w-20 object-contain"
        />
        <div className="relative z-10 flex h-[168px] w-[168px] items-center justify-center rounded-3xl border border-border bg-white p-4 shadow-[0_12px_32px_rgba(27,19,13,0.08)]">
          <LpkImage
            src={profileCms.logo_url}
            fallback={logoSsi}
            alt="Logo Resmi LPK Star Skills Innovations"
            className="h-full w-full object-contain"
            loading="lazy"
          />
        </div>
      </div>

      <p className="mt-8 text-[12px] font-bold tracking-[.08em] text-primary uppercase">Visi dan Misi</p>
      <h2 className="mt-1 text-[22px] leading-tight font-extrabold text-ink">
        {profileCms.visi_kalimat || 'Menjadi perusahaan pengembangan'}
        <span className="block italic text-gold-deep">{profileCms.visi_aksen || 'keterampilan dan inovasi terdepan'}</span>
      </h2>
      {profileCms.visi_lanjutan && <p className="mt-2 text-[13.5px] leading-relaxed text-ink-muted">{profileCms.visi_lanjutan}</p>}

      <ol className="mt-6 space-y-4">
        {(profileCms.misi || []).map((item, idx) => (
          <li key={item.id || idx} className="flex items-start gap-3.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-[13px] font-extrabold text-white">
              {idx + 1}
            </span>
            <div>
              <h3 className="text-[15px] font-bold italic text-gold-deep">{item.judul}</h3>
              <p className="mt-0.5 text-[13px] leading-relaxed text-ink">{item.deskripsi}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

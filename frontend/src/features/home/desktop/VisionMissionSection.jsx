import LpkImage from '../shared/LpkImage';
import gear3d from '../../../assets/lpk/gear-3d.png';
import logoSsi from '../../../assets/lpk/logo-ssi.png';
import star3d from '../../../assets/lpk/star-3d.png';

// Section desktop (dipindah apa adanya dari HomePage lama)
export default function VisionMissionSection({ profileCms }) {
  return (
    <>
      {/* 3. VISI DAN MISI */}
      <section id="visi-misi" className="relative py-16">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 sm:px-6 md:grid-cols-12 lg:gap-12 lg:px-8">
          <div className="relative mx-auto w-full max-w-xs md:col-span-5">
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

          <div className="relative z-10 md:col-span-7">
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
          className="pointer-events-none absolute -right-4 -bottom-14 z-20 hidden h-36 w-auto object-contain drop-shadow-lg md:block lg:h-44 xl:h-52"
        />
      </section>
    </>
  );
}

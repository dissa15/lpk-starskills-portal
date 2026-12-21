import LpkImage from '../shared/LpkImage';

// Section desktop (dipindah apa adanya dari HomePage lama)
export default function AboutSection({ settings, profileCms, collagePhotos, galleryUrl, isExternalGallery }) {
  return (
    <>
      {/* 2. APA ITU STAR SKILLS INNOVATIONS? */}
      <section
        id="tentang-kami"
        className="relative mx-auto max-w-7xl scroll-mt-24 px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="grid items-center gap-8 md:grid-cols-12 lg:gap-12">
          <div className="group relative mx-auto h-[350px] w-full max-w-lg md:col-span-5 lg:h-[410px]">
            <div
              aria-hidden="true"
              className="lpk-dot-gold anim-move-a pointer-events-none absolute -top-5 right-3 z-0 h-24 w-24 rounded-full"
            />
            <div
              aria-hidden="true"
              className="lpk-dot-brown anim-move-b pointer-events-none absolute top-14 -left-7 z-0 h-20 w-20 rounded-full"
            />
            <div
              aria-hidden="true"
              className="lpk-dot-amber anim-move-c pointer-events-none absolute top-36 -right-5 z-0 h-20 w-20 rounded-full"
            />
            <div
              aria-hidden="true"
              className="lpk-dot-gold anim-move-d pointer-events-none absolute bottom-10 -left-8 z-0 h-24 w-24 rounded-full"
            />
            <div
              aria-hidden="true"
              className="lpk-dot-brown anim-move-c pointer-events-none absolute -bottom-5 right-8 z-0 h-20 w-20 rounded-full"
            />
            <div
              aria-hidden="true"
              className="lpk-dot-amber anim-move-b pointer-events-none absolute -top-2 left-20 z-0 h-20 w-20 rounded-full"
            />
            <div
              aria-hidden="true"
              className="lpk-dot-gold anim-move-a pointer-events-none absolute bottom-16 right-20 z-0 h-24 w-24 rounded-full"
            />
            <div
              aria-hidden="true"
              className="lpk-dot-amber anim-move-d pointer-events-none absolute top-52 left-2 z-0 h-20 w-20 rounded-full"
            />

            <div className="absolute top-2 left-0 z-10 w-52 -rotate-6 overflow-hidden rounded-2xl border-4 border-white shadow-lg transition-all duration-300 ease-out hover:z-30 hover:-translate-y-1.5 hover:rotate-0 hover:scale-[1.03] hover:border-khaki-soft hover:shadow-[0_14px_30px_rgba(191,142,99,0.35)] md:w-48 lg:w-64">
              <LpkImage
                src={collagePhotos[0].src}
                fallback={collagePhotos[0].fallback}
                alt="Peserta pelatihan LPK Star Skills"
                className="h-36 w-full object-cover transition-transform duration-500 hover:scale-105 lg:h-40"
              />
            </div>

            <div className="absolute top-24 right-0 z-20 w-52 rotate-3 overflow-hidden rounded-2xl border-4 border-white shadow-xl transition-all duration-300 ease-out hover:z-30 hover:-translate-y-1.5 hover:rotate-0 hover:scale-[1.03] hover:border-khaki-soft hover:shadow-[0_14px_30px_rgba(191,142,99,0.35)] md:w-52 lg:top-28 lg:w-68">
              <LpkImage
                src={collagePhotos[1].src}
                fallback={collagePhotos[1].fallback}
                alt="Peserta ujian sertifikasi"
                className="h-36 w-full object-cover transition-transform duration-500 hover:scale-105 lg:h-44"
              />
            </div>

            <div className="absolute bottom-2 left-6 z-20 w-52 -rotate-3 overflow-hidden rounded-2xl border-4 border-white shadow-lg transition-all duration-300 ease-out hover:z-30 hover:-translate-y-1.5 hover:rotate-0 hover:scale-[1.03] hover:border-khaki-soft hover:shadow-[0_14px_30px_rgba(191,142,99,0.35)] md:w-48 lg:left-8 lg:w-64">
              <LpkImage
                src={collagePhotos[2].src}
                fallback={collagePhotos[2].fallback}
                alt="Praktik pemasangan CVT otomotif"
                className="h-36 w-full object-cover transition-transform duration-500 hover:scale-105 lg:h-40"
              />
            </div>
          </div>

          <div className="md:col-span-7">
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
    </>
  );
}

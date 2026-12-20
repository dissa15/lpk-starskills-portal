import { useId, useState } from 'react';
import LpkImage from '../shared/LpkImage';
import { IconCaretDown, IconCaretUp } from '../shared/icons';

const COLLAGE_LAYOUT = [
  'top-0 left-0 w-[60%] -rotate-[4deg] z-10',
  'top-[22%] right-0 w-[55%] rotate-[3deg] z-20',
  'bottom-0 left-[12%] w-[56%] -rotate-[2deg] z-20',
];

/** Apa itu Star Skills Innovations (mobile): kolase, paragraf pertama, sisanya bisa dibuka. */
export default function AboutMobile({ settings, profileCms, collagePhotos, galleryUrl, isExternalGallery }) {
  const [expanded, setExpanded] = useState(false);
  const moreId = useId();
  const extra = [profileCms.paragraf_2, profileCms.paragraf_3].filter(Boolean);

  return (
    <section id="tentang-kami" className="scroll-mt-[76px] px-4 pt-12 pb-10">
      <div className="relative mx-auto h-[270px] max-w-[360px]">
        {collagePhotos.map((photo, idx) => (
          <div
            key={idx}
            className={`absolute overflow-hidden rounded-2xl border-4 border-white shadow-lg ${COLLAGE_LAYOUT[idx]}`}
          >
            <LpkImage
              src={photo.src}
              fallback={photo.fallback}
              alt={['Peserta pelatihan LPK Star Skills', 'Peserta ujian sertifikasi', 'Praktik pemasangan CVT otomotif'][idx]}
              className="aspect-[4/3] w-full object-cover"
              loading="lazy"
            />
          </div>
        ))}
      </div>

      <h2 className="mt-8 text-[24px] leading-tight font-extrabold text-ink">
        {profileCms.judul || 'Apa itu'}
        <span className="block font-bold italic text-gold-deep">{profileCms.kata_beraksen || 'Star Skills Innovations?'}</span>
      </h2>

      <p className="mt-3 text-[14px] leading-relaxed text-ink-muted">{settings.about_summary || profileCms.paragraf_1}</p>

      {extra.length > 0 && (
        <>
          <div id={moreId} hidden={!expanded}>
            {extra.map((text, idx) => (
              <p key={idx} className="mt-3 text-[14px] leading-relaxed text-ink-muted">
                {text}
              </p>
            ))}
          </div>
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={moreId}
            onClick={() => setExpanded((v) => !v)}
            className="mt-1 inline-flex min-h-11 items-center gap-1 text-[14px] font-bold text-primary"
          >
            {expanded ? 'Tutup' : 'Baca selengkapnya'}
            {expanded ? <IconCaretUp className="h-4 w-4" /> : <IconCaretDown className="h-4 w-4" />}
          </button>
        </>
      )}

      {profileCms.kutipan && (
        <blockquote className="mt-4 rounded-r-xl border-l-4 border-primary bg-surface p-4 text-[13.5px] leading-relaxed italic text-ink-muted shadow-xs">
          {profileCms.kutipan}
        </blockquote>
      )}

      <a
        href={galleryUrl}
        target={isExternalGallery ? '_blank' : undefined}
        rel={isExternalGallery ? 'noreferrer' : undefined}
        className="mt-5 flex h-12 w-full items-center justify-center rounded-full border-2 border-primary text-[14px] font-bold text-primary transition active:bg-surface-muted"
      >
        {profileCms.tombol_teks || 'Lihat Galeri Kegiatan'}
      </a>
    </section>
  );
}

import LpkImage from '../shared/LpkImage';
import { PROGRAM_FLYER_POOL } from '../shared/constants';
import { IconExternal } from '../shared/icons';
import SectionHeader from './SectionHeader';

/** Artikel terkini (mobile): daftar kartu ringkas menuju sumber eksternal. */
export default function ArticlesMobile({ activeArticles }) {
  return (
    <section id="informasi-terkini" className="scroll-mt-[76px] px-4 py-10">
      <SectionHeader
        eyebrow="Artikel"
        title="Informasi Terkini"
        subtitle="Dokumentasi uji kompetensi, liputan kerja sama industri, hingga informasi kebijakan pelatihan vokasi nasional."
      />
      {activeArticles.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-border bg-surface p-8 text-center text-[14px] text-ink-muted">
          Belum ada artikel terkini yang ditambahkan.
        </div>
      ) : (
        <ul className="mt-5 space-y-3">
          {activeArticles.map((art, idx) => (
            <li key={art.id}>
              <a
                href={art.external_url || '#'}
                target={art.external_url ? '_blank' : undefined}
                rel="noreferrer"
                className="flex items-center gap-3 rounded-[18px] border border-border bg-surface p-2.5 shadow-xs transition active:bg-surface-subtle"
              >
                <LpkImage
                  src={art.cover_image_url}
                  fallback={PROGRAM_FLYER_POOL[(idx + 2) % PROGRAM_FLYER_POOL.length]}
                  alt=""
                  className="h-[72px] w-[84px] shrink-0 rounded-xl bg-surface-muted object-cover"
                  loading="lazy"
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-[12px] font-bold tracking-wide text-primary uppercase">
                    {art.category || 'Berita Nasional'}
                  </span>
                  <span className="mt-0.5 line-clamp-2 block text-[14px] leading-snug font-bold text-ink">{art.title}</span>
                  <span className="mt-1 inline-flex items-center gap-1 text-[12px] text-ink-muted">
                    <IconExternal className="h-3.5 w-3.5 text-primary" />
                    {art.source_name || 'Sumber Eksternal'}
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

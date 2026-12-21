import { ExternalLink } from 'lucide-react';
import LpkImage from '../shared/LpkImage';
import { PROGRAM_FLYER_POOL } from '../shared/constants';

// Section desktop (dipindah apa adanya dari HomePage lama)
export default function ArticlesSection({ activeArticles }) {
  return (
    <>
      {/* 8. ARTIKEL TERKINI (Kosong bila belum diisi Admin) */}
      <section
        id="informasi-terkini"
        className="relative mx-auto max-w-7xl scroll-mt-24 px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="relative grid items-center gap-8 md:grid-cols-12">
          {/* Kolom kiri: Teks + 3 bola blur aktif sedikit lebih besar & 20% lebih jelas */}
          <div className="relative md:col-span-4">
            {/* Bola 1: Karamel (#BF8E63) */}
            <div
              aria-hidden="true"
              className="lpk-dot-gold anim-move-a pointer-events-none absolute -top-5 left-1 z-0 h-20 w-20 rounded-full"
            />
            {/* Bola 2: Emas Terang (#E8BC7E) */}
            <div
              aria-hidden="true"
              className="lpk-dot-amber anim-move-c pointer-events-none absolute top-9 left-28 z-0 h-16 w-16 rounded-full"
            />
            {/* Bola 3: Cokelat Tua (#8E6735) */}
            <div
              aria-hidden="true"
              className="lpk-dot-brown anim-move-b pointer-events-none absolute -bottom-4 left-14 z-0 h-20 w-20 rounded-full"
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
          <div className="relative z-10 md:col-span-8">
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
    </>
  );
}

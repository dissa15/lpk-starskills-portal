import { useCallback, useEffect, useState } from 'react';
import { VERSION_SWITCH_EVENT } from '../../../utils/versionSwitch';
import { ArrowRight, Calendar } from 'lucide-react';
import { useLoopCarousel } from '../../../hooks/useLoopCarousel';
import { formatDateId } from '../../../utils/formatters';
import LpkImage from '../shared/LpkImage';
import NewsDetailModal from '../shared/NewsDetailModal';
import { PROGRAM_FLYER_POOL } from '../shared/constants';
import CarouselDots from './CarouselDots';

// Section desktop (dipindah apa adanya dari HomePage lama)
export default function NewsSection({ loading, activeNews }) {
  const [openedNews, setOpenedNews] = useState(null);
  const closeNews = useCallback(() => setOpenedNews(null), []);

  // Tutup detail berita sebelum berganti ke versi mobile
  useEffect(() => {
    window.addEventListener(VERSION_SWITCH_EVENT, closeNews);
    return () => window.removeEventListener(VERSION_SWITCH_EVENT, closeNews);
  }, [closeNews]);
  const newsCarousel = useLoopCarousel(activeNews);

  return (
    <>
      {/* 7. BERITA ACARA TERBARU */}
      <section id="berita-acara" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-14 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-2xl font-extrabold uppercase text-ink sm:text-3xl">
            BERITA ACARA TERBARU
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-xs text-ink-muted sm:text-sm">
            Dokumentasi kegiatan, pelatihan, dan informasi terbaru seputar LPK Star Skills Innovations.
          </p>
        </div>

        {loading && newsCarousel.count === 0 ? (
          <p className="mt-10 text-center text-sm text-ink-muted">Memuat berita acara...</p>
        ) : newsCarousel.count === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-border bg-surface p-10 text-center text-sm text-ink-muted">
            Belum ada berita acara yang dipublikasikan.
          </div>
        ) : (
          <>
            <div
              id="berita-acara-track"
              ref={newsCarousel.trackRef}
              onScroll={newsCarousel.handleScroll}
              className="no-scrollbar mt-10 flex gap-6 overflow-x-auto px-[10%] py-6 sm:px-[22%]"
            >
              {newsCarousel.loopedItems.map((item, idx) => {
                const isCentered = idx === newsCarousel.centeredIdx;
                const fallbackImg = PROGRAM_FLYER_POOL[idx % PROGRAM_FLYER_POOL.length];
                const imgSrc = item.cover_image_url || item.image_url || item.image || '';
                const dateLabel = item.published_at
                  ? formatDateId(item.published_at)
                  : item.date || '';

                return (
                  <article
                    key={`${item.id ?? idx}-${idx}`}
                    ref={newsCarousel.setCardRef(idx)}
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

            <CarouselDots carousel={newsCarousel} label="berita" />
          </>
        )}

        <NewsDetailModal
          item={openedNews?.item || null}
          fallbackImage={openedNews?.fallback}
          onClose={closeNews}
        />
      </section>
    </>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { VERSION_SWITCH_EVENT } from '../../../utils/versionSwitch';
import { formatDateId } from '../../../utils/formatters';
import LpkImage from '../shared/LpkImage';
import NewsDetailModal from '../shared/NewsDetailModal';
import { PROGRAM_FLYER_POOL } from '../shared/constants';
import { IconArrowRight, IconCalendar } from '../shared/icons';
import NewsRow from './NewsRow';
import NewsSheet from './NewsSheet';
import SectionHeader from './SectionHeader';

/** Berita acara (mobile): satu kartu utama + dua berita ringkas; "Semua" membuka bottom sheet. */
export default function NewsMobile({ loading, activeNews }) {
  const [openedNews, setOpenedNews] = useState(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const closeNews = useCallback(() => setOpenedNews(null), []);
  const closeSheet = useCallback(() => setSheetOpen(false), []);

  // Tutup bottom sheet & detail berita sebelum berganti ke versi desktop
  useEffect(() => {
    const closeAll = () => {
      setSheetOpen(false);
      setOpenedNews(null);
    };
    window.addEventListener(VERSION_SWITCH_EVENT, closeAll);
    return () => window.removeEventListener(VERSION_SWITCH_EVENT, closeAll);
  }, []);

  const [featured, ...others] = activeNews;
  const featuredFallback = PROGRAM_FLYER_POOL[0];
  const featuredDate = featured?.published_at ? formatDateId(featured.published_at) : featured?.date || '';

  return (
    <section id="berita-acara" className="scroll-mt-[76px] px-4 py-10">
      <SectionHeader
        eyebrow="Kabar terbaru"
        title="Berita Acara"
        subtitle="Dokumentasi kegiatan, pelatihan, dan informasi terbaru seputar LPK Star Skills Innovations."
        action={
          activeNews.length > 0 && (
            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              className="inline-flex min-h-11 shrink-0 items-center gap-1 text-[14px] font-bold text-primary"
            >
              Semua <IconArrowRight className="h-4 w-4" weight="bold" />
            </button>
          )
        }
      />

      {loading && !featured ? (
        <p className="mt-6 text-center text-[14px] text-ink-muted">Memuat berita acara...</p>
      ) : !featured ? (
        <div className="mt-6 rounded-2xl border border-dashed border-border bg-surface p-8 text-center text-[14px] text-ink-muted">
          Belum ada berita acara yang dipublikasikan.
        </div>
      ) : (
        <>
          <button
            type="button"
            onClick={() => setOpenedNews({ item: featured, fallback: featuredFallback })}
            className="mt-5 block w-full overflow-hidden rounded-[20px] border border-border bg-surface text-left shadow-xs transition active:bg-surface-subtle"
          >
            <LpkImage
              src={featured.cover_image_url || featured.image_url || featured.image || ''}
              fallback={featuredFallback}
              alt=""
              className="aspect-video w-full bg-surface-muted object-cover"
              loading="lazy"
            />
            <span className="block p-4">
              <span className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-warning-bg px-2.5 py-0.5 text-[12px] font-semibold text-primary">
                  {featured.category || 'Kegiatan'}
                </span>
                {featuredDate && (
                  <span className="inline-flex items-center gap-1 text-[12px] text-ink-muted">
                    <IconCalendar className="h-3.5 w-3.5" />
                    {featuredDate}
                  </span>
                )}
              </span>
              <span className="mt-2 line-clamp-3 block text-[17px] leading-snug font-bold text-ink">{featured.title}</span>
              {(featured.summary || featured.excerpt) && (
                <span className="mt-1.5 line-clamp-2 block text-[13px] leading-relaxed text-ink-muted">
                  {featured.summary || featured.excerpt}
                </span>
              )}
              <span className="mt-3 inline-flex items-center gap-1 text-[14px] font-bold text-primary">
                Baca selengkapnya <IconArrowRight className="h-4 w-4" weight="bold" />
              </span>
            </span>
          </button>

          {others.length > 0 && (
            <div className="mt-3 space-y-1">
              {others.slice(0, 2).map((item, idx) => {
                const fallback = PROGRAM_FLYER_POOL[(idx + 1) % PROGRAM_FLYER_POOL.length];
                return (
                  <NewsRow key={item.id ?? idx} item={item} fallback={fallback} onOpen={() => setOpenedNews({ item, fallback })} />
                );
              })}
            </div>
          )}
        </>
      )}

      <NewsSheet
        open={sheetOpen}
        items={activeNews}
        onClose={closeSheet}
        onOpenItem={(item, fallback) => {
          setSheetOpen(false);
          setOpenedNews({ item, fallback });
        }}
      />
      <NewsDetailModal
        item={openedNews?.item || null}
        fallbackImage={openedNews?.fallback}
        onClose={closeNews}
      />
    </section>
  );
}

import { useEffect, useMemo, useRef } from 'react';
import { Calendar, ExternalLink, X } from 'lucide-react';
import { useMediaUrl } from '../../../hooks/useMediaUrl';
import { formatDateId } from '../../../utils/formatters';
import { sanitizeHtml } from '../../../utils/sanitizeHtml';

/**
 * Pop-up berita acara lengkap untuk landing page.
 * Tutup lewat tombol X, klik area gelap di luar kartu, atau tombol Escape.
 */
export default function NewsDetailModal({ item, fallbackImage, onClose }) {
  const closeBtnRef = useRef(null);
  const cover = useMediaUrl(item?.cover_image_url);
  const contentHtml = useMemo(() => sanitizeHtml(item?.content), [item?.content]);

  useEffect(() => {
    if (!item) return undefined;

    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement;

    document.body.style.overflow = 'hidden'; // halaman di belakang tidak ikut ter-scroll
    window.addEventListener('keydown', onKeyDown);
    closeBtnRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, [item, onClose]);

  if (!item) return null;

  const hasContent = contentHtml.replace(/<[^>]*>/g, '').trim() !== '' || /<img/i.test(contentHtml);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-espresso/60 p-4 backdrop-blur-[2px] sm:items-center sm:py-10"
      role="dialog"
      aria-modal="true"
      aria-labelledby="news-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <article className="relative my-auto w-full max-w-2xl overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl">
        <button
          ref={closeBtnRef}
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-surface/90 text-ink shadow-md transition hover:bg-surface-muted"
          aria-label="Tutup berita"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="h-56 bg-surface-muted sm:h-72">
          <img
            src={cover || fallbackImage}
            alt={item.title}
            className="h-full w-full object-cover"
          />
        </div>

        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
            <span className="font-bold uppercase tracking-wide text-primary">
              {item.category || 'Kegiatan'}
            </span>
            <span className="inline-flex items-center gap-1 text-ink-muted">
              <Calendar className="h-3 w-3" />
              {formatDateId(item.published_at || item.created_at)}
            </span>
          </div>

          <h2 id="news-modal-title" className="mt-2 text-xl font-extrabold leading-snug text-ink sm:text-2xl">
            {item.title}
          </h2>

          {hasContent ? (
            <div
              className="mt-4 text-sm leading-relaxed text-ink-muted [&_a]:font-semibold [&_a]:text-primary [&_a]:underline [&_b]:text-ink [&_blockquote]:my-4 [&_blockquote]:border-l-4 [&_blockquote]:border-primary/40 [&_blockquote]:pl-4 [&_blockquote]:italic [&_h1]:mt-5 [&_h1]:mb-2 [&_h1]:text-lg [&_h1]:font-bold [&_h1]:text-ink [&_h2]:mt-5 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-ink [&_h3]:mt-4 [&_h3]:mb-2 [&_h3]:font-bold [&_h3]:text-ink [&_img]:my-4 [&_img]:max-w-full [&_img]:rounded-xl [&_li]:mb-1 [&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mb-3 [&_strong]:text-ink [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-5"
              // Aman: HTML sudah disaring oleh sanitizeHtml (daftar tag/atribut yang diizinkan)
              dangerouslySetInnerHTML={{ __html: contentHtml }}
            />
          ) : (
            <p className="mt-4 text-sm leading-relaxed text-ink-muted">{item.excerpt}</p>
          )}

          {item.external_url && (
            <a
              href={item.external_url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {item.source_name ? `Sumber: ${item.source_name}` : 'Lihat sumber berita'}
            </a>
          )}
        </div>
      </article>
    </div>
  );
}

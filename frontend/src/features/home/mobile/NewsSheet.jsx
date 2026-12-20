import { useEffect, useRef } from 'react';
import { PROGRAM_FLYER_POOL } from '../shared/constants';
import { IconClose } from '../shared/icons';
import NewsRow from './NewsRow';

const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * Bottom sheet daftar semua berita (mobile). Tinggi maks. 85% layar; tutup dengan tombol,
 * menggeser ke bawah, mengetuk area gelap, atau Escape. Fokus & scroll halaman dikunci.
 */
export default function NewsSheet({ open, items, onClose, onOpenItem }) {
  const panelRef = useRef(null);
  const closeRef = useRef(null);
  const dragRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const previousFocus = document.activeElement;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();

    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const nodes = [...(panelRef.current?.querySelectorAll(FOCUSABLE) || [])];
      if (!nodes.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener('keydown', onKeyDown);
      previousFocus?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  // Geser ke bawah dari pegangan/judul untuk menutup
  const onPointerDown = (event) => {
    dragRef.current = { startY: event.clientY, dy: 0 };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };
  const onPointerMove = (event) => {
    if (!dragRef.current) return;
    const dy = Math.max(0, event.clientY - dragRef.current.startY);
    dragRef.current.dy = dy;
    if (panelRef.current) panelRef.current.style.transform = `translateY(${dy}px)`;
  };
  const onPointerUp = () => {
    const dy = dragRef.current?.dy || 0;
    dragRef.current = null;
    if (dy > 90) {
      onClose();
    } else if (panelRef.current) {
      panelRef.current.style.transform = '';
    }
  };

  return (
    <div className="fixed inset-0 z-[60]" role="presentation">
      <div className="m-sheet-backdrop absolute inset-0" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="news-sheet-title"
        className="m-sheet absolute inset-x-0 bottom-0 flex max-h-[85vh] flex-col rounded-t-[24px] bg-surface"
      >
        <div
          className="shrink-0 cursor-grab touch-none px-4 pt-2.5 pb-2"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <div className="mx-auto h-1.5 w-11 rounded-full bg-border" aria-hidden="true" />
          <div className="mt-2 flex items-center justify-between gap-3">
            <h2 id="news-sheet-title" className="text-[18px] font-extrabold text-ink">
              Semua Berita Acara
            </h2>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              className="inline-flex h-11 items-center gap-1.5 rounded-full bg-surface-muted px-4 text-[14px] font-bold text-ink"
            >
              <IconClose className="h-4 w-4" weight="bold" />
              Tutup
            </button>
          </div>
        </div>
        <div className="overflow-y-auto overscroll-contain px-2 pb-[calc(16px+env(safe-area-inset-bottom))]">
          {items.map((item, idx) => (
            <NewsRow
              key={item.id ?? idx}
              item={item}
              fallback={PROGRAM_FLYER_POOL[idx % PROGRAM_FLYER_POOL.length]}
              onOpen={() => onOpenItem(item, PROGRAM_FLYER_POOL[idx % PROGRAM_FLYER_POOL.length])}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

import { formatDateId } from '../../../utils/formatters';
import LpkImage from '../shared/LpkImage';

/** Baris berita ringkas: foto kecil, kategori, judul, tanggal. */
export default function NewsRow({ item, fallback, onOpen }) {
  const dateLabel = item.published_at ? formatDateId(item.published_at) : item.date || '';
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full items-center gap-3 rounded-2xl p-2 text-left transition active:bg-surface-muted"
    >
      <LpkImage
        src={item.cover_image_url || item.image_url || item.image || ''}
        fallback={fallback}
        alt=""
        className="h-16 w-[76px] shrink-0 rounded-xl bg-surface-muted object-cover"
        loading="lazy"
      />
      <span className="min-w-0 flex-1">
        <span className="block text-[12px] font-bold tracking-wide text-primary uppercase">{item.category || 'Kegiatan'}</span>
        <span className="mt-0.5 line-clamp-2 block text-[14px] leading-snug font-bold text-ink">{item.title}</span>
        {dateLabel && <span className="mt-0.5 block text-[12px] text-ink-muted">{dateLabel}</span>}
      </span>
    </button>
  );
}

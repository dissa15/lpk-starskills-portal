/** Judul section versi mobile: label kecil kapital, judul, subjudul, dan aksi opsional di kanan. */
export default function SectionHeader({ eyebrow, title, subtitle, action, align = 'left', id }) {
  const center = align === 'center';
  return (
    <div className={center ? 'text-center' : ''}>
      <div className={`flex items-end gap-3 ${center ? 'justify-center' : 'justify-between'}`}>
        <div className="min-w-0">
          {eyebrow && (
            <p className="text-[12px] font-bold tracking-[.08em] text-primary uppercase">{eyebrow}</p>
          )}
          <h2 id={id} className="mt-1 text-[24px] leading-[1.15] font-extrabold text-ink">
            {title}
          </h2>
        </div>
        {action}
      </div>
      {subtitle && <p className="mt-2 text-[13.5px] leading-relaxed text-ink-muted">{subtitle}</p>}
    </div>
  );
}

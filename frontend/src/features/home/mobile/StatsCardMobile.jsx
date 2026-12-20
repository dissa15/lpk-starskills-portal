import { formatStatValue } from '../../../utils/homeStats';
import { IconToga } from '../shared/icons';

/** Kartu statistik melayang yang menimpa ujung hero. Semua angka dari statistik di admin. */
export default function StatsCardMobile({ ribbonStats }) {
  if (!ribbonStats.length) return null;
  // Lulusan ditonjolkan di atas; sisanya 3 kolom di bawah
  const mainIdx = Math.max(0, ribbonStats.findIndex((s) => /lulus/i.test(s.label || '')));
  const main = ribbonStats[mainIdx];
  const rest = ribbonStats.filter((_, idx) => idx !== mainIdx).slice(0, 3);

  return (
    <section aria-label="Statistik LPK Star Skills" className="relative z-10 mx-4 -mt-10 rounded-[22px] border border-border bg-surface p-4 shadow-[0_12px_32px_rgba(27,19,13,0.12)]">
      <div className="flex items-center gap-3.5">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-surface-muted text-primary">
          <IconToga className="h-8 w-8" />
        </span>
        <div className="min-w-0">
          <p className="text-[32px] leading-none font-extrabold text-ink">{formatStatValue(main.value)}</p>
          <p className="mt-1 text-[13px] text-ink-muted">
            {/lulus/i.test(main.label || '') ? 'Lulusan pelatihan LPK Star Skills' : main.label}
          </p>
        </div>
      </div>

      {rest.length > 0 && (
        <div className="mt-4 grid grid-cols-3 divide-x divide-border border-t border-border pt-3.5">
          {rest.map((stat) => (
            <div key={stat.id} className="px-1.5 text-center">
              <p className="text-[20px] leading-tight font-extrabold text-primary">{formatStatValue(stat.value)}</p>
              <p className="mt-1 text-[12px] leading-snug text-ink-muted">{stat.label}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

import { formatStatValue } from '../../../utils/homeStats';

// Section desktop (dipindah apa adanya dari HomePage lama)
export default function StatsRibbonSection({ ribbonStats }) {
  return (
    <>
      {/* 4. PITA STATISTIK COKLAT */}
      <section className="relative z-10 bg-primary py-9 text-white">
        <div
          className={`relative z-30 mx-auto grid max-w-7xl gap-x-6 gap-y-6 px-4 text-center sm:px-6 lg:px-8 ${
            ribbonStats.length === 3
              ? 'grid-cols-3'
              : 'grid-cols-2 sm:grid-cols-[repeat(4,minmax(0,1fr))]'
          }`}
        >
          {ribbonStats.map((stat) => (
            <div key={stat.id}>
              <p className="text-3xl font-extrabold sm:text-4xl">{formatStatValue(stat.value)}</p>
              <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-amber-100">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

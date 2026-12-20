import { useState } from 'react';

const YEARS = ['2023', '2024', '2025', '2026'];

// Data akumulasi resmi dari modul Data Science (ds/Tren Jumlah Siswa LPK)
const DS_SERIES = [
  { id: 'listrik', label: 'Instalasi Tenaga Listrik', color: '#F97316', values: [49, 41, 53, 57] },
  { id: 'ac', label: 'Teknik Pendingin AC', color: '#0F766E', values: [45, 68, 94, 79] },
  { id: 'adm', label: 'Admin Perkantoran', color: '#2563EB', values: [78, 64, 55, 86] },
  { id: 'dm', label: 'Digital Marketing', color: '#5C3A21', values: [54, 96, 84, 128] },
  { id: 'oto', label: 'Kendaraan Ringan Injeksi', color: '#DC2626', values: [42, 75, 63, 88] },
  { id: 'poa', label: 'Practical Office Advance', color: '#F472B6', values: [62, 48, 76, 65] },
];

// variant="mobile": viewBox sempit (teks tetap terbaca), legenda chip yang bisa digeser
export default function ParticipantTrendChart({ variant = 'desktop' }) {
  const compact = variant === 'mobile';
  const [activeSeries, setActiveSeries] = useState(null);
  const [hoveredYearIdx, setHoveredYearIdx] = useState(null);
  const [lastYearIdx, setLastYearIdx] = useState(null);

  const width = compact ? 360 : 760;
  const height = compact ? 280 : 310;
  const padLeft = compact ? 44 : 58;
  const padRight = compact ? 14 : 34;
  const padTop = 24;
  const padBottom = 46;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxY = 132;
  const yTicks = [0, 20, 40, 60, 80, 100, 120];

  const getX = (idx) => padLeft + (idx / (YEARS.length - 1)) * plotW;
  const getY = (val) => padTop + plotH - (val / maxY) * plotH;

  const handleHoverYear = (idx) => {
    setHoveredYearIdx(idx);
    setLastYearIdx(idx);
  };

  const selectedSeries = DS_SERIES.find((s) => s.id === activeSeries) || null;
  const isOpen = hoveredYearIdx !== null || selectedSeries !== null;
  const viewYearIdx = hoveredYearIdx ?? lastYearIdx;

  return (
    <div className="space-y-6">
      {/* Header Judul Sesuai Desain DS */}
      <div className="text-center">
        <h2
          className={
            compact
              ? 'text-[22px] leading-tight font-extrabold tracking-tight text-espresso uppercase'
              : 'text-2xl font-extrabold uppercase tracking-tight text-espresso sm:text-3xl'
          }
        >
          TREN SISWA LPK STAR SKILLS INNOVATIONS
        </h2>
        <p className={compact ? 'mt-1 text-[15px] font-bold text-gold' : 'mt-1 text-lg font-bold text-[#BF8E63] sm:text-xl'}>
          Tahun 2023 - 2026
        </p>
      </div>

      {/* 6 Legend Pills di Atas Kartu Grafik */}
      <div
        className={
          compact
            ? 'no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-2 overflow-x-auto px-4 pb-1'
            : 'mx-auto flex max-w-3xl flex-wrap items-center justify-center gap-2.5'
        }
      >
        {DS_SERIES.map((series) => {
          const isSelected = activeSeries === series.id;
          const isDimmed = activeSeries && !isSelected;
          return (
            <button
              key={series.id}
              type="button"
              onClick={() =>
                setActiveSeries((prev) => (prev === series.id ? null : series.id))
              }
              className={`inline-flex items-center gap-2 rounded-full border bg-white px-4 py-1.5 text-xs font-semibold text-espresso shadow-xs transition ${
                compact ? 'min-h-11 shrink-0 snap-start whitespace-nowrap' : ''
              } ${
                isSelected
                  ? 'border-primary ring-2 ring-primary/25'
                  : 'border-border hover:border-primary/40'
              } ${isDimmed ? 'opacity-45' : 'opacity-100'}`}
            >
              <span
                className="h-3 w-3 shrink-0 rounded-full"
                style={{ backgroundColor: series.color }}
              />
              <span>{series.label}</span>
            </button>
          );
        })}
      </div>

      {/* Kartu Grafik Beige */}
      <div
        className={
          compact
            ? 'rounded-3xl border border-chart-border bg-chart-bg p-3 shadow-sm'
            : 'mx-auto max-w-4xl rounded-3xl border border-[#DFD2C0] bg-[#F4E9D8] p-5 shadow-sm sm:p-8'
        }
      >
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full overflow-visible"
          role="img"
          aria-label="Grafik Tren Siswa LPK Star Skills Innovations Tahun 2023 sampai 2026"
          onMouseLeave={() => setHoveredYearIdx(null)}
        >
          {/* Y-axis label */}
          <text
            x={compact ? 12 : 16}
            y={padTop + plotH / 2}
            textAnchor="middle"
            transform={`rotate(-90 ${compact ? 12 : 16} ${padTop + plotH / 2})`}
            className="fill-ink-muted text-[12px] font-semibold"
          >
            Jumlah Siswa
          </text>

          {/* Horizontal grid lines & ticks */}
          {yTicks.map((tick) => {
            const y = getY(tick);
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#C9B9A3"
                  strokeDasharray={tick === 0 ? undefined : '4 4'}
                  strokeWidth={tick === 0 ? '1.3' : '1'}
                />
                <text
                  x={padLeft - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-ink-muted text-[12px] font-medium"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {/* Vertical hover guideline */}
          {hoveredYearIdx !== null && (
            <line
              x1={getX(hoveredYearIdx)}
              y1={padTop}
              x2={getX(hoveredYearIdx)}
              y2={padTop + plotH}
              stroke="#845a24"
              strokeOpacity="0.35"
              strokeDasharray="4 4"
              strokeWidth="1.5"
            />
          )}

          {/* Lines & points */}
          {DS_SERIES.map((series) => {
            const dimmed = activeSeries && activeSeries !== series.id;
            const points = series.values
              .map((val, idx) => `${getX(idx)},${getY(val)}`)
              .join(' ');
            return (
              <g
                key={series.id}
                style={{ opacity: dimmed ? 0.18 : 1, transition: 'opacity 180ms ease' }}
              >
                <polyline
                  fill="none"
                  stroke={series.color}
                  strokeWidth={activeSeries === series.id ? '3.5' : '2.4'}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={points}
                />
                {series.values.map((val, idx) => (
                  <circle
                    key={`${series.id}-${YEARS[idx]}`}
                    cx={getX(idx)}
                    cy={getY(val)}
                    r={hoveredYearIdx === idx ? 5.2 : 3.8}
                    fill={series.color}
                    stroke="#ffffff"
                    strokeWidth="1.4"
                  />
                ))}
              </g>
            );
          })}

          {/* X-axis years & hover regions */}
          {YEARS.map((year, idx) => {
            const x = getX(idx);
            return (
              <g key={year}>
                <text
                  x={x}
                  y={padTop + plotH + 20}
                  textAnchor="middle"
                  className="fill-espresso text-[13px] font-bold"
                >
                  {year}
                </text>
                <rect
                  x={x - plotW / 8}
                  y={padTop}
                  width={plotW / 4}
                  height={plotH + 26}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => handleHoverYear(idx)}
                  onClick={compact ? () => handleHoverYear(idx) : undefined}
                />
              </g>
            );
          })}

          {/* X-axis title */}
          <text
            x={padLeft + plotW / 2}
            y={height - 2}
            textAnchor="middle"
            className="fill-ink-muted text-[12px] font-semibold"
          >
            Tahun
          </text>
        </svg>

        <div
          aria-hidden={!isOpen}
          className={`grid transition-[grid-template-rows,opacity,margin-top] duration-300 ease-out ${
            isOpen
              ? 'mt-3 grid-rows-[1fr] opacity-100'
              : 'pointer-events-none mt-0 grid-rows-[0fr] opacity-0'
          }`}
        >
          <div className="overflow-hidden">
            <div
              className={`flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 rounded-2xl border border-border bg-white/95 px-4 py-2.5 text-xs shadow-xs transition-transform duration-300 ease-out ${
                isOpen ? 'translate-y-0' : '-translate-y-2'
              }`}
            >
              {selectedSeries ? (
                <>
                  <span className="inline-flex items-center gap-1.5 font-bold text-espresso">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: selectedSeries.color }}
                    />
                    <span>{selectedSeries.label}:</span>
                  </span>
                  {YEARS.map((year, idx) => {
                    const isHighlightedYear = hoveredYearIdx === idx;
                    return (
                      <span
                        key={year}
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 transition ${
                          isHighlightedYear
                            ? 'bg-khaki-soft font-bold text-espresso'
                            : 'text-ink-muted'
                        }`}
                      >
                        <span>{year}:</span>
                        <strong className="text-espresso">
                          {selectedSeries.values[idx]} siswa
                        </strong>
                      </span>
                    );
                  })}
                </>
              ) : (
                viewYearIdx !== null && (
                  <>
                    <span className="font-bold text-espresso">Tahun {YEARS[viewYearIdx]}:</span>
                    {DS_SERIES.map((series) => (
                      <span
                        key={series.id}
                        className="inline-flex items-center gap-1.5 text-ink-muted"
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: series.color }}
                        />
                        <span>{series.label}:</span>
                        <strong className="text-espresso">
                          {series.values[viewYearIdx]} siswa
                        </strong>
                      </span>
                    ))}
                  </>
                )
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
// 3 titik indikator yang mengikuti arah geser carousel (lihat useLoopCarousel).
export default function CarouselDots({ carousel, label }) {
  const { scrollDirection, step, updateCenteredCard } = carousel;

  return (
    <div className="mt-4 flex h-6 items-center justify-center gap-3">
      {[0, 1, 2].map((dotIndex) => {
        const hidden =
          (scrollDirection === 'right' && dotIndex === 2) ||
          (scrollDirection === 'left' && dotIndex === 0);
        const centerActive = scrollDirection === 'idle' && dotIndex === 1;

        return (
          <button
            key={dotIndex}
            type="button"
            aria-label={
              dotIndex === 0
                ? `Geser ${label} ke kiri`
                : dotIndex === 2
                  ? `Geser ${label} ke kanan`
                  : `${label} di tengah`
            }
            onClick={() => {
              if (dotIndex === 0) step(-1);
              else if (dotIndex === 2) step(1);
              else updateCenteredCard();
            }}
            className={`rounded-full bg-primary transition-all duration-200 ${
              hidden
                ? 'pointer-events-none h-2 w-2 scale-0 opacity-0'
                : centerActive
                  ? 'h-3 w-8 opacity-100'
                  : 'h-2.5 w-2.5 opacity-60 hover:opacity-100'
            }`}
          />
        );
      })}
    </div>
  );
}

import TestimonialMarquee from '../shared/TestimonialMarquee';

/** Cerita alumni (mobile): satu baris marquee ringkas (kartu diam bila < 3 testimoni). */
export default function TestimonialsMobile({ activeTestimonials }) {
  if (activeTestimonials.length === 0) return null;
  return (
    <section id="testimoni" className="scroll-mt-[76px] overflow-hidden pt-10 pb-12">
      <div className="px-4 text-center">
        <span className="inline-block rounded-full bg-surface-muted px-4 py-1.5 text-[12px] font-bold tracking-[.06em] text-primary uppercase">
          Testimoni
        </span>
        <h2 className="mt-3 text-[28px] leading-[1.15] font-extrabold text-ink">
          Cerita <span className="text-gold-deep italic">Alumni</span>
        </h2>
        <p className="mx-auto mt-2 max-w-[340px] text-[14px] leading-relaxed text-ink-muted">
          Pengalaman peserta pelatihan yang telah tersertifikasi dan berkarya.
        </p>
      </div>
      <TestimonialMarquee items={activeTestimonials} compact />
    </section>
  );
}

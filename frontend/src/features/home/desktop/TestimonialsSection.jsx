import TestimonialMarquee from '../shared/TestimonialMarquee';

// Section desktop (dipindah apa adanya dari HomePage lama)
export default function TestimonialsSection({ activeTestimonials }) {
  return (
    <>
      {/* 9. TESTIMONI ALUMNI: marquee dua baris */}
      {activeTestimonials.length > 0 && (
        <section id="testimoni" className="scroll-mt-[100px] overflow-hidden bg-cream pt-[64px] pb-[72px]">
          {/* scroll-mt: tinggi navbar (top 20px + 56px) + 24px */}
          <div className="mx-auto max-w-7xl px-[16px] text-center sm:px-[24px] lg:px-[32px]">
            <span className="inline-block rounded-full bg-surface-muted px-[16px] py-[6px] text-[13px] font-bold tracking-[.06em] text-primary uppercase">
              Testimoni
            </span>
            <h2 className="mt-[12px] text-[28px] leading-[1.15] font-extrabold text-ink md:text-[34px]">
              Cerita <span className="text-gold-deep italic">Alumni</span>
            </h2>
            <p className="mx-auto mt-[8px] max-w-[560px] text-[15px] leading-[1.6] text-ink-muted">
              Pengalaman peserta pelatihan yang telah tersertifikasi dan berkarya.
            </p>
          </div>
          <TestimonialMarquee items={activeTestimonials} />
        </section>
      )}
    </>
  );
}

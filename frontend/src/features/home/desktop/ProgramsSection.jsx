import LpkImage from '../shared/LpkImage';
import { PROGRAM_FLYER_POOL, isProgramRegistrationOpen } from '../shared/constants';
import { EXTERNAL_LINK_PROPS, getRegistrationTarget } from '../../../utils/registrationTarget';

// Section desktop (dipindah apa adanya dari HomePage lama)
export default function ProgramsSection({ programSectionHeading, programSecCms, loading, activePrograms, settings }) {
  return (
    <>
      {/* 6. 6 PROGRAM UNGGULAN */}
      <section id="program-unggulan" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-14 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-2xl font-extrabold uppercase text-ink sm:text-3xl">
            {programSectionHeading}
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-xs text-ink-muted sm:text-sm">
            {programSecCms.subjudul}
          </p>
        </div>

        {loading ? (
          <p className="mt-10 text-center text-sm text-ink-muted">Memuat program pelatihan...</p>
        ) : activePrograms.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-border bg-surface p-10 text-center text-sm text-ink-muted">
            Belum ada program unggulan yang ditambahkan. Admin dapat mengisinya melalui panel Admin CMS.
          </div>
        ) : (
          <div className="mt-10 flex gap-5 overflow-x-auto pb-4 snap-x snap-mandatory scroll-smooth">
            {activePrograms.slice(0, 6).map((prog, idx) => {
              const isOpen = isProgramRegistrationOpen(prog);

              return (
                <div
                  key={prog.id}
                  className="flex w-[82%] shrink-0 snap-start flex-col rounded-2xl border border-border bg-surface p-4 shadow-xs transition hover:-translate-y-1 hover:shadow-md sm:w-[46%] md:w-[calc((100%-2.5rem)/3)]"
                >
                  <div className="aspect-[4/3] overflow-hidden rounded-xl bg-surface-muted">
                    <LpkImage
                      src={prog.cover_image_url}
                      fallback={PROGRAM_FLYER_POOL[idx % PROGRAM_FLYER_POOL.length]}
                      alt={prog.title}
                      className="h-full w-full object-cover object-top"
                    />
                  </div>

                  <h3 className="mt-4 line-clamp-1 text-center text-sm font-bold text-ink">
                    {prog.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 flex-1 text-center text-xs leading-relaxed text-ink-muted">
                    {prog.description}
                  </p>

                  {isOpen ? (
                    // Google Form bila ada, cadangan WhatsApp admin (aturan bersama getRegistrationTarget)
                    <a
                      href={getRegistrationTarget(prog, settings).href}
                      {...EXTERNAL_LINK_PROPS}
                      className="mt-4 block w-full rounded-full bg-primary py-2.5 text-center text-xs font-bold text-white transition hover:bg-primary-dark"
                    >
                      Daftar Sekarang!
                    </a>
                  ) : (
                    <button
                      type="button"
                      disabled
                      aria-disabled="true"
                      className="mt-4 block w-full cursor-not-allowed rounded-full border border-border bg-surface-muted py-2.5 text-center text-xs font-bold text-ink-muted opacity-85"
                    >
                      Pendaftaran Belum Dibuka!
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}

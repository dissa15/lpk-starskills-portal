import { Link } from 'react-router-dom';
import LpkImage from '../shared/LpkImage';
import { PROGRAM_FLYER_POOL, isProgramRegistrationOpen } from '../shared/constants';
import { IconArrowRight } from '../shared/icons';
import { EXTERNAL_LINK_PROPS, getRegistrationTarget, whatsappRegistrationUrl } from '../../../utils/registrationTarget';
import SectionHeader from './SectionHeader';

/** Program unggulan (mobile): daftar ke bawah; setiap baris menuju detail program. */
export default function ProgramsMobile({ programSecCms, loading, activePrograms, settings }) {
  // Tombol "Daftar Sekarang" bersama: aturan sama dengan desktop bila hanya satu program dibuka.
  // Beberapa program dibuka sekaligus → WhatsApp admin (agar tidak dikirim ke form program yang salah).
  const openPrograms = activePrograms.filter(isProgramRegistrationOpen);
  const registerHref =
    openPrograms.length === 1
      ? getRegistrationTarget(openPrograms[0], settings).href
      : whatsappRegistrationUrl(settings);

  return (
    <section id="program-unggulan" className="scroll-mt-[76px] px-4 py-10">
      <SectionHeader eyebrow="Program" title="Program Unggulan" subtitle={programSecCms.subjudul} />

      {loading ? (
        <p className="mt-6 text-center text-[14px] text-ink-muted">Memuat program pelatihan...</p>
      ) : activePrograms.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-border bg-surface p-8 text-center text-[14px] text-ink-muted">
          Belum ada program unggulan yang ditambahkan.
        </div>
      ) : (
        <ul className="mt-5 space-y-3">
          {activePrograms.map((prog, idx) => {
            const isOpen = isProgramRegistrationOpen(prog);
            return (
              <li key={prog.id}>
                <Link
                  to={`/programs/${prog.slug}`}
                  className="flex items-center gap-3 rounded-[18px] border border-border bg-surface p-3 shadow-xs transition active:bg-surface-subtle"
                >
                  <LpkImage
                    src={prog.cover_image_url}
                    fallback={PROGRAM_FLYER_POOL[idx % PROGRAM_FLYER_POOL.length]}
                    alt=""
                    className="h-[76px] w-[60px] shrink-0 rounded-xl bg-surface-muted object-cover object-top"
                    loading="lazy"
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="line-clamp-2 text-[15px] leading-snug font-bold text-ink">{prog.title}</h3>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${
                          isOpen ? 'bg-success-bg text-success-text' : 'bg-surface-muted text-ink-muted'
                        }`}
                      >
                        {isOpen ? 'Pendaftaran dibuka' : 'Belum dibuka'}
                      </span>
                      <span className="rounded-full bg-warning-bg px-2.5 py-0.5 text-[12px] font-semibold text-primary">
                        Gratis · BNSP
                      </span>
                    </div>
                  </div>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-muted text-primary">
                    <IconArrowRight className="h-[18px] w-[18px]" weight="bold" />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <a
        href={registerHref}
        {...EXTERNAL_LINK_PROPS}
        className="mt-5 flex h-12 w-full items-center justify-center rounded-full bg-primary text-[15px] font-bold text-white shadow-md transition active:bg-primary-dark"
      >
        Daftar Sekarang
      </a>
    </section>
  );
}

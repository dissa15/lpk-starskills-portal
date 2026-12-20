import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import logoSsiMark from '../assets/lpk/logo-ssi-mark.png';
import PartnerLogos from '../components/public/PartnerLogos';
import { BookOpenText, BriefcaseBusiness, House, MessageCircleMore, Newspaper, Phone } from 'lucide-react';
import { IconInstagram, IconWhatsapp } from '../features/home/shared/icons';
import { getSiteInfo } from './siteInfo';
import { useHeroVisible } from '../hooks/useHeroVisible';

// Menu navbar bawah (model "homebar": ikon saja, menu aktif ditandai lingkaran yang bergeser).
// Ikon garis Lucide agar ketebalan garis bisa diatur (1.8).
const MOBILE_NAV = [
  { id: 'tentang-kami', label: 'Profil', icon: House },
  { id: 'program-unggulan', label: 'Program', icon: BriefcaseBusiness },
  { id: 'berita-acara', label: 'Berita', icon: Newspaper },
  { id: 'informasi-terkini', label: 'Artikel', icon: BookOpenText },
  { id: 'testimoni', label: 'Testimoni', icon: MessageCircleMore },
  { id: 'kontak', label: 'Kontak', icon: Phone },
];

// Input yang memunculkan keyboard HP (navbar bawah disembunyikan selama fokus)
const NON_TYPING_INPUTS = ['checkbox', 'radio', 'range', 'button', 'submit', 'reset', 'file', 'color', 'image'];
const isTypingField = (el) =>
  Boolean(el) &&
  (el.tagName === 'TEXTAREA' ||
    el.tagName === 'SELECT' ||
    el.isContentEditable ||
    (el.tagName === 'INPUT' && !NON_TYPING_INPUTS.includes(el.type)));

const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Gulir ke section dengan jarak = tinggi header + 8px
function scrollToSectionId(sectionId) {
  const el = document.getElementById(sectionId);
  if (!el) return false;
  const headerBottom = document.querySelector('header')?.getBoundingClientRect().bottom ?? 70;
  const top = el.getBoundingClientRect().top + window.scrollY - (headerBottom + 8);
  window.scrollTo({ top: Math.max(0, top), behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  return true;
}

/** Bagian atas layout mobile: header kapsul kaca (logo + tombol Daftar). */
export function MobileTop() {
  const location = useLocation();
  const navigate = useNavigate();
  const isHome = location.pathname === '/';
  // Tombol Daftar disembunyikan selama hero terlihat (fungsinya sama dengan "Daftar Sekarang" di hero)
  const heroVisible = useHeroVisible(true);

  return (
    <>
      {/* Header kapsul kaca (di beranda melayang di atas hero) */}
      <header
        data-vt="mobile-header"
        className={`${isHome ? 'fixed inset-x-0 top-0' : 'sticky top-0'} z-40 px-[14px] pt-[10px]`}
      >
        <div className="m-header flex items-center justify-between gap-2 rounded-full py-1.5 pr-1.5 pl-3">
          <Link
            to="/"
            onClick={(event) => {
              if (isHome) {
                event.preventDefault();
                window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
              }
            }}
            className="flex min-h-11 min-w-0 items-center gap-2"
          >
            <img src={logoSsiMark} alt="Logo Star Skills Innovations" className="h-[30px] w-[30px] shrink-0 object-contain" />
            <span className="truncate text-[14px] font-extrabold italic tracking-tight text-gold-deep">
              Star Skills Innovations
            </span>
          </Link>
          <button
            type="button"
            onClick={() => (isHome ? scrollToSectionId('program-unggulan') : navigate('/#program-unggulan'))}
            tabIndex={heroVisible ? -1 : undefined}
            aria-hidden={heroVisible ? 'true' : undefined}
            className={`m-daftar relative h-[34px] shrink-0 overflow-hidden rounded-full bg-primary text-[13px] font-bold whitespace-nowrap text-white before:absolute before:inset-x-0 before:-inset-y-[5px] before:content-[''] active:bg-primary-dark ${
              heroVisible ? 'is-hidden' : ''
            }`}
          >
            Daftar
          </button>
        </div>
      </header>
    </>
  );
}

/** Bagian bawah layout mobile: footer + navbar bawah melayang + chatbot/WhatsApp. */
export function MobileBottom({ outletContext }) {
  const { settings, partners } = outletContext;
  const location = useLocation();
  const navigate = useNavigate();
  const isHome = location.pathname === '/';
  const [activeSection, setActiveSection] = useState(MOBILE_NAV[0].id);
  const [navHidden, setNavHidden] = useState(false);
  // Selama gulir hasil ketukan menu, penanda aktif dikunci (tidak ikut section yang dilewati)
  const lockRef = useRef(false);
  const unlockTimerRef = useRef(null);
  const site = getSiteInfo(settings);

  // Di luar beranda tidak ada menu yang aktif
  const activeId = isHome ? activeSection : '';
  const activeIndex = MOBILE_NAV.findIndex((item) => item.id === activeId);

  // ===== Penanda menu aktif mengikuti section yang terlihat (IntersectionObserver) =====
  useEffect(() => {
    if (!isHome) return undefined;
    const visible = new Map();
    const pick = () => {
      if (lockRef.current) return;
      const doc = document.documentElement;
      if (window.scrollY + window.innerHeight >= doc.scrollHeight - 24) {
        setActiveSection('kontak');
        return;
      }
      // Section paling atas di dalam pita tengah layar. Di section tanpa menu (Tren, Visi Misi)
      // penanda tetap di menu terakhir; paling atas halaman → Profil.
      const inBand = MOBILE_NAV.filter((item) => visible.get(item.id));
      if (inBand.length) setActiveSection(inBand[0].id);
      else if (window.scrollY < 200) setActiveSection(MOBILE_NAV[0].id);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => visible.set(entry.target.id, entry.isIntersecting));
        pick();
      },
      { rootMargin: '-38% 0px -52% 0px' }
    );

    let observed = 0;
    const observeAll = () => {
      MOBILE_NAV.forEach((item) => {
        const el = document.getElementById(item.id);
        if (el && !el.dataset.mNavObserved) {
          el.dataset.mNavObserved = '1';
          observer.observe(el);
          observed += 1;
        }
      });
    };
    observeAll();
    // Section beranda dimuat lazy & testimoni bisa muncul belakangan: amati ulang sebentar
    const retry = window.setInterval(() => {
      observeAll();
      if (observed >= MOBILE_NAV.length) window.clearInterval(retry);
    }, 400);

    const onScroll = () => {
      if (lockRef.current) {
        window.clearTimeout(unlockTimerRef.current);
        unlockTimerRef.current = window.setTimeout(() => {
          lockRef.current = false;
          pick();
        }, 160);
        return;
      }
      pick();
    };
    const releaseLock = () => {
      lockRef.current = false;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('touchstart', releaseLock, { passive: true });

    return () => {
      observer.disconnect();
      window.clearInterval(retry);
      window.clearTimeout(unlockTimerRef.current);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('touchstart', releaseLock);
      MOBILE_NAV.forEach((item) => {
        const el = document.getElementById(item.id);
        if (el) delete el.dataset.mNavObserved;
      });
    };
  }, [isHome, location.key]);

  // ===== Sembunyikan navbar bawah saat keyboard HP muncul (input fokus) =====
  useEffect(() => {
    const onFocusIn = (event) => setNavHidden(isTypingField(event.target));
    const onFocusOut = () => {
      window.setTimeout(() => setNavHidden(isTypingField(document.activeElement)), 0);
    };
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    return () => {
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
    };
  }, []);

  const scrollToSection = useCallback((sectionId) => {
    lockRef.current = true;
    window.clearTimeout(unlockTimerRef.current);
    unlockTimerRef.current = window.setTimeout(() => {
      lockRef.current = false;
    }, 700);
    scrollToSectionId(sectionId);
  }, []);

  const goToSection = (sectionId) => {
    // Kontak (footer) ada di setiap halaman: cukup gulir di halaman ini
    if (isHome || sectionId === 'kontak') {
      if (isHome) setActiveSection(sectionId);
      scrollToSection(sectionId);
      return;
    }
    navigate(`/#${sectionId}`);
  };

  return (
    <>
      {/* Footer mobile */}
      <footer id="kontak" className="relative scroll-mt-[76px] overflow-hidden border-t-2 border-footer-border bg-footer text-stone-300">
        <div className="m-footer-glow pointer-events-none absolute inset-0" />
        <div className="relative px-5 pt-10 pb-[calc(90px+env(safe-area-inset-bottom))]">
          <div className="flex items-center gap-3">
            <img src={logoSsiMark} alt="Logo LPK Star Skills Innovations" className="h-12 w-12 shrink-0 object-contain" loading="lazy" />
            <div className="min-w-0">
              <p className="text-[18px] leading-tight font-bold italic text-gold">LPK {site.cleanSiteName}</p>
              <p className="mt-0.5 text-[12.5px] text-stone-400">Kabupaten Sidoarjo, Jawa Timur</p>
            </div>
          </div>

          <div className="mt-5 flex gap-3">
            <a
              href={site.instagramUrl}
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram LPK Star Skills"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 text-stone-200 active:border-gold active:text-gold"
            >
              <IconInstagram className="h-5 w-5" />
            </a>
            <a
              href={site.waUrl}
              target="_blank"
              rel="noreferrer"
              aria-label="WhatsApp LPK Star Skills"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/25 text-stone-200 active:border-gold active:text-gold"
            >
              <IconWhatsapp className="h-5 w-5" />
            </a>
          </div>

          <div className="mt-7 grid grid-cols-2 gap-5">
            <div>
              <h4 className="text-[12px] font-bold tracking-wider text-white uppercase">Alamat</h4>
              <p className="mt-2 text-[12.5px] leading-relaxed text-stone-300">{site.address}</p>
            </div>
            <div className="min-w-0">
              <h4 className="text-[12px] font-bold tracking-wider text-white uppercase">Kontak</h4>
              <p className="mt-2 text-[12.5px] break-words text-stone-300">{site.email}</p>
              <p className="mt-1 text-[12.5px] text-stone-300">+{site.whatsappNumber}</p>
            </div>
            {site.operationalHours && (
              <div className="col-span-2">
                <h4 className="text-[12px] font-bold tracking-wider text-white uppercase">Jam Operasional</h4>
                <p className="mt-2 text-[12.5px] text-stone-300">{site.operationalHours}</p>
              </div>
            )}
          </div>

          <div className="mt-7">
            <h4 className="text-[12px] font-bold tracking-wider text-white uppercase">Tentang Kami</h4>
            <p className="mt-2 text-[12.5px] leading-relaxed text-stone-300">
              Website profil dan pusat pendaftaran ini dikelola sebagai komitmen digitalisasi layanan LPK Star Skills
              Innovations.
            </p>
            <p className="mt-3 text-[12.5px] leading-relaxed font-medium italic text-stone-200">
              &ldquo;Mencetak sumber daya manusia unggul, kreatif, dan siap bersaing di era global.&rdquo;
            </p>
          </div>

          {partners.length > 0 && (
            <div className="mt-7">
              <p className="text-[12px] font-semibold text-gold">Proudly Collaborated with:</p>
              <PartnerLogos partners={partners} layout="grid" />
            </div>
          )}

          <div className="mt-8 space-y-1 border-t border-white/10 pt-5 text-center text-[12px] text-stone-400">
            <p>&copy; {site.CURRENT_YEAR} LPK Star Skills Innovations. All rights reserved.</p>
            <p>Dikelola oleh CV Stargoods Duarco</p>
          </div>
        </div>
      </footer>

      {/* Navbar bawah melayang: kapsul espresso, ikon saja; lingkaran cokelat menandai menu aktif */}
      <nav
        data-vt="bottom-nav"
        aria-label="Navigasi utama"
        className={`m-bottom-nav fixed inset-x-5 bottom-[calc(14px+env(safe-area-inset-bottom))] z-40 h-14 rounded-full p-[5px] ${
          navHidden ? 'is-hidden' : ''
        }`}
      >
        <div className="relative flex h-full">
          {/* Satu lingkaran untuk semua menu: slot selebar 1/6 navbar digeser sejauh indeks menu aktif */}
          <span
            aria-hidden="true"
            className={`m-nav-slider ${activeIndex < 0 ? 'is-idle' : ''}`}
            style={{ '--i': Math.max(activeIndex, 0) }}
          >
            <span className="m-nav-dot" />
          </span>
          {MOBILE_NAV.map((item) => {
            const isActive = activeId === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                data-nav-id={item.id}
                onClick={() => goToSection(item.id)}
                aria-label={item.label}
                aria-current={isActive ? 'page' : undefined}
                className="m-nav-item relative z-10 flex h-11 min-w-0 flex-1 items-center justify-center"
              >
                <Icon className="m-nav-icon h-[22px] w-[22px]" strokeWidth={1.8} aria-hidden="true" focusable="false" />
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}

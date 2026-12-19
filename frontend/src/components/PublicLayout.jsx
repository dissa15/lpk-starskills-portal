import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { publicApi } from '../api/portalApi';
import logoSsiMark from '../assets/lpk/logo-ssi-mark.png';
import PartnerLogos from './public/PartnerLogos';
import SikaChatWidget from './SikaChatWidget';

const CURRENT_YEAR = 2026;

const NAV_ITEMS = [
  { id: 'tentang-kami', label: 'Profil' },
  { id: 'program-unggulan', label: 'Program Unggulan' },
  { id: 'berita-acara', label: 'Berita Acara' },
  { id: 'informasi-terkini', label: 'Artikel' },
  { id: 'testimoni', label: 'Testimoni' },
  { id: 'kontak', label: 'Hubungi Kami' },
];

export default function PublicLayout() {
  const [settings, setSettings] = useState({});
  const [partners, setPartners] = useState([]);
  const [partnersLoaded, setPartnersLoaded] = useState(false);
  // true hanya jika daftar mitra aktif berhasil diambil dari API (dipakai untuk angka otomatis)
  const [partnersSynced, setPartnersSynced] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('');
  const location = useLocation();
  const navigate = useNavigate();
  const isHome = location.pathname === '/';
  // Di atas section pertama (hero) menu "Profil" dianggap aktif
  const activeId = isHome ? activeSection || NAV_ITEMS[0].id : '';

  const navPillRef = useRef(null);
  const navItemRefs = useRef({});
  // Kapsul coklat penanda menu aktif: { x, width, instant }
  const [indicator, setIndicator] = useState(null);

  // Selama smooth scroll hasil klik, scroll-spy dikunci supaya kapsul tidak
  // ikut berpindah ke setiap section yang dilewati.
  const spyLockedRef = useRef(false);
  const unlockTimerRef = useRef(null);

  useLayoutEffect(() => {
    const measure = (instant) => {
      const el = navItemRefs.current[activeId];
      if (!el || !el.offsetWidth) {
        setIndicator(null);
        return;
      }
      setIndicator((prev) => ({
        x: el.offsetLeft,
        width: el.offsetWidth,
        // Pengukuran pertama dan saat resize tidak dianimasikan
        instant: instant || !prev,
      }));
    };
    const onResize = () => measure(true);
    measure(false);
    document.fonts?.ready.then(() => measure(true));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [activeId]);

  useEffect(() => {
    Promise.all([publicApi.getSettings(), publicApi.getPartners()])
      .then(([setRes, partRes]) => {
        if (setRes.data?.data) setSettings(setRes.data.data);
        if (Array.isArray(partRes.data?.data)) {
          setPartners(partRes.data.data);
          setPartnersSynced(true);
        }
      })
      .catch(() => {
        // Fallback otomatis memakai data default apabila backend lokal belum dijalankan
      })
      .finally(() => {
        setPartnersLoaded(true);
      });
  }, []);

  // Scroll-spy berdasarkan posisi aktual section di layar (tidak tergantung urutan array NAV_ITEMS)
  useEffect(() => {
    if (!isHome) return undefined;

    const spy = () => {
      const scrollBottom = window.scrollY + window.innerHeight;
      const docHeight = document.documentElement.scrollHeight;
      if (docHeight - scrollBottom <= 20) {
        setActiveSection('kontak');
        return;
      }

      const threshold = 180;
      let current = '';
      let bestTop = -Infinity;

      for (const item of NAV_ITEMS) {
        const el = document.getElementById(item.id);
        if (!el) continue;
        const rectTop = el.getBoundingClientRect().top;
        if (rectTop <= threshold && rectTop > bestTop) {
          bestTop = rectTop;
          current = item.id;
        }
      }
      setActiveSection(current);
    };

    const handleScroll = () => {
      if (spyLockedRef.current) {
        // Buka kunci 150 ms setelah event scroll terakhir (scroll benar-benar berhenti)
        window.clearTimeout(unlockTimerRef.current);
        unlockTimerRef.current = window.setTimeout(() => {
          spyLockedRef.current = false;
          spy();
        }, 150);
        return;
      }
      spy();
    };

    // User menggulir sendiri di tengah animasi: kembalikan kendali ke scroll-spy
    const releaseLock = () => {
      spyLockedRef.current = false;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('wheel', releaseLock, { passive: true });
    window.addEventListener('touchstart', releaseLock, { passive: true });
    window.addEventListener('keydown', releaseLock);
    spy();
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('wheel', releaseLock);
      window.removeEventListener('touchstart', releaseLock);
      window.removeEventListener('keydown', releaseLock);
      window.clearTimeout(unlockTimerRef.current);
    };
  }, [isHome]);

  // Gulir ke awal konten section: konten (setelah padding atas section) berhenti
  // 20px di bawah navbar, sama untuk semua menu.
  const scrollToSection = (sectionId) => {
    let top = 0;
    if (sectionId) {
      const el = document.getElementById(sectionId);
      if (!el) return;
      const paddingTop = parseFloat(window.getComputedStyle(el).paddingTop) || 0;
      const navBottom = navPillRef.current?.getBoundingClientRect().bottom ?? 80;
      top = el.getBoundingClientRect().top + window.scrollY + paddingTop - (navBottom + 20);
    }

    spyLockedRef.current = true;
    window.clearTimeout(unlockTimerRef.current);
    // Jika halaman sudah di posisi tujuan (tidak ada event scroll), tetap buka kunci
    unlockTimerRef.current = window.setTimeout(() => {
      spyLockedRef.current = false;
    }, 400);
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  };

  const handleNavClick = (sectionId) => {
    setMobileMenuOpen(false);
    setActiveSection(sectionId);

    if (!isHome) {
      navigate('/');
      setTimeout(() => scrollToSection(sectionId), 300);
      return;
    }

    scrollToSection(sectionId);
  };

  const siteName = settings.company_name || settings.site_name || 'LPK Star Skills Innovations';
  const cleanSiteName = siteName.replace(/^LPK\s+/i, '');
  const whatsappNumber = settings.whatsapp_number || '6281907035915';
  const cleanWa = String(whatsappNumber).replace(/[^\d]/g, '');
  const waUrl = `https://wa.me/${cleanWa}?text=${encodeURIComponent(
    'Halo Admin LPK Star Skills Innovations, saya ingin bertanya seputar pelatihan.'
  )}`;

  return (
    <div className="flex min-h-screen flex-col bg-cream text-stone-800">
      {/* Floating Pill Navbar */}
      <header
        className={`${
          isHome ? 'fixed top-5 inset-x-0' : 'sticky top-0 pt-4 pb-2 bg-cream/90 backdrop-blur'
        } z-40 px-4 sm:px-6 lg:px-8`}
      >
        <div
          ref={navPillRef}
          className="mx-auto flex max-w-7xl items-center justify-between rounded-full border border-khaki/30 bg-white/95 px-5 py-2 shadow-lg backdrop-blur"
        >
          <Link
            to="/"
            onClick={() => {
              setMobileMenuOpen(false);
              setActiveSection('');
              if (isHome) scrollToSection('');
            }}
            className="flex items-center gap-2.5"
          >
            <img
              src={logoSsiMark}
              alt="Logo Star Skills Innovations"
              className="h-9 w-9 shrink-0 object-contain"
            />
            <span className="text-sm font-bold whitespace-nowrap italic tracking-tight text-gold-deep sm:text-base md:hidden lg:inline">
              {cleanSiteName}
            </span>
          </Link>

          {/* Menu Desktop */}
          <nav className="relative hidden items-center p-1 text-xs font-medium md:flex lg:text-[13px]">
            {indicator && (
              <span
                aria-hidden="true"
                className={`absolute top-1 bottom-1 left-0 rounded-full bg-primary shadow-[0_4px_12px_-4px_rgba(132,90,36,0.7)] will-change-transform ${
                  indicator.instant
                    ? ''
                    : 'transition-[transform,width] duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)]'
                }`}
                style={{
                  transform: `translateX(${indicator.x}px)`,
                  width: indicator.width,
                }}
              />
            )}
            {NAV_ITEMS.map((item) => {
              const isActive = activeId === item.id;
              return (
                <button
                  key={item.id}
                  ref={(el) => {
                    navItemRefs.current[item.id] = el;
                  }}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  aria-current={isActive ? 'true' : undefined}
                  className={`relative z-10 cursor-pointer rounded-full px-2.5 py-1.5 whitespace-nowrap transition-colors duration-300 lg:px-4 ${
                    isActive ? 'text-white' : 'text-stone-500 hover:text-primary'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Tombol Mobile */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="rounded-full p-1.5 text-stone-600 hover:bg-stone-100 md:hidden"
            aria-label="Menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="mx-auto mt-2 max-w-7xl space-y-1 rounded-2xl border border-stone-200 bg-white p-4 shadow-xl md:hidden">
            {NAV_ITEMS.map((item) => {
              const isActive = activeId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`block w-full rounded-xl px-3 py-2 text-left text-sm font-medium ${
                    isActive
                      ? 'bg-primary text-white'
                      : 'text-stone-600 hover:bg-surface-muted hover:text-primary'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        )}
      </header>

      {/* Konten Halaman */}
      <main className="flex-1">
        <Outlet context={{ settings, partners, partnersLoaded, partnersSynced }} />
      </main>

      {/* Footer Sesuai Desain Referensi */}
      <footer
        id="kontak"
        className="relative overflow-hidden border-t-2 border-[#C18E5F] bg-[#0D0D0D] text-stone-300"
      >
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 58% 90% at 54% 96%, rgba(105, 63, 15, 0.92) 0%, rgba(72, 44, 12, 0.62) 45%, transparent 82%), radial-gradient(ellipse 45% 80% at 84% 38%, rgba(58, 37, 13, 0.7) 0%, transparent 75%)',
          }}
        />

        <div className="relative mx-auto max-w-7xl px-4 pt-14 pb-8 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-12">
            {/* Kolom 1: Logo + Nama + Sosmed + Mitra */}
            <div className="md:col-span-5">
              <div className="flex items-start gap-3.5">
                <img
                  src={logoSsiMark}
                  alt="Logo LPK Star Skills Innovations"
                  className="h-14 w-14 shrink-0 object-contain"
                />
                <div>
                  <span className="block text-xl font-bold italic leading-tight text-[#BF8E63]">
                    LPK {cleanSiteName}
                  </span>
                  <span className="mt-0.5 block text-xs text-stone-400">
                    Lembaga Pelatihan Kerja Kabupaten Sidoarjo, Jawa Timur
                  </span>

                  <div className="mt-3 flex items-center gap-2.5">
                    <a
                      href="https://instagram.com/starskillsinnovation"
                      target="_blank"
                      rel="noreferrer"
                      aria-label="Instagram LPK Star Skills"
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 text-stone-300 transition hover:border-[#BF8E63] hover:text-[#BF8E63]"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                        className="h-3.5 w-3.5"
                      >
                        <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                        <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                      </svg>
                    </a>
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="WhatsApp LPK Star Skills"
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 text-stone-300 transition hover:border-[#BF8E63] hover:text-[#BF8E63]"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                        className="h-3.5 w-3.5"
                      >
                        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                        <path d="M9.5 9.5c.3 1.4 1.6 3.1 3.5 4 .5.2 1-.1 1.4-.5l.6-.6c.3-.3.7-.3 1 0l1.2 1.2c.3.3.3.8 0 1.1-.6.6-1.5.9-2.4.7-2.6-.6-5.2-3.2-5.8-5.8-.2-.9.1-1.8.7-2.4.3-.3.8-.3 1.1 0l1.2 1.2c.3.3.3.7 0 1l-.5.6c-.4.4-.5.9-.5 1.3" />
                      </svg>
                    </a>
                  </div>
                </div>
              </div>

              {/* Area Mitra Kolaborasi (hanya tampil setelah admin mengunggah mitra) */}
              {partners.length > 0 && (
                <div className="mt-7">
                  <p className="text-xs font-semibold text-[#BF8E63]">
                    Proudly Collaborated with:
                  </p>
                  <PartnerLogos partners={partners} />
                </div>
              )}
            </div>

            {/* Kolom 2: ALAMAT & KONTAK */}
            <div className="space-y-6 md:col-span-3">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-white">ALAMAT</h4>
                <p className="mt-2.5 text-xs leading-relaxed text-stone-300">
                  {settings.company_address ||
                    'Gedung LPK Star Skills Innovations, Berbek, Kec. Waru, Kabupaten Sidoarjo, Jawa Timur'}
                </p>
              </div>

              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-white">KONTAK</h4>
                <p className="mt-2 text-xs text-stone-300">
                  {settings.company_email || 'LPKSSIHebat@gmail.com'}
                </p>
                <p className="mt-1 text-xs text-stone-300">+{whatsappNumber}</p>
              </div>
            </div>

            {/* Kolom 3: TENTANG KAMI */}
            <div className="md:col-span-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">
                TENTANG KAMI
              </h4>
              <p className="mt-2.5 text-xs leading-relaxed text-stone-300">
                Website profil dan pusat pendaftaran ini dikelola sebagai komitmen digitalisasi
                layanan LPK Star Skills Innovations.
              </p>
              <p className="mt-4 text-xs font-medium italic leading-relaxed text-stone-200">
                &ldquo;Mencetak sumber daya manusia unggul, kreatif, dan siap bersaing di era
                global.&rdquo;
              </p>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-center justify-between gap-2 border-t border-white/10 pt-5 text-[11px] text-stone-400 sm:flex-row">
            <span>&copy; {CURRENT_YEAR} LPK Star Skills Innovations. All rights reserved.</span>
            <span>Dikelola oleh CV Stargoods Duarco</span>
          </div>
        </div>
      </footer>

      <SikaChatWidget whatsappNumber={whatsappNumber} />
    </div>
  );
}

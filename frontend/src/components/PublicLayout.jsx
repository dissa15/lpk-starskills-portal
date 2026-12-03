import { useState, useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Menu, X, MapPin, Mail, Phone, Sparkles } from 'lucide-react';
import { publicApi } from '../api/portalApi';
import SikaChatWidget from './SikaChatWidget';

export default function PublicLayout() {
  const [settings, setSettings] = useState({});
  const [partners, setPartners] = useState([]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const isHome = location.pathname === '/';

  useEffect(() => {
    Promise.all([publicApi.getSettings(), publicApi.getPartners()])
      .then(([setRes, partRes]) => {
        if (setRes.data?.data) setSettings(setRes.data.data);
        if (partRes.data?.data) setPartners(partRes.data.data);
      })
      .catch((err) => console.error('Gagal memuat data layout:', err));
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const siteName = settings.site_name || 'Star Skills Innovations';

  return (
    <div className="flex min-h-screen flex-col bg-cream text-stone-800">
      {/* Floating Pill Navbar (Melayang di atas Hero seperti di Figma) */}
      <header
        className={`${
          isHome ? 'fixed top-5 inset-x-0' : 'sticky top-0 pt-4 pb-2 bg-cream/90 backdrop-blur'
        } z-40 px-4 sm:px-6 lg:px-8`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between rounded-full border border-stone-200/80 bg-white/95 px-5 py-2.5 shadow-lg backdrop-blur">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-extrabold text-white">
              SSI
            </div>
            <span className="text-sm font-bold tracking-tight text-stone-900 sm:text-base">
              {siteName}
            </span>
          </Link>

          {/* Menu Desktop */}
          <nav className="hidden items-center gap-6 text-xs font-semibold md:flex lg:text-sm">
            <Link
              to="/"
              className={`transition ${
                isHome ? 'text-primary' : 'text-stone-600 hover:text-primary'
              }`}
            >
              Beranda
            </Link>
            <a href="/#tentang-kami" className="text-stone-600 transition hover:text-primary">
              Tentang Kami
            </a>
            <Link
              to="/programs"
              className={`transition ${
                location.pathname.startsWith('/programs')
                  ? 'text-primary'
                  : 'text-stone-600 hover:text-primary'
              }`}
            >
              Program
            </Link>
            <a href="/#berita-acara" className="text-stone-600 transition hover:text-primary">
              Berita Acara
            </a>
            <a href="/#testimoni" className="text-stone-600 transition hover:text-primary">
              Testimoni
            </a>
            <a href="/#kontak" className="text-stone-600 transition hover:text-primary">
              Kontak
            </a>
          </nav>

          {/* Tombol Mobile */}
          <button
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="rounded-full p-1.5 text-stone-600 hover:bg-stone-100 md:hidden"
            aria-label="Menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="mx-auto mt-2 max-w-6xl space-y-1.5 rounded-2xl border border-stone-200 bg-white p-4 shadow-xl md:hidden">
            <Link to="/" className="block rounded-xl px-3 py-2 text-sm font-medium text-stone-700 hover:bg-amber-50">
              Beranda
            </Link>
            <a href="/#tentang-kami" className="block rounded-xl px-3 py-2 text-sm font-medium text-stone-700 hover:bg-amber-50">
              Tentang Kami
            </a>
            <Link to="/programs" className="block rounded-xl px-3 py-2 text-sm font-medium text-stone-700 hover:bg-amber-50">
              Program Pelatihan
            </Link>
            <a href="/#berita-acara" className="block rounded-xl px-3 py-2 text-sm font-medium text-stone-700 hover:bg-amber-50">
              Berita Acara
            </a>
            <a href="/#kontak" className="block rounded-xl px-3 py-2 text-sm font-medium text-stone-700 hover:bg-amber-50">
              Kontak
            </a>
          </div>
        )}
      </header>

      {/* Konten Halaman */}
      <main className="flex-1">
        <Outlet context={{ settings, partners }} />
      </main>

      {/* Footer Dark Espresso (#1B130D) */}
      <footer id="kontak" className="bg-espresso text-stone-300">
        <div className="mx-auto max-w-6xl px-4 pt-14 pb-10 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-3">
            {/* Kolom 1: Identitas LPK */}
            <div>
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full border border-gold/40 bg-primary/20 text-sm font-extrabold text-gold">
                  SSI
                </div>
                <div>
                  <span className="block text-sm font-bold text-white">
                    LPK {siteName}
                  </span>
                  <span className="block text-xs text-stone-400">
                    Lembaga Pelatihan Kerja Terakreditasi
                  </span>
                </div>
              </div>
              <p className="mt-4 text-xs leading-relaxed text-stone-400">
                {settings.address ||
                  'Jl. Raya Pendidikan & Pelatihan Industri, Indonesia'}
              </p>
            </div>

            {/* Kolom 2: Kontak & Jam Layanan */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-gold">
                Hubungi Kami
              </h4>
              <ul className="mt-3.5 space-y-2.5 text-xs text-stone-400">
                <li className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 text-gold" />
                  <span>+{settings.whatsapp_number || '6281234567890'}</span>
                </li>
                <li className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-gold" />
                  <span>{settings.contact_email || 'info@lpkstarskills.id'}</span>
                </li>
                <li className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" />
                  <span>Senin – Sabtu, 08.00 – 16.30 WIB</span>
                </li>
              </ul>
            </div>

            {/* Kolom 3: Tautan Navigasi */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-gold">
                Navigasi Portal
              </h4>
              <ul className="mt-3.5 space-y-2 text-xs text-stone-400">
                <li>
                  <a href="/#tentang-kami" className="hover:text-white">
                    Profil & Visi Misi
                  </a>
                </li>
                <li>
                  <Link to="/programs" className="hover:text-white">
                    Program Unggulan
                  </Link>
                </li>
                <li>
                  <a href="/#berita-acara" className="hover:text-white">
                    Berita Acara Terbaru
                  </a>
                </li>
                <li>
                  <Link to="/admin/login" className="text-stone-500 hover:text-gold">
                    Login Admin CMS
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          {/* Bagian Logo Lembaga & Mitra Kerja Sama (sesuai bagian bawah Footer di Figma) */}
          <div className="mt-10 border-t border-white/10 pt-8">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-stone-500">
              Mitra Kerja Sama & Dukungan Kelembagaan
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              {partners.length > 0 ? (
                partners.map((partner) => (
                  <a
                    key={partner.id}
                    href={partner.website_url || '#'}
                    target={partner.website_url ? '_blank' : undefined}
                    rel="noreferrer"
                    className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-xs font-semibold text-stone-200 transition hover:border-gold/50"
                  >
                    {partner.logo_url && (
                      <img
                        src={partner.logo_url}
                        alt={partner.name}
                        className="h-6 w-auto object-contain"
                      />
                    )}
                    <span>{partner.name}</span>
                  </a>
                ))
              ) : (
                <div className="flex flex-wrap items-center gap-3 text-xs font-bold tracking-wide text-stone-300">
                  <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5">
                    KEMNAKER RI
                  </span>
                  <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5">
                    DINAS TENAGA KERJA
                  </span>
                  <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5">
                    AMIGROUP
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="mt-8 border-t border-white/10 pt-5 text-center text-xs text-stone-500">
            &copy; {new Date().getFullYear()} LPK {siteName}. Seluruh Hak Cipta Dilindungi.
          </div>
        </div>
      </footer>

      <SikaChatWidget />
    </div>
  );
}
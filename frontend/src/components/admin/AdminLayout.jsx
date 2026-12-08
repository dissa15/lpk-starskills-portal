import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Building2,
  ExternalLink,
  FileText,
  Home,
  LayoutGrid,
  Link2,
  LogOut,
  Menu,
  MessageSquare,
  Phone,
  Search,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useAdminTheme } from '../../hooks/useAdminTheme';
import {
  fetchCurrentAdmin,
  getAdminMode,
  getCurrentAdminUser,
  hasBackendToken,
  isAdminLoggedOut,
  logoutAdmin,
} from '../../services/adminAuthService';
import { readDemoStore } from '../../services/adminStorage';
import { getInitials } from '../../utils/formatters';
import logoSsi from '../../assets/lpk/logo-ssi-mark.png';
import AdminToast from './AdminToast';

const NAV_GROUPS = [
  {
    label: 'UTAMA',
    items: [{ to: '/admin', label: 'Dashboard', icon: LayoutGrid, end: true }],
  },
  {
    label: 'KONTEN WEBSITE',
    items: [
      { to: '/admin/beranda', label: 'Beranda', icon: Home },
      { to: '/admin/profil', label: 'Profil & Visi Misi', icon: Building2 },
      { to: '/admin/program', label: 'Program Unggulan', icon: Briefcase },
      { to: '/admin/berita', label: 'Berita Acara', icon: FileText },
      { to: '/admin/artikel', label: 'Artikel Terkini', icon: Link2 },
      { to: '/admin/testimoni', label: 'Testimoni Alumni', icon: MessageSquare },
      { to: '/admin/rekomendasi', label: 'Kuis Rekomendasi', icon: Sparkles },
      { to: '/admin/mitra', label: 'Mitra', icon: Users },
    ],
  },
  {
    label: 'PENGATURAN',
    items: [{ to: '/admin/kontak', label: 'Kontak & Sosmed', icon: Phone }],
  },
];

function getRouteMeta(pathname) {
  if (pathname === '/admin') {
    return {
      breadcrumb: 'Panel admin',
      titleStart: 'Selamat datang,',
      titleAccent: 'Admin',
      searchPlaceholder: 'Cari konten...',
    };
  }
  if (pathname.startsWith('/admin/beranda')) {
    return {
      breadcrumb: 'Konten website › Beranda',
      titleStart: 'Kelola',
      titleAccent: 'Beranda',
      searchPlaceholder: 'Cari konten...',
    };
  }
  if (pathname.startsWith('/admin/profil')) {
    return {
      breadcrumb: 'Konten website › Profil & Visi Misi',
      titleStart: 'Kelola',
      titleAccent: 'Profil & Visi Misi',
      searchPlaceholder: 'Cari konten...',
    };
  }
  if (pathname.startsWith('/admin/program')) {
    return {
      breadcrumb: 'Konten website › Program unggulan',
      titleStart: 'Kelola',
      titleAccent: 'Program Unggulan',
      searchPlaceholder: 'Cari konten...',
    };
  }
  if (pathname === '/admin/berita/tambah') {
    return {
      breadcrumb: 'Konten website › Berita acara › Tambah',
      titleStart: 'Tambah',
      titleAccent: 'Berita Acara',
      searchPlaceholder: 'Cari konten...',
    };
  }
  if (/^\/admin\/berita\/.+\/edit/.test(pathname)) {
    return {
      breadcrumb: 'Konten website › Berita acara › Edit',
      titleStart: 'Edit',
      titleAccent: 'Berita Acara',
      searchPlaceholder: 'Cari konten...',
    };
  }
  if (pathname.startsWith('/admin/berita')) {
    return {
      breadcrumb: 'Konten website › Berita acara',
      titleStart: 'Kelola',
      titleAccent: 'Berita Acara',
      searchPlaceholder: 'Cari konten...',
    };
  }
  if (pathname.startsWith('/admin/artikel')) {
    return {
      breadcrumb: 'Konten website › Artikel terkini',
      titleStart: 'Kelola',
      titleAccent: 'Artikel Terkini',
      searchPlaceholder: 'Cari konten...',
    };
  }
  if (pathname.startsWith('/admin/testimoni')) {
    return {
      breadcrumb: 'Konten website › Testimoni alumni',
      titleStart: 'Kelola',
      titleAccent: 'Testimoni Alumni',
      searchPlaceholder: 'Cari testimoni...',
    };
  }
  if (pathname.startsWith('/admin/rekomendasi')) {
    return {
      breadcrumb: 'Konten website › Kuis rekomendasi',
      titleStart: 'Kelola',
      titleAccent: 'Kuis Rekomendasi',
      searchPlaceholder: 'Cari konten...',
    };
  }
  if (pathname.startsWith('/admin/mitra')) {
    return {
      breadcrumb: 'Konten website › Mitra',
      titleStart: 'Kelola',
      titleAccent: 'Mitra Kerja Sama',
      searchPlaceholder: 'Cari konten...',
    };
  }
  if (pathname.startsWith('/admin/kontak')) {
    return {
      breadcrumb: 'Pengaturan › Kontak & Sosmed',
      titleStart: 'Kelola',
      titleAccent: 'Kontak & Sosmed',
      searchPlaceholder: 'Cari konten...',
    };
  }
  return {
    breadcrumb: 'Panel admin',
    titleStart: 'Admin',
    titleAccent: 'CMS',
    searchPlaceholder: 'Cari konten...',
  };
}

function SsiCrestLogo() {
  return (
    <img
      src={logoSsi}
      alt="Logo LPK Star Skills Innovations"
      className="h-10 w-10 shrink-0 rounded-full border border-gold/60 bg-white p-0.5 object-contain shadow-xs"
    />
  );
}

export default function AdminLayout() {
  const { isBrownSidebar, toggleTheme } = useAdminTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchState, setSearchState] = useState({ pathname: location.pathname, query: '' });
  const [searchFocused, setSearchFocused] = useState(false);
  const [toast, setToast] = useState(null);

  const searchQuery = searchState.pathname === location.pathname ? searchState.query : '';
  const setSearchQuery = (val) =>
    setSearchState({ pathname: location.pathname, query: val });

  const adminUser = getCurrentAdminUser();
  const adminMode = getAdminMode();

  useEffect(() => {
    if (isAdminLoggedOut()) {
      navigate('/admin/login', { replace: true });
      return;
    }
    if (hasBackendToken()) {
      fetchCurrentAdmin().catch(() => {
        // Interceptor 401 di axiosInstance menangani sesi kedaluwarsa
      });
    }
  }, [navigate]);

  const meta = getRouteMeta(location.pathname);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
  }, []);

  // Hasil pencarian cepat lintas modul pada topbar
  const quickSearchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || location.pathname.startsWith('/admin/testimoni')) return [];
    const store = readDemoStore();
    const results = [];

    store.programs.forEach((item) => {
      if (item.title.toLowerCase().includes(q)) {
        results.push({ type: 'Program', label: item.title, to: '/admin/program' });
      }
    });
    store.news.forEach((item) => {
      if (item.title.toLowerCase().includes(q)) {
        results.push({ type: 'Berita', label: item.title, to: `/admin/berita/${item.id}/edit` });
      }
    });
    store.articles.forEach((item) => {
      if (item.title.toLowerCase().includes(q)) {
        results.push({ type: 'Artikel', label: item.title, to: '/admin/artikel' });
      }
    });
    store.testimonials.forEach((item) => {
      if (
        item.alumni_name.toLowerCase().includes(q) ||
        item.story.toLowerCase().includes(q)
      ) {
        results.push({
          type: 'Testimoni',
          label: `${item.alumni_name} — ${item.program_title}`,
          to: '/admin/testimoni',
        });
      }
    });

    return results.slice(0, 6);
  }, [searchQuery, location.pathname]);

  const handleLogout = () => {
    logoutAdmin();
    navigate('/admin/login');
  };

  const sidebarContent = (
    <div
      className={`flex h-full w-[244px] flex-col justify-between px-4 py-5 transition-colors duration-200 ${
        isBrownSidebar ? 'bg-sidebar-brown text-white' : 'bg-espresso text-white'
      }`}
    >
      <div>
        {/* Brand */}
        <div className="flex items-center justify-between gap-2 px-1.5">
          <Link to="/admin" className="flex items-center gap-3">
            <SsiCrestLogo />
            <div className="min-w-0">
              <p
                className={`truncate text-sm font-bold leading-tight ${
                  isBrownSidebar ? 'text-white' : 'text-gold'
                }`}
              >
                Star Skills Innovations
              </p>
              <p
                className={`text-xs ${
                  isBrownSidebar ? 'text-white/80' : 'text-stone-400'
                }`}
              >
                Admin
              </p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1 text-white/80 hover:bg-white/10 lg:hidden"
            aria-label="Tutup menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Groups */}
        <nav className="mt-7 space-y-5" aria-label="Menu utama admin">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p
                className={`mb-2 px-3 text-[11px] font-bold tracking-wider uppercase ${
                  isBrownSidebar ? 'text-white/65' : 'text-stone-500'
                }`}
              >
                {group.label}
              </p>
              <ul className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={item.end}
                        onClick={() => setSidebarOpen(false)}
                        className={({ isActive }) => {
                          if (isActive) {
                            return isBrownSidebar
                              ? 'flex items-center gap-3 rounded-xl bg-white px-3.5 py-2.5 text-sm font-semibold text-espresso shadow-xs transition'
                              : 'flex items-center gap-3 rounded-xl bg-primary px-3.5 py-2.5 text-sm font-semibold text-white shadow-xs transition';
                          }
                          return isBrownSidebar
                            ? 'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-white/90 transition hover:bg-white/15'
                            : 'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-stone-300 transition hover:bg-white/8 hover:text-white';
                        }}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{item.label}</span>
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      {/* Mode Badge + Bottom Admin Profile Card */}
      <div className="space-y-2.5 pt-4">
        <Link
          to="/admin/login"
          className={`flex items-center justify-between rounded-xl px-3 py-1.5 text-[11px] font-medium transition ${
            isBrownSidebar
              ? 'bg-black/15 text-white/90 hover:bg-black/25'
              : 'bg-white/5 text-stone-300 hover:bg-white/10'
          }`}
          title="Klik untuk masuk/ganti koneksi backend"
        >
          <span className="flex items-center gap-1.5">
            <span
              className={`h-2 w-2 rounded-full ${
                adminMode === 'api' ? 'bg-emerald-400' : 'bg-gold'
              }`}
            />
            {adminMode === 'api' ? 'Terhubung Backend API' : 'Mode Demo Lokal'}
          </span>
          <span className="underline opacity-80">Akun</span>
        </Link>

        <div
          className={`flex items-center justify-between gap-2.5 rounded-2xl p-3 ${
            isBrownSidebar
              ? 'bg-espresso text-white'
              : 'border border-white/10 bg-[#251b13] text-white'
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">
              {getInitials(adminUser?.name)}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-white">
                {adminUser?.name || 'Admin LPK'}
              </p>
              <p className="truncate text-[11px] text-stone-400">
                {adminUser?.email || 'admin@gmail.com'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Keluar dari panel admin"
            aria-label="Keluar dari panel admin"
            className="rounded-lg p-1.5 text-stone-400 transition hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-cream text-ink lg:flex">
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:block lg:h-screen lg:shrink-0">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-espresso/50 backdrop-blur-[1px]"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 h-full">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content Area (always light cream per design) */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="px-4 pt-5 pb-4 sm:px-8 lg:px-9 lg:pt-6">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            {/* Left: Hamburger + Breadcrumb + Page Title */}
            <div className="flex items-start gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="mt-1 rounded-xl border border-border bg-surface p-2 text-ink hover:bg-surface-muted lg:hidden"
                aria-label="Buka menu navigasi"
              >
                <Menu className="h-5 w-5" />
              </button>

              <div>
                <p className="text-xs font-medium text-ink-muted">{meta.breadcrumb}</p>
                <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-ink sm:text-[28px]">
                  {meta.titleStart}{' '}
                  <span className="font-serif italic font-bold text-primary">
                    {meta.titleAccent}
                  </span>
                </h1>
              </div>
            </div>

            {/* Right: Search + Tema coklat Toggle + Lihat website */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                <input
                  type="search"
                  value={searchQuery}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={meta.searchPlaceholder}
                  aria-label={meta.searchPlaceholder}
                  className="w-52 rounded-full border border-border bg-surface py-2 pr-4 pl-10 text-xs text-ink placeholder:text-ink-muted/80 outline-none transition focus:w-64 focus:border-primary sm:w-56"
                />

                {searchFocused && quickSearchResults.length > 0 && (
                  <div className="absolute right-0 z-30 mt-2 w-72 overflow-hidden rounded-2xl border border-border bg-surface shadow-xl">
                    <div className="border-b border-border bg-surface-subtle px-3.5 py-2 text-[11px] font-semibold text-ink-muted">
                      Hasil pencarian cepat
                    </div>
                    <ul className="divide-y divide-border/60">
                      {quickSearchResults.map((res, idx) => (
                        <li key={`${res.to}-${idx}`}>
                          <button
                            type="button"
                            onMouseDown={() => navigate(res.to)}
                            className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs transition hover:bg-surface-muted"
                          >
                            <span className="truncate font-medium text-ink">{res.label}</span>
                            <span className="shrink-0 rounded-full bg-warning-bg px-2 py-0.5 text-[10px] font-semibold text-primary-dark">
                              {res.type}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Tema coklat toggle */}
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-medium text-ink-muted">Tema coklat</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isBrownSidebar}
                  aria-label="Aktifkan tema sidebar coklat"
                  onClick={toggleTheme}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                    isBrownSidebar ? 'bg-primary' : 'bg-espresso'
                  }`}
                >
                  <span
                    className={`inline-block h-4.5 w-4.5 rounded-full bg-white shadow transition-transform ${
                      isBrownSidebar ? 'translate-x-5.5' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* Lihat website */}
              <a
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-primary/50 bg-surface px-4 py-2 text-xs font-semibold text-ink transition hover:bg-surface-muted"
              >
                <ExternalLink className="h-3.5 w-3.5 text-primary" />
                <span>Lihat website</span>
              </a>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 pb-10 sm:px-8 lg:px-9">
          <Outlet context={{ showToast, searchQuery, setSearchQuery }} />
        </main>
      </div>

      <AdminToast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}

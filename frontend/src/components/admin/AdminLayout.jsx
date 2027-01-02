import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useIdleLogout } from '../../hooks/useIdleLogout';
import IdleWarningDialog from './IdleWarningDialog';
import { useAdminTheme } from '../../hooks/useAdminTheme';
import { usePageTitle } from '../../hooks/usePageTitle';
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
import logoSsiMark from '../../assets/lpk/logo-ssi-mark.png';
import AdminAccountModal from './AdminAccountModal';
import AdminToast from './AdminToast';
import ConfirmModal from './ConfirmModal';
import {
  IconBriefcase,
  IconBuilding,
  IconCalendar,
  IconChatDots,
  IconClose,
  IconDashboard,
  IconDocument,
  IconExternal,
  IconHome,
  IconLogout,
  IconMenu,
  IconMoon,
  IconNewspaper,
  IconPhone,
  IconSearch,
  IconSparkle,
  IconSun,
  IconUsers,
} from './DuoIcons';

const SIDEBAR_COLLAPSED_KEY = 'lpk_admin_sidebar_collapsed';

const NAV_GROUPS = [
  {
    label: 'Utama',
    items: [{ to: '/admin', label: 'Dashboard', icon: IconDashboard, end: true }],
  },
  {
    label: 'Halaman website',
    items: [
      { to: '/admin/beranda', label: 'Halaman Beranda', icon: IconHome },
      { to: '/admin/profil', label: 'Profil & Visi Misi', icon: IconBuilding },
      { to: '/admin/program', label: 'Program Unggulan', icon: IconBriefcase },
      { to: '/admin/mitra', label: 'Mitra', icon: IconUsers },
    ],
  },
  {
    label: 'Publikasi',
    items: [
      { to: '/admin/berita', label: 'Berita Acara', icon: IconDocument },
      { to: '/admin/artikel', label: 'Artikel Terkini', icon: IconNewspaper },
      { to: '/admin/testimoni', label: 'Testimoni Alumni', icon: IconChatDots },
    ],
  },
  {
    label: 'Fitur',
    items: [{ to: '/admin/rekomendasi', label: 'Kuis Rekomendasi', icon: IconSparkle }],
  },
  {
    label: 'Pengaturan',
    items: [{ to: '/admin/kontak', label: 'Kontak & Sosmed', icon: IconPhone }],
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
      breadcrumb: 'Halaman website › Beranda',
      titleStart: 'Kelola',
      titleAccent: 'Beranda',
      searchPlaceholder: 'Cari konten...',
    };
  }
  if (pathname.startsWith('/admin/profil')) {
    return {
      breadcrumb: 'Halaman website › Profil & Visi Misi',
      titleStart: 'Kelola',
      titleAccent: 'Profil & Visi Misi',
      searchPlaceholder: 'Cari konten...',
    };
  }
  if (pathname.startsWith('/admin/program')) {
    return {
      breadcrumb: 'Halaman website › Program unggulan',
      titleStart: 'Kelola',
      titleAccent: 'Program Unggulan',
      searchPlaceholder: 'Cari konten...',
    };
  }
  if (pathname === '/admin/berita/tambah') {
    return {
      breadcrumb: 'Publikasi › Berita acara › Tambah',
      titleStart: 'Tambah',
      titleAccent: 'Berita Acara',
      searchPlaceholder: 'Cari konten...',
    };
  }
  if (/^\/admin\/berita\/.+\/edit/.test(pathname)) {
    return {
      breadcrumb: 'Publikasi › Berita acara › Edit',
      titleStart: 'Edit',
      titleAccent: 'Berita Acara',
      searchPlaceholder: 'Cari konten...',
    };
  }
  if (pathname.startsWith('/admin/berita')) {
    return {
      breadcrumb: 'Publikasi › Berita acara',
      titleStart: 'Kelola',
      titleAccent: 'Berita Acara',
      searchPlaceholder: 'Cari konten...',
    };
  }
  if (pathname.startsWith('/admin/artikel')) {
    return {
      breadcrumb: 'Publikasi › Artikel terkini',
      titleStart: 'Kelola',
      titleAccent: 'Artikel Terkini',
      searchPlaceholder: 'Cari konten...',
    };
  }
  if (pathname.startsWith('/admin/testimoni')) {
    return {
      breadcrumb: 'Publikasi › Testimoni alumni',
      titleStart: 'Kelola',
      titleAccent: 'Testimoni Alumni',
      searchPlaceholder: 'Cari testimoni...',
    };
  }
  if (pathname.startsWith('/admin/rekomendasi')) {
    return {
      breadcrumb: 'Fitur › Kuis rekomendasi',
      titleStart: 'Kelola',
      titleAccent: 'Kuis Rekomendasi',
      searchPlaceholder: 'Cari konten...',
    };
  }
  if (pathname.startsWith('/admin/mitra')) {
    return {
      breadcrumb: 'Halaman website › Mitra',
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

const CAPSULE_EASE = 'cubic-bezier(0.34, 1.3, 0.64, 1)';

export default function AdminLayout() {
  const { theme, isDark, toggleTheme } = useAdminTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  // Desktop: sidebar bisa diciutkan jadi rail ikon; pilihan diingat di localStorage
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === '1'
  );
  // false selama lebar sidebar sedang berubah (class .is-resizing); true setelah transitionend
  const [sidebarSettled, setSidebarSettled] = useState(true);
  const settleTimerRef = useRef(null);
  const [profileMenu, setProfileMenu] = useState(null); // { left, bottom } saat menu profil (mode ciut) terbuka

  const [searchState, setSearchState] = useState({ pathname: location.pathname, query: '' });
  const [searchFocused, setSearchFocused] = useState(false);
  const [toast, setToast] = useState(null);
  const [adminUser, setAdminUser] = useState(getCurrentAdminUser);
  const [accountOpen, setAccountOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const adminMode = getAdminMode();

  const searchQuery = searchState.pathname === location.pathname ? searchState.query : '';
  const pathname = location.pathname;
  const setSearchQuery = useCallback(
    (val) => setSearchState({ pathname, query: val }),
    [pathname]
  );

  useEffect(() => {
    if (isAdminLoggedOut()) {
      navigate('/admin/login', { replace: true });
      return;
    }
    if (hasBackendToken()) {
      fetchCurrentAdmin().then(setAdminUser).catch(() => {
        // Interceptor 401 di axiosInstance menangani sesi kedaluwarsa
      });
    }
  }, [navigate]);

  // Drawer mobile: tutup dengan Escape
  useEffect(() => {
    if (!sidebarOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sidebarOpen]);

  // ===== Kapsul aktif: satu indikator yang meluncur vertikal =====
  const navRef = useRef(null);
  const [capsule, setCapsule] = useState(null); // { y, h, instant }
  const measureCapsule = useCallback((forceInstant) => {
    const nav = navRef.current;
    const active = nav?.querySelector('[aria-current="page"]');
    if (!active || !active.offsetHeight) {
      setCapsule(null);
      return;
    }
    // offsetTop relatif ke <nav> (position: relative)
    setCapsule((prev) => ({
      y: active.offsetTop,
      h: active.offsetHeight,
      // Pertama kali tampil / resize: langsung di tempat, tanpa meluncur
      instant: forceInstant || !prev,
    }));
  }, []);

  useLayoutEffect(() => {
    measureCapsule(false);
  }, [location.pathname, measureCapsule]);

  // Dipanggil sekali setelah lebar sidebar selesai berubah
  const settleSidebar = useCallback(() => {
    clearTimeout(settleTimerRef.current);
    setSidebarSettled(true);
    measureCapsule(true);
  }, [measureCapsule]);
  const handleSidebarTransitionEnd = (event) => {
    if (event.target === event.currentTarget && event.propertyName === 'width') {
      settleSidebar();
    }
  };

  // Satu perubahan class; sisanya transisi CSS (tidak ada setState per bingkai)
  const toggleSidebarCollapsed = () => {
    setProfileMenu(null);
    setSidebarSettled(false);
    setSidebarCollapsed((prev) => {
      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, prev ? '0' : '1');
      return !prev;
    });
    // Cadangan bila transitionend tidak terpicu (mis. prefers-reduced-motion)
    clearTimeout(settleTimerRef.current);
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    settleTimerRef.current = setTimeout(settleSidebar, reduce ? 0 : 600);
  };
  useEffect(() => () => clearTimeout(settleTimerRef.current), []);

  // Menu profil (mode ciut): tutup dengan klik di luar atau Escape
  useEffect(() => {
    if (!profileMenu) return undefined;
    const close = (event) => {
      if (event.type === 'keydown' && event.key !== 'Escape') return;
      if (event.type === 'mousedown' && event.target.closest?.('[data-profile-menu]')) return;
      setProfileMenu(null);
    };
    window.addEventListener('mousedown', close);
    window.addEventListener('keydown', close);
    return () => {
      window.removeEventListener('mousedown', close);
      window.removeEventListener('keydown', close);
    };
  }, [profileMenu]);

  useEffect(() => {
    const onResize = () => measureCapsule(true);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [measureCapsule]);

  const meta = getRouteMeta(location.pathname);
  // Judul tab, mis. "Kelola Beranda · Admin — LPK Star Skills Innovations"
  usePageTitle(
    location.pathname === '/admin' ? 'Dashboard · Admin' : `${meta.titleStart} ${meta.titleAccent} · Admin`
  );
  const [todayLabel] = useState(() =>
    new Date().toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  );

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
  }, []);

  // Context stabil: halaman isi (mis. tabel panjang) tidak ikut render ulang saat sidebar ciut/lebar
  const outletContext = useMemo(
    () => ({ showToast, searchQuery, setSearchQuery }),
    [showToast, searchQuery, setSearchQuery]
  );

  // Hasil pencarian cepat lintas modul pada header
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

  const handleLogout = async () => {
    setLogoutConfirmOpen(false);
    await logoutAdmin();
    navigate('/admin/login');
  };

  // Keluar otomatis setelah 30 menit tidak aktif (dihitung lintas tab admin)
  const { secondsLeft: idleSecondsLeft, stayLoggedIn } = useIdleLogout(async () => {
    await logoutAdmin();
    navigate('/admin/login?reason=idle', { replace: true });
  });

  const adminName = adminUser?.name || 'Admin LPK';
  const adminEmail = adminUser?.email || 'admin@gmail.com';

  // Semua teks selalu ada di DOM; mode ciut hanya memudarkan (.sb-fade) dan memotongnya di tepi sidebar.
  // drawer = sidebar mobile (selalu lebar, kapsul biasa tanpa sambungan)
  const renderSidebar = ({ collapsed, drawer }) => {
    const showTooltips = collapsed && sidebarSettled;
    return (
      <>
        {/* Header: logo tetap di kiri (40px), nama hanya memudar */}
        <div className="flex shrink-0 items-center justify-between gap-2 pt-1.5">
          <Link
            to="/admin"
            onClick={() => setSidebarOpen(false)}
            title={showTooltips ? 'Star Skills Innovations' : undefined}
            className="flex min-w-0 items-center gap-2.5 overflow-hidden rounded-xl pl-3 whitespace-nowrap"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white p-0.5 shadow-xs">
              <img
                src={logoSsiMark}
                alt="Logo Star Skills Innovations"
                className="h-full w-full rounded-full object-contain"
              />
            </span>
            <span className="admin-brand-name sb-fade text-sm font-bold whitespace-nowrap italic tracking-tight text-(--brand-name)">
              Star Skills Innovations
            </span>
          </Link>
          {drawer && (
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Tutup menu"
              title="Tutup menu"
              className="admin-chip flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[10px] text-(--side-text) [--duo-fill:var(--duo-side)] hover:text-(--side-active-text)"
            >
              <IconClose className="h-[18px] w-[18px]" />
            </button>
          )}
        </div>

        {/* Menu: tinggi item, label kelompok, dan jarak sama di kedua mode (posisi Y tidak berubah) */}
        <nav
          ref={drawer ? undefined : navRef}
          aria-label="Menu utama admin"
          className="relative mt-6 shrink-0 short:mt-4"
        >
          {!drawer && capsule && (
            <span
              aria-hidden="true"
              data-admin-capsule
              className="admin-capsule will-change-transform"
              style={{
                height: capsule.h,
                transform: `translateY(${capsule.y}px)`,
                transition: capsule.instant
                  ? 'background-color 250ms ease'
                  : `transform 500ms ${CAPSULE_EASE}, height 500ms ${CAPSULE_EASE}, background-color 250ms ease`,
              }}
            />
          )}
          {NAV_GROUPS.map((group, groupIdx) => (
            <div key={group.label} className={groupIdx > 0 ? 'mt-4 short:mt-3' : ''}>
              <div className="relative mb-1.5 h-5 px-5 short:mb-1 short:h-4">
                <p className="sb-fade text-[11px] leading-5 font-semibold tracking-[.08em] whitespace-nowrap text-(--side-label) uppercase short:leading-4">
                  {group.label}
                </p>
                {groupIdx > 0 && (
                  <span
                    aria-hidden="true"
                    className="sb-divider absolute top-1/2 left-[18px] h-px w-7 -translate-y-1/2 bg-(--side-label)/35"
                  />
                )}
              </div>
              <ul>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={item.end}
                        onClick={() => setSidebarOpen(false)}
                        title={showTooltips ? item.label : undefined}
                        className={({ isActive }) => {
                          const base =
                            'admin-nav-item relative z-10 flex h-11 items-center gap-3 overflow-hidden rounded-[14px] pr-3 pl-5 text-sm whitespace-nowrap short:h-10';
                          if (isActive) {
                            return `${base} font-bold text-(--nav-active-text) [--duo-fill:var(--duo-accent)] ${
                              drawer ? 'bg-(--panel)' : ''
                            }`;
                          }
                          return `${base} font-medium text-(--side-text) [--duo-fill:var(--duo-side)] hover:bg-(--side-hover) hover:text-(--side-active-text)`;
                        }}
                      >
                        <Icon className="h-[21px] w-[21px] shrink-0" />
                        <span className="sb-fade">{item.label}</span>
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Kartu profil: susunan tetap mendatar; saat ciut hanya avatar yang terlihat */}
        <div
          className={`mt-auto shrink-0 pt-5 short:pt-3 ${
            drawer ? 'mb-3' : 'mb-[clamp(12px,calc(100vh_-_780px),64px)]'
          }`}
        >
          <div className="admin-chip flex items-center gap-0.5 overflow-hidden rounded-[18px] p-2 whitespace-nowrap">
            <button
              type="button"
              onClick={(event) => {
                if (collapsed) {
                  const rect = event.currentTarget.getBoundingClientRect();
                  setProfileMenu((open) =>
                    open ? null : { left: rect.right + 14, bottom: window.innerHeight - rect.bottom }
                  );
                  return;
                }
                setSidebarOpen(false);
                setAccountOpen(true);
              }}
              title={showTooltips ? `${adminName}\n${adminEmail}` : `${adminName}\n${adminEmail}\nKlik untuk edit akun`}
              aria-label={collapsed ? `Menu akun admin (${adminName})` : `Edit akun admin (${adminName})`}
              aria-haspopup={collapsed ? 'menu' : undefined}
              aria-expanded={collapsed ? Boolean(profileMenu) : undefined}
              data-profile-menu={collapsed ? '' : undefined}
              className="shrink-0 rounded-xl p-1 hover:bg-(--side-hover)"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-(--avatar-bg) text-xs font-bold text-(--avatar-text)">
                {getInitials(adminUser?.name)}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSidebarOpen(false);
                setAccountOpen(true);
              }}
              tabIndex={collapsed ? -1 : undefined}
              aria-hidden={collapsed ? 'true' : undefined}
              title={`${adminName}\n${adminEmail}\nKlik untuk edit akun`}
              className="sb-fade min-w-0 flex-1 rounded-xl py-1 pr-0.5 pl-1 text-left hover:bg-(--side-hover)"
            >
              <span className="sb-clip block text-[13px] font-semibold text-(--side-active-text)">{adminName}</span>
              <span className="sb-clip block text-[11px] text-(--side-label)">{adminEmail}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSidebarOpen(false);
                setLogoutConfirmOpen(true);
              }}
              tabIndex={collapsed ? -1 : undefined}
              aria-hidden={collapsed ? 'true' : undefined}
              title="Keluar"
              aria-label="Keluar"
              className="sb-fade flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-(--side-text) [--duo-fill:var(--duo-side)] hover:bg-(--side-hover) hover:text-(--side-active-text)"
            >
              <IconLogout className="h-[19px] w-[19px]" />
            </button>
          </div>
        </div>
      </>
    );
  };

  return (
    <div data-theme={theme} className="admin-root relative isolate min-h-screen p-3 text-ink lg:flex">
      {/* Bingkai: latar + 4 cahaya palette, lalu satu lapisan kaca penuh layar */}
      <div aria-hidden="true" className="admin-frame" />
      <div aria-hidden="true" className="admin-glass" />

      {/* Sidebar desktop: transparan di atas kaca; pr-3 = jarak ke panel (dilewati kapsul aktif) */}
      <aside
        id="admin-sidebar"
        onTransitionEnd={handleSidebarTransitionEnd}
        className={`admin-sidebar top-3 z-20 hidden h-[calc(100vh-24px)] shrink-0 self-start lg:block ${
          sidebarCollapsed ? 'is-collapsed' : 'is-expanded'
        } ${sidebarSettled ? '' : 'is-resizing'}`}
      >
        {/* Isi bisa di-scroll di layar pendek; pr-3 = jarak ke panel yang dilewati kapsul aktif */}
        <div className="no-scrollbar flex h-full flex-col overflow-x-hidden overflow-y-auto pr-3">
          {renderSidebar({ collapsed: sidebarCollapsed, drawer: false })}
        </div>
        {/* Tombol buka/tutup: kapsul putih di celah sidebar–panel, sejajar tengah logo */}
        <button
          type="button"
          onClick={toggleSidebarCollapsed}
          aria-controls="admin-sidebar"
          aria-expanded={!sidebarCollapsed}
          aria-label={sidebarCollapsed ? 'Lebarkan sidebar' : 'Ciutkan sidebar'}
          title={sidebarCollapsed ? 'Lebarkan sidebar' : 'Ciutkan sidebar'}
          className="sb-toggle"
        >
          {/* Chevron 12px: menghadap kiri saat lebar, berputar 180° saat ciut (seirama lebar sidebar) */}
          <svg
            viewBox="0 0 12 12"
            width="12"
            height="12"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="sb-chevron relative"
          >
            <path d="M7.75 2.25 4.25 6l3.5 3.75" />
          </svg>
        </button>
      </aside>

      {/* Menu akun di mode ciut (di luar sidebar agar tidak terpotong) */}
      {profileMenu && sidebarCollapsed && (
        <div
          role="menu"
          aria-label="Menu akun admin"
          data-profile-menu
          className="fixed z-50 w-48 overflow-hidden rounded-2xl border border-border bg-surface py-1.5 text-sm text-ink shadow-xl"
          style={{ left: profileMenu.left, bottom: profileMenu.bottom }}
        >
          <p className="truncate px-3.5 pt-1 pb-1.5 text-[11px] text-ink-muted" title={adminEmail}>
            {adminName}
          </p>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setProfileMenu(null);
              setAccountOpen(true);
            }}
            className="block w-full px-3.5 py-2 text-left hover:bg-surface-muted"
          >
            Edit akun
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setProfileMenu(null);
              setLogoutConfirmOpen(true);
            }}
            className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-danger hover:bg-danger-bg"
          >
            <IconLogout className="h-4 w-4" />
            Keluar
          </button>
        </div>
      )}

      {/* Drawer kaca untuk mobile/tablet */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi admin"
        >
          <div className="absolute inset-0 bg-(--backdrop)" onClick={() => setSidebarOpen(false)} />
          <aside className="admin-drawer no-scrollbar relative flex h-full w-[284px] max-w-[88vw] flex-col overflow-y-auto p-3 shadow-2xl">
            {renderSidebar({ collapsed: false, drawer: true })}
          </aside>
        </div>
      )}

      {/* Panel konten */}
      <div className="admin-panel relative z-10 flex min-h-[calc(100vh-24px)] min-w-0 flex-1 flex-col rounded-[28px]">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="btn-soft flex h-10 w-10 items-center justify-center rounded-full lg:hidden"
              aria-label="Buka menu navigasi"
            >
              <IconMenu className="h-5 w-5" />
            </button>
            <p className="flex items-center gap-2 text-sm font-medium text-ink">
              <IconCalendar className="h-5 w-5 shrink-0 text-(--accent-text) [--duo-fill:var(--duo-accent)]" />
              {todayLabel}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <IconSearch className="pointer-events-none absolute top-1/2 left-3.5 h-[18px] w-[18px] -translate-y-1/2 text-(--accent-text) [--duo-fill:var(--duo-accent)]" />
              <input
                type="search"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={meta.searchPlaceholder}
                aria-label={meta.searchPlaceholder}
                className="h-10 w-48 rounded-full border border-border bg-surface pr-4 pl-10 text-xs text-ink outline-none placeholder:text-ink-muted focus:w-60 focus:border-primary sm:w-56"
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
                          className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs hover:bg-surface-muted"
                        >
                          <span className="truncate font-medium text-ink">{res.label}</span>
                          <span className="shrink-0 rounded-full bg-warning-bg px-2 py-0.5 text-[10px] font-semibold text-warning-text">
                            {res.type}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Mode gelap aktif. Ganti ke mode terang' : 'Mode terang aktif. Ganti ke mode gelap'}
              title={isDark ? 'Mode gelap aktif' : 'Mode terang aktif'}
              className="btn-soft flex h-10 w-10 items-center justify-center rounded-full"
            >
              {isDark ? <IconMoon className="h-5 w-5" /> : <IconSun className="h-5 w-5" />}
            </button>

            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary inline-flex h-10 items-center gap-2 rounded-full px-4 text-xs font-semibold"
            >
              <IconExternal className="h-4 w-4" />
              <span>Lihat website</span>
            </a>
          </div>
        </header>

        <main key={location.pathname} className="admin-enter flex-1 px-4 pt-6 pb-10 sm:px-6 lg:px-8">
          <div className="mb-6">
            <p className="text-xs font-medium text-ink-muted">{meta.breadcrumb}</p>
            <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-ink sm:text-[28px]">
              {meta.titleStart}{' '}
              <span className="font-serif font-bold italic text-(--accent-text)">{meta.titleAccent}</span>
            </h1>
          </div>
          <Outlet context={outletContext} />
        </main>
      </div>

      {accountOpen && (
        <AdminAccountModal
          user={adminUser}
          isApiMode={adminMode === 'api'}
          onClose={() => setAccountOpen(false)}
          onSaved={(updated, passwordChanged) => {
            setAdminUser(updated);
            setAccountOpen(false);
            showToast(passwordChanged ? 'Akun dan kata sandi berhasil diperbarui.' : 'Akun admin berhasil diperbarui.');
          }}
        />
      )}

      <ConfirmModal
        open={logoutConfirmOpen}
        title="Keluar dari panel admin?"
        message="Kamu perlu masuk lagi untuk mengelola konten website."
        confirmLabel="Ya, keluar"
        cancelLabel="Batal"
        onConfirm={handleLogout}
        onCancel={() => setLogoutConfirmOpen(false)}
      />
      <IdleWarningDialog
        secondsLeft={idleSecondsLeft}
        onStay={stayLoggedIn}
        onLogout={handleLogout}
      />

      <AdminToast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}

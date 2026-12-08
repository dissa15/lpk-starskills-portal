import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  FileText,
  Image as ImageIcon,
  MessageSquare,
  Plus,
} from 'lucide-react';
import { getDashboardData } from '../../services/adminDashboardService';
import { formatDateId } from '../../utils/formatters';
import { CategoryBadge, StatusBadge } from '../../components/admin/StatusBadge';
import AdminErrorState from '../../components/admin/AdminErrorState';

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    getDashboardData()
      .then((res) => {
        if (active) {
          setData(res);
          setLoadError('');
        }
      })
      .catch((err) => {
        if (active) {
          setLoadError(
            err?.response?.data?.message ||
              'Tidak dapat terhubung ke server backend saat memuat Dashboard.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  if (loadError) {
    return (
      <AdminErrorState
        message={loadError}
        onRetry={() => {
          setLoading(true);
          setLoadError('');
          setReloadKey((k) => k + 1);
        }}
      />
    );
  }

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="h-24 animate-pulse rounded-2xl border border-border bg-surface"
            />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-2xl border border-border bg-surface" />
      </div>
    );
  }

  const statCards = [
    {
      label: 'Program unggulan',
      value: data.counts.programs,
      icon: Briefcase,
      to: '/admin/program',
    },
    {
      label: 'Berita acara',
      value: data.counts.news,
      icon: FileText,
      to: '/admin/berita',
    },
    {
      label: 'Testimoni alumni',
      value: data.counts.testimonials,
      icon: MessageSquare,
      to: '/admin/testimoni',
    },
    {
      label: 'Foto galeri',
      value: data.counts.gallery,
      icon: ImageIcon,
      to: '/admin/profil',
    },
  ];

  const quickActions = [
    { label: 'Tambah berita acara', to: '/admin/berita/tambah' },
    { label: 'Tambah artikel (tautan)', to: '/admin/artikel' },
    { label: 'Tambah program unggulan', to: '/admin/program' },
    { label: 'Unggah foto galeri', to: '/admin/profil#foto-profil' },
    { label: 'Tambah testimoni', to: '/admin/testimoni' },
  ];

  return (
    <div className="space-y-6">
      {/* 4 KPI Cards */}
      <section aria-label="Ringkasan konten" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              to={card.to}
              className="flex items-center gap-4 rounded-2xl border border-border bg-surface px-5 py-4 shadow-[0_2px_10px_rgba(27,19,13,0.03)] transition hover:border-primary/40 hover:shadow-md"
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-primary">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-2xl font-extrabold leading-none text-ink">{card.value}</p>
                <p className="mt-1.5 text-xs font-medium text-ink-muted">{card.label}</p>
              </div>
            </Link>
          );
        })}
      </section>

      {/* Main Grid: Berita Acara Terbaru (Left) + Aksi Cepat & Statistik Beranda (Right) */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Berita acara terbaru */}
        <section className="lg:col-span-8">
          <div className="rounded-2xl border border-border bg-surface p-6 shadow-[0_2px_10px_rgba(27,19,13,0.03)]">
            <div className="flex items-center justify-between gap-2 pb-4">
              <h2 className="text-base font-bold text-ink">Berita acara terbaru</h2>
              <Link
                to="/admin/berita"
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary transition hover:text-primary-dark"
              >
                Lihat semua
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {data.recentNews.length === 0 ? (
              <p className="py-8 text-center text-sm text-ink-muted">
                Belum ada berita acara yang ditambahkan.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] border-collapse text-left">
                  <thead>
                    <tr className="border-y border-border/80 bg-surface-subtle/60 text-[11px] font-semibold tracking-wider text-ink-muted uppercase">
                      <th className="py-2.5 pr-4 pl-2">Judul</th>
                      <th className="px-3 py-2.5">Kategori</th>
                      <th className="px-3 py-2.5">Tanggal</th>
                      <th className="py-2.5 pr-2 pl-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {data.recentNews.map((item) => (
                      <tr key={item.id} className="transition hover:bg-surface-subtle/60">
                        <td className="py-3.5 pr-4 pl-2">
                          <Link
                            to={`/admin/berita/${item.id}/edit`}
                            className="line-clamp-2 text-sm font-semibold text-ink transition hover:text-primary"
                          >
                            {item.title}
                          </Link>
                        </td>
                        <td className="px-3 py-3.5">
                          <CategoryBadge label={item.category || 'Kegiatan'} />
                        </td>
                        <td className="px-3 py-3.5 text-xs whitespace-nowrap text-ink-muted">
                          {formatDateId(item.published_at || item.created_at)}
                        </td>
                        <td className="py-3.5 pr-2 pl-3 text-right">
                          <StatusBadge status={item.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        {/* Right Sidebar Cards */}
        <div className="space-y-6 lg:col-span-4">
          {/* Aksi cepat */}
          <section className="rounded-2xl border border-border bg-surface p-6 shadow-[0_2px_10px_rgba(27,19,13,0.03)]">
            <h2 className="text-base font-bold text-ink">Aksi cepat</h2>
            <div className="mt-4 space-y-2.5">
              {quickActions.map((action) => (
                <Link
                  key={action.label}
                  to={action.to}
                  className="flex w-full items-center justify-center gap-2 rounded-full border border-primary/50 bg-surface px-4 py-2.5 text-xs font-semibold text-ink transition hover:border-primary hover:bg-surface-muted"
                >
                  <Plus className="h-3.5 w-3.5 text-primary" />
                  <span>{action.label}</span>
                </Link>
              ))}
            </div>
          </section>

          {/* Statistik beranda */}
          <section className="rounded-2xl border border-border bg-surface p-6 shadow-[0_2px_10px_rgba(27,19,13,0.03)]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-ink">Statistik beranda</h2>
              <Link
                to="/admin/beranda#statistik"
                className="text-xs font-semibold text-primary transition hover:text-primary-dark"
              >
                Ubah
              </Link>
            </div>
            <ul className="mt-4 divide-y divide-border/70">
              {data.homeStats.map((stat) => (
                <li key={stat.id} className="flex items-center justify-between py-2.5 text-xs">
                  <span className="text-ink-muted">{stat.label}</span>
                  <span className="font-bold text-ink">{stat.value}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

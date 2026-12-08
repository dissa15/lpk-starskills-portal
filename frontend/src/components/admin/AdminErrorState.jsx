import { Link } from 'react-router-dom';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { enterDemoMode } from '../../services/adminAuthService';

export default function AdminErrorState({ message, onRetry }) {
  const handleSwitchDemo = () => {
    enterDemoMode();
    window.location.reload();
  };

  return (
    <div className="rounded-2xl border border-danger/30 bg-surface p-8 text-center shadow-xs">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-danger-bg text-danger">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h2 className="mt-4 text-base font-bold text-ink">Gagal memuat data admin</h2>
      <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-ink-muted">
        {message ||
          'Terjadi kendala saat menghubungi server backend. Pastikan backend berjalan di port 5000 atau gunakan Mode Demo Lokal.'}
      </p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-xs font-semibold text-white transition hover:bg-primary-dark"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Coba Lagi
          </button>
        )}
        <Link
          to="/admin/login"
          className="rounded-full border border-border px-5 py-2 text-xs font-semibold text-ink transition hover:bg-surface-muted"
        >
          Ke Halaman Login
        </Link>
        <button
          type="button"
          onClick={handleSwitchDemo}
          className="rounded-full border border-primary/40 px-5 py-2 text-xs font-semibold text-primary-dark transition hover:bg-surface-muted"
        >
          Pakai Mode Demo Lokal
        </button>
      </div>
    </div>
  );
}

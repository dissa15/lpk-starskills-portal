import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Lock, Mail, Sparkles } from 'lucide-react';
import { enterDemoMode, loginAdmin } from '../../services/adminAuthService';
import logoSsi from '../../assets/lpk/logo-ssi-mark.png';
import { isRequired } from '../../utils/validation';

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isExpired = searchParams.get('expired') === '1';

  const [email, setEmail] = useState('admin@lpkstarskills.id');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!isRequired(email) || !isRequired(password)) {
      setError('Email dan kata sandi wajib diisi.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      await loginAdmin({ email: email.trim(), password });
      navigate('/admin', { replace: true });
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        'Gagal terhubung ke server autentikasi. Pastikan backend aktif atau gunakan Mode Demo Lokal.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = () => {
    enterDemoMode();
    navigate('/admin', { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-cream px-4 py-10 text-ink">
      <div className="mx-auto w-full max-w-md">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-2 text-xs font-semibold text-ink-muted transition hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke portal publik
        </Link>

        <div className="overflow-hidden rounded-3xl border border-border bg-surface shadow-xl">
          <div className="bg-espresso px-7 py-6 text-white">
            <div className="flex items-center gap-3">
              <img
                src={logoSsi}
                alt="Logo LPK Star Skills Innovations"
                className="h-11 w-11 shrink-0 rounded-full border border-gold/70 bg-white p-0.5 object-contain"
              />
              <div>
                <p className="text-sm font-bold text-gold">Star Skills Innovations</p>
                <p className="text-xs text-stone-300">Panel Admin CMS</p>
              </div>
            </div>
            <h1 className="mt-5 text-2xl font-extrabold">
              Masuk <span className="font-serif italic text-gold">Panel Admin</span>
            </h1>
            <p className="mt-1 text-xs text-stone-300">
              Kelola konten website resmi LPK Star Skills Innovations.
            </p>
          </div>

          <div className="p-7">
            {isExpired && !error && (
              <div
                role="status"
                className="mb-4 rounded-2xl border border-gold/40 bg-warning-bg px-4 py-3 text-xs font-medium text-primary-dark"
              >
                Sesi login admin sudah berakhir atau token tidak valid. Silakan masuk kembali atau pilih Mode Demo Lokal.
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mb-4 rounded-2xl border border-danger/30 bg-danger-bg px-4 py-3 text-xs font-medium text-danger"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="admin-email" className="block text-xs font-semibold text-ink">
                  Email Admin
                </label>
                <div className="relative mt-1.5">
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                  <input
                    id="admin-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@lpkstarskills.id"
                    className="w-full rounded-xl border border-border bg-surface py-2.5 pr-4 pl-10 text-sm text-ink outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="admin-password" className="block text-xs font-semibold text-ink">
                  Kata Sandi
                </label>
                <div className="relative mt-1.5">
                  <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                  <input
                    id="admin-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    className="w-full rounded-xl border border-border bg-surface py-2.5 pr-4 pl-10 text-sm text-ink outline-none focus:border-primary"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full bg-primary py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark disabled:opacity-60"
              >
                {loading ? 'Memverifikasi...' : 'Masuk ke Backend API'}
              </button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-border" />
              <span className="text-[11px] font-medium text-ink-muted">atau</span>
              <div className="h-px flex-1 bg-border" />
            </div>

            <button
              type="button"
              onClick={handleDemoLogin}
              className="flex w-full items-center justify-center gap-2 rounded-full border border-primary/50 bg-surface-subtle py-2.5 text-xs font-semibold text-primary-dark transition hover:bg-surface-muted"
            >
              <Sparkles className="h-4 w-4 text-primary" />
              Lanjutkan dengan Mode Demo Lokal
            </button>
            <p className="mt-2.5 text-center text-[11px] leading-relaxed text-ink-muted">
              Mode Demo menyimpan seluruh perubahan secara lokal di browser (localStorage & IndexedDB) tanpa memerlukan server backend aktif.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

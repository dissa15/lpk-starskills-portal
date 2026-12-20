import { useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldCheck } from '@phosphor-icons/react';
import { ArrowLeft, Eye, EyeOff, Info, Lock, Mail } from '../../components/admin/DuoIcons';
import { loginAdmin } from '../../services/adminAuthService';
import logoSsi from '../../assets/lpk/logo-ssi-mark.png';
import { isRequired } from '../../utils/validation';

function FieldError({ id, children }) {
  return (
    <p id={id} role="alert" className="login-error mt-2 flex items-center gap-1.5">
      <Info className="h-4 w-4 shrink-0" />
      {children}
    </p>
  );
}

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isExpired = searchParams.get('expired') === '1';
  const isIdleLogout = searchParams.get('reason') === 'idle';

  const [email, setEmail] = useState('admin@lpkstarskills.id');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  // Pesan di bawah field: validasi klien & pesan dari server tampil di tempat yang sama
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const passwordRef = useRef(null);
  const submitRef = useRef(null);

  // HP/tablet: saat field difokus (keyboard muncul), pastikan tombol Masuk tetap terlihat
  const keepSubmitVisible = () => {
    if (window.innerWidth >= 1024) return;
    window.setTimeout(() => {
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      submitRef.current?.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    }, 350);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (loading) return; // cegah submit ganda
    setShowPassword(false); // kata sandi kembali tersembunyi setelah submit

    const nextEmailError = isRequired(email) ? '' : 'Email belum diisi.';
    const nextPasswordError = isRequired(password) ? '' : 'Kata sandi belum diisi.';
    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);
    if (nextEmailError || nextPasswordError) return;

    setLoading(true);
    try {
      await loginAdmin({ email: email.trim(), password });
      navigate('/admin', { replace: true });
    } catch (err) {
      // Tanpa err.response berarti server tidak bisa dihubungi (backend belum dinyalakan/jaringan putus)
      const msg = !err?.response
        ? 'Tidak dapat terhubung ke server. Pastikan backend sudah dinyalakan, lalu coba lagi.'
        : err.response.data?.message || 'Login gagal. Silakan coba lagi.';
      setPasswordError(msg);
    } finally {
      setLoading(false);
    }
  };

  // Tampilkan/sembunyikan kata sandi tanpa kehilangan fokus & posisi kursor
  const togglePassword = () => {
    const input = passwordRef.current;
    const start = input?.selectionStart;
    const end = input?.selectionEnd;
    setShowPassword((value) => !value);
    window.requestAnimationFrame(() => {
      if (!input || document.activeElement !== input || start == null) return;
      input.setSelectionRange(start, end);
    });
  };
  const toggleLabel = showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi';

  return (
    <div className="login-b">
      {/* ===== Sapaan (kiri di desktop, area foto di atas pada HP/tablet) ===== */}
      <section className="login-b-hero">
        <div className="flex items-center gap-3.5">
          <span className="login-b-logo">
            <img src={logoSsi} alt="Logo LPK Star Skills Innovations" className="h-full w-full object-contain" />
          </span>
          <p className="login-b-brand">
            Star Skills <span className="text-[#BF8E63] italic">Innovations</span>
          </p>
        </div>
        <h1 className="login-b-title">Halo, Admin!</h1>
        <p className="login-b-welcome">Selamat datang di Panel Admin CMS.</p>
        <p className="login-b-desc">
          Perbarui program, berita, artikel, galeri, dan testimoni alumni yang tampil di website resmi LPK Star Skills
          Innovations.
        </p>
      </section>

      {/* ===== Kartu menjulang (desktop) / sheet dari bawah (HP & tablet) ===== */}
      <main className="login-b-card">
        <span className="login-b-handle" aria-hidden="true" />
        <div className="login-b-inner">
          <h2 className="login-b-heading">Masuk Panel Admin</h2>
          <p className="login-b-sub">Gunakan akun admin yang terdaftar.</p>

          {isIdleLogout && (
            <div
              role="status"
              className="mt-5 rounded-2xl border border-[#E8C9A0] bg-[#FEF3C6] px-4 py-3 text-[13px] font-medium text-[#72480C]"
            >
              Anda keluar otomatis karena tidak aktif.
            </div>
          )}

          {isExpired && !isIdleLogout && (
            <div
              role="status"
              className="mt-5 rounded-2xl border border-[#E8C9A0] bg-[#FEF3C6] px-4 py-3 text-[13px] font-medium text-[#72480C]"
            >
              Sesi login admin sudah berakhir atau token tidak valid. Silakan masuk kembali.
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-10 flex flex-col gap-[18px]">
            <div>
              <label htmlFor="admin-email" className="block text-[14px] font-bold text-[#1B130D]">
                Email admin
              </label>
              <div className={`login-field mt-2 ${emailError ? 'is-invalid' : ''}`}>
                <Mail className="login-field-icon" />
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setEmailError('');
                  }}
                  onFocus={keepSubmitVisible}
                  placeholder="admin@lpkstarskills.id"
                  aria-invalid={emailError ? 'true' : undefined}
                  aria-describedby={emailError ? 'admin-email-error' : undefined}
                  className="login-input"
                />
              </div>
              {emailError && <FieldError id="admin-email-error">{emailError}</FieldError>}
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-[14px] font-bold text-[#1B130D]">
                Kata sandi
              </label>
              <div className={`login-field login-field-password mt-2 ${passwordError ? 'is-invalid' : ''}`}>
                <Lock className="login-field-icon" />
                <input
                  ref={passwordRef}
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setPasswordError('');
                  }}
                  onFocus={keepSubmitVisible}
                  placeholder="Masukkan kata sandi"
                  aria-invalid={passwordError ? 'true' : undefined}
                  aria-describedby={passwordError ? 'admin-password-error' : undefined}
                  className="login-input"
                />
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={togglePassword}
                  aria-label={toggleLabel}
                  aria-pressed={showPassword}
                  title={toggleLabel}
                  className={`login-eye ${showPassword ? 'is-on' : ''}`}
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
              {passwordError && <FieldError id="admin-password-error">{passwordError}</FieldError>}
            </div>

            <button
              ref={submitRef}
              type="submit"
              disabled={loading}
              aria-busy={loading ? 'true' : undefined}
              className="login-submit mt-[10px]"
            >
              {loading ? (
                <>
                  <span className="login-spinner" aria-hidden="true" />
                  Memeriksa…
                </>
              ) : (
                'Masuk'
              )}
            </button>
          </form>

          {/* Desktop: pemisah "KHUSUS ADMIN" + catatan */}
          <div className="login-b-divider" aria-hidden="true">
            <span>Khusus Admin</span>
          </div>
          <p className="login-b-note">
            Jangan bagikan kata sandi, dan keluar setelah selesai jika memakai komputer bersama.
          </p>
          {/* HP & tablet: catatan ringkas dengan ikon perisai */}
          <p className="login-b-note-mobile">
            <ShieldCheck weight="duotone" aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[#946436]" />
            <span>Khusus admin LPK. Jangan bagikan kata sandi, dan keluar setelah selesai jika memakai HP bersama.</span>
          </p>

          <Link to="/" className="login-b-back">
            <ArrowLeft className="h-4 w-4" />
            Kembali ke portal publik
          </Link>
        </div>
      </main>
    </div>
  );
}

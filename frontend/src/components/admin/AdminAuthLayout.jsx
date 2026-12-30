import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from '@phosphor-icons/react';
import { ArrowLeft, Eye, EyeOff, Info, Lock, Mail } from './DuoIcons';
import logoSsi from '../../assets/lpk/logo-ssi-mark.png';

/** Kerangka bersama halaman login, lupa kata sandi, dan kata sandi baru. */
export default function AdminAuthLayout({ heading, sub, backTo = '/', backLabel = 'Kembali ke portal publik', children }) {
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
          <h2 className="login-b-heading">{heading}</h2>
          <p className="login-b-sub">{sub}</p>

          {children}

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

          <Link to={backTo} className="login-b-back">
            <ArrowLeft className="h-4 w-4" />
            {backLabel}
          </Link>
        </div>
      </main>
    </div>
  );
}

export function AuthNotice({ children }) {
  return (
    <div
      role="status"
      className="mt-5 rounded-2xl border border-[#E8C9A0] bg-[#FEF3C6] px-4 py-3 text-[13px] font-medium text-[#72480C]"
    >
      {children}
    </div>
  );
}

// HP: saat field difokus (keyboard muncul), pastikan tombol kirim tetap terlihat
function keepSubmitVisible(event) {
  if (window.innerWidth >= 800) return;
  const submit = event.target.form?.querySelector('[type="submit"]');
  window.setTimeout(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    submit?.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
  }, 350);
}

function Field({ id, label, error, className = '', children }) {
  return (
    <div>
      <label htmlFor={id} className="block text-[14px] font-bold text-[#1B130D]">
        {label}
      </label>
      <div className={`login-field mt-2 ${className} ${error ? 'is-invalid' : ''}`}>{children}</div>
      {error && (
        <p id={`${id}-error`} role="alert" className="login-error mt-2 flex items-center gap-1.5">
          <Info className="h-4 w-4 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}

export function AuthEmailField({ value, onChange, error }) {
  return (
    <Field id="admin-email" label="Email admin" error={error}>
      <Mail className="login-field-icon" />
      <input
        id="admin-email"
        type="email"
        autoComplete="username"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={keepSubmitVisible}
        placeholder="Masukkan email admin"
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? 'admin-email-error' : undefined}
        className="login-input"
      />
    </Field>
  );
}

export function AuthPasswordField({ id, label, value, onChange, error, placeholder, autoComplete }) {
  const inputRef = useRef(null);
  const [visible, setVisible] = useState(false);
  const toggleLabel = visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi';

  // Kata sandi kembali tersembunyi setiap kali formulir dikirim
  useEffect(() => {
    const form = inputRef.current?.form;
    const hide = () => setVisible(false);
    form?.addEventListener('submit', hide);
    return () => form?.removeEventListener('submit', hide);
  }, []);

  // Tampilkan/sembunyikan kata sandi tanpa kehilangan fokus & posisi kursor
  const toggle = () => {
    const input = inputRef.current;
    const start = input?.selectionStart;
    const end = input?.selectionEnd;
    setVisible((current) => !current);
    window.requestAnimationFrame(() => {
      if (!input || document.activeElement !== input || start == null) return;
      input.setSelectionRange(start, end);
    });
  };

  return (
    <Field id={id} label={label} error={error} className="login-field-password">
      <Lock className="login-field-icon" />
      <input
        ref={inputRef}
        id={id}
        type={visible ? 'text' : 'password'}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={keepSubmitVisible}
        placeholder={placeholder}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className="login-input"
      />
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={toggle}
        aria-label={toggleLabel}
        aria-pressed={visible}
        title={toggleLabel}
        className={`login-eye ${visible ? 'is-on' : ''}`}
      >
        {visible ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
      </button>
    </Field>
  );
}

export function AuthSubmit({ loading, loadingLabel, children }) {
  return (
    <button type="submit" disabled={loading} aria-busy={loading ? 'true' : undefined} className="login-submit mt-[10px]">
      {loading ? (
        <>
          <span className="login-spinner" aria-hidden="true" />
          {loadingLabel}
        </>
      ) : (
        children
      )}
    </button>
  );
}

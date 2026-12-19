import { useEffect, useState } from 'react';
import { Eye, EyeOff, UserCog, X } from './DuoIcons';
import { updateAdminAccount } from '../../services/adminAuthService';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function PasswordInput({ id, label, value, onChange, placeholder, autoComplete }) {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-semibold text-ink">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          className="w-full rounded-xl border border-border bg-surface py-2.5 pr-11 pl-3.5 text-sm text-ink outline-none transition focus:border-primary"
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="absolute top-1/2 right-2 -translate-y-1/2 rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted"
          aria-label={visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}

/** Dialog edit akun admin (nama, email, kata sandi). Dirender hanya saat dibuka. */
export default function AdminAccountModal({ user, isApiMode, onClose, onSaved }) {
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [saving, onClose]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) return setError('Nama wajib diisi.');
    if (!EMAIL_PATTERN.test(trimmedEmail)) return setError('Format email tidak valid.');
    if (isApiMode) {
      if (!currentPassword) return setError('Masukkan kata sandi saat ini untuk menyimpan perubahan.');
      if (newPassword && newPassword.length < 8) return setError('Kata sandi baru minimal 8 karakter.');
      if (newPassword !== confirmPassword) return setError('Konfirmasi kata sandi baru tidak sama.');
    }

    setError('');
    setSaving(true);
    try {
      const updated = await updateAdminAccount({
        name: trimmedName,
        email: trimmedEmail,
        currentPassword,
        newPassword,
      });
      onSaved(updated, Boolean(newPassword));
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          (err?.response ? 'Gagal menyimpan perubahan.' : 'Tidak dapat terhubung ke server backend.')
      );
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-(--backdrop) p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-account-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border border-border bg-surface p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-warning-bg text-primary">
              <UserCog className="h-5 w-5" />
            </div>
            <div>
              <h3 id="admin-account-title" className="text-base font-bold text-ink">
                Edit akun admin
              </h3>
              <p className="text-xs text-ink-muted">Ubah nama, email, atau kata sandi.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg p-1 text-ink-muted hover:bg-surface-muted"
            aria-label="Tutup dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <label htmlFor="acc-name" className="mb-1.5 block text-xs font-semibold text-ink">
              Nama
            </label>
            <input
              id="acc-name"
              type="text"
              value={name}
              maxLength={150}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-primary"
            />
          </div>
          <div>
            <label htmlFor="acc-email" className="mb-1.5 block text-xs font-semibold text-ink">
              Email
            </label>
            <input
              id="acc-email"
              type="email"
              value={email}
              maxLength={150}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-primary"
            />
          </div>

          {isApiMode ? (
            <>
              <div className="border-t border-border pt-4">
                <p className="text-xs font-bold text-ink">Ganti kata sandi</p>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Kosongkan kalau tidak ingin mengganti kata sandi.
                </p>
              </div>
              <PasswordInput
                id="acc-new-password"
                label="Kata sandi baru"
                value={newPassword}
                onChange={setNewPassword}
                placeholder="Minimal 8 karakter"
                autoComplete="new-password"
              />
              <PasswordInput
                id="acc-confirm-password"
                label="Ulangi kata sandi baru"
                value={confirmPassword}
                onChange={setConfirmPassword}
                autoComplete="new-password"
              />
              <div className="rounded-xl bg-surface-muted p-3.5">
                <PasswordInput
                  id="acc-current-password"
                  label="Kata sandi saat ini (wajib)"
                  value={currentPassword}
                  onChange={setCurrentPassword}
                  placeholder="Untuk konfirmasi perubahan"
                  autoComplete="current-password"
                />
              </div>
            </>
          ) : (
            <p className="rounded-xl bg-surface-muted p-3.5 text-xs text-ink-muted">
              Mode demo: perubahan hanya tersimpan di browser ini. Masuk ke backend untuk
              mengganti kata sandi.
            </p>
          )}

          {error && (
            <p role="alert" className="rounded-xl bg-danger-bg px-3.5 py-2.5 text-xs font-medium text-danger">
              {error}
            </p>
          )}
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="btn-secondary rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving}
            className="btn-primary rounded-full px-5 py-2 text-xs font-semibold disabled:opacity-50"
          >
            {saving ? 'Menyimpan...' : 'Simpan perubahan'}
          </button>
        </div>
      </form>
    </div>
  );
}

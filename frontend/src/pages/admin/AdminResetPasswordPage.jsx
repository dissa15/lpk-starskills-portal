import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AdminAuthLayout, { AuthNotice, AuthPasswordField, AuthSubmit } from '../../components/admin/AdminAuthLayout';
import { authErrorMessage, resetPassword } from '../../services/adminAuthService';
import { clearAdminSession } from '../../services/adminSession';
import { usePageTitle } from '../../hooks/usePageTitle';

const readToken = () => new URLSearchParams(window.location.hash.slice(1)).get('token') || '';

export default function AdminResetPasswordPage() {
  usePageTitle('Kata Sandi Baru');
  const navigate = useNavigate();
  const [token] = useState(readToken);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmError, setConfirmError] = useState('');
  const [linkInvalid, setLinkInvalid] = useState(!token);
  const [loading, setLoading] = useState(false);

  // Token dihapus dari alamat agar tidak tertinggal di riwayat browser
  useEffect(() => {
    window.history.replaceState(window.history.state, '', window.location.pathname);
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (loading) return;
    const nextPasswordError = password.length < 8 ? 'Kata sandi minimal 8 karakter.' : '';
    const nextConfirmError = confirm === password ? '' : 'Kata sandi tidak sama.';
    setPasswordError(nextPasswordError);
    setConfirmError(nextConfirmError);
    if (nextPasswordError || nextConfirmError) return;

    setLoading(true);
    try {
      await resetPassword({ token, newPassword: password });
      clearAdminSession(); // sesi lama sudah ditolak server
      navigate('/admin/login?reset=1', { replace: true });
    } catch (err) {
      if (err?.response?.data?.code === 'RESET_LINK_INVALID') setLinkInvalid(true);
      else setConfirmError(authErrorMessage(err, 'Gagal mengganti kata sandi. Coba lagi.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminAuthLayout
      heading="Kata Sandi Baru"
      sub="Buat kata sandi baru, minimal 8 karakter."
      backTo="/admin/login"
      backLabel="Kembali ke halaman masuk"
    >
      {linkInvalid ? (
        <>
          <AuthNotice>Link ini tidak berlaku, sudah dipakai, atau sudah lewat 30 menit.</AuthNotice>
          <Link to="/admin/lupa-password" className="login-submit mt-6">
            Minta link baru
          </Link>
        </>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="mt-10 flex flex-col gap-[18px]">
          <AuthPasswordField
            id="new-password"
            label="Kata sandi baru"
            autoComplete="new-password"
            placeholder="Minimal 8 karakter"
            value={password}
            onChange={(value) => {
              setPassword(value);
              setPasswordError('');
            }}
            error={passwordError}
          />
          <AuthPasswordField
            id="confirm-password"
            label="Ulangi kata sandi baru"
            autoComplete="new-password"
            placeholder="Ketik sekali lagi"
            value={confirm}
            onChange={(value) => {
              setConfirm(value);
              setConfirmError('');
            }}
            error={confirmError}
          />
          <AuthSubmit loading={loading} loadingLabel="Menyimpan…">
            Simpan kata sandi
          </AuthSubmit>
        </form>
      )}
    </AdminAuthLayout>
  );
}

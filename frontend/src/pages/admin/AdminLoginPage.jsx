import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AdminAuthLayout, {
  AuthEmailField,
  AuthNotice,
  AuthPasswordField,
  AuthSubmit,
} from '../../components/admin/AdminAuthLayout';
import { authErrorMessage, loginAdmin } from '../../services/adminAuthService';
import { isRequired } from '../../utils/validation';
import { usePageTitle } from '../../hooks/usePageTitle';

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isExpired = searchParams.get('expired') === '1';
  const isIdleLogout = searchParams.get('reason') === 'idle';
  const isPasswordReset = searchParams.get('reset') === '1';
  usePageTitle('Masuk Admin');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  // Pesan di bawah field: validasi klien & pesan dari server tampil di tempat yang sama
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (loading) return; // cegah submit ganda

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
      setPasswordError(authErrorMessage(err, 'Login gagal. Silakan coba lagi.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminAuthLayout heading="Masuk Panel Admin" sub="Gunakan akun admin yang terdaftar.">
      {isPasswordReset && <AuthNotice>Kata sandi berhasil diganti. Silakan masuk dengan kata sandi baru.</AuthNotice>}
      {isIdleLogout && <AuthNotice>Anda keluar otomatis karena tidak aktif.</AuthNotice>}
      {isExpired && !isIdleLogout && (
        <AuthNotice>Sesi login admin sudah berakhir atau token tidak valid. Silakan masuk kembali.</AuthNotice>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-10 flex flex-col gap-[18px]">
        <AuthEmailField
          value={email}
          onChange={(value) => {
            setEmail(value);
            setEmailError('');
          }}
          error={emailError}
        />
        <div>
          <AuthPasswordField
            id="admin-password"
            label="Kata sandi"
            autoComplete="current-password"
            placeholder="Masukkan kata sandi"
            value={password}
            onChange={(value) => {
              setPassword(value);
              setPasswordError('');
            }}
            error={passwordError}
          />
          <Link to="/admin/lupa-password" className="login-forgot">
            Lupa kata sandi?
          </Link>
        </div>
        <AuthSubmit loading={loading} loadingLabel="Memeriksa…">
          Masuk
        </AuthSubmit>
      </form>
    </AdminAuthLayout>
  );
}

import { useState } from 'react';
import AdminAuthLayout, { AuthEmailField, AuthNotice, AuthSubmit } from '../../components/admin/AdminAuthLayout';
import { authErrorMessage, requestPasswordReset } from '../../services/adminAuthService';
import { isRequired } from '../../utils/validation';
import { usePageTitle } from '../../hooks/usePageTitle';

export default function AdminForgotPasswordPage() {
  usePageTitle('Lupa Kata Sandi');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (loading) return;
    if (!isRequired(email)) {
      setError('Email belum diisi.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await requestPasswordReset(email.trim());
      setSent(true);
    } catch (err) {
      setError(authErrorMessage(err, 'Permintaan gagal dikirim. Coba lagi.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminAuthLayout
      heading="Lupa Kata Sandi"
      sub="Kami kirim link untuk membuat kata sandi baru."
      backTo="/admin/login"
      backLabel="Kembali ke halaman masuk"
    >
      {sent ? (
        <AuthNotice>
          Jika <strong>{email.trim()}</strong> terdaftar sebagai admin, link sudah dikirim ke email itu. Link berlaku 30
          menit. Belum masuk? Periksa folder Spam, atau minta lagi setelah 2 menit.
        </AuthNotice>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="mt-10 flex flex-col gap-[18px]">
          <AuthEmailField
            value={email}
            onChange={(value) => {
              setEmail(value);
              setError('');
            }}
            error={error}
          />
          <AuthSubmit loading={loading} loadingLabel="Mengirim…">
            Kirim link
          </AuthSubmit>
        </form>
      )}
    </AdminAuthLayout>
  );
}

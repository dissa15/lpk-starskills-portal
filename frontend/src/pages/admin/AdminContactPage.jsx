import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { getContactSettings, saveContactSettings } from '../../services/adminContactService';
import AdminErrorState from '../../components/admin/AdminErrorState';
import { formatDateTimeId } from '../../utils/formatters';
import { isRequired, isValidExternalUrl } from '../../utils/validation';

export default function AdminContactPage() {
  const { showToast } = useOutletContext();
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    getContactSettings()
      .then((res) => {
        if (active) {
          setForm(res.data);
          setLoadError('');
        }
      })
      .catch((err) => {
        if (active) {
          setLoadError(err?.response?.data?.message || 'Gagal memuat kontak & sosmed.');
          showToast('Gagal memuat kontak & sosmed.', 'error');
        }
      });
    return () => {
      active = false;
    };
  }, [showToast, reloadKey]);

  if (loadError && !form) {
    return (
      <AdminErrorState
        message={loadError}
        onRetry={() => {
          setLoadError('');
          setReloadKey((k) => k + 1);
        }}
      />
    );
  }

  if (!form) {
    return <div className="h-80 animate-pulse rounded-2xl border border-border bg-surface" />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    const next = {};
    if (!isRequired(form.company_name)) next.company_name = 'Nama lembaga wajib diisi.';
    if (!isRequired(form.whatsapp_number)) next.whatsapp_number = 'Nomor WhatsApp wajib diisi.';
    if (!isRequired(form.company_address)) next.company_address = 'Alamat lengkap wajib diisi.';
    if (!isValidExternalUrl(form.instagram_url, { allowEmpty: true })) {
      next.instagram_url = 'Masukkan tautan Instagram valid diawali https://.';
    }
    const telegram = String(form.telegram_bot_username || '').trim();
    const telegramName = telegram.replace(/^https?:\/\/(www\.)?(t|telegram)\.me\//i, '').replace(/^@/, '').split(/[/?#]/)[0];
    if (telegram && !/^[A-Za-z0-9_]{2,29}bot$/i.test(telegramName)) {
      next.telegram_bot_username =
        'Username bot Telegram selalu berakhiran "bot" (mis. @sika_lpk_bot). Lihat username bot di @BotFather.';
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);
    try {
      const res = await saveContactSettings(form);
      setForm(res.data);
      showToast('Pengaturan kontak & sosmed berhasil disimpan.');
    } catch {
      showToast('Gagal menyimpan kontak & sosmed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="grid items-start gap-6 lg:grid-cols-12">
      <section className="rounded-2xl border border-border bg-surface p-6 shadow-[0_2px_10px_rgba(27,19,13,0.03)] lg:col-span-8">
        <h2 className="text-base font-bold text-ink">Informasi kontak & media sosial</h2>
        <div className="mt-5 space-y-4">
          <div>
            <label htmlFor="c-name" className="block text-xs font-semibold text-ink">
              Nama LPK
            </label>
            <input
              id="c-name"
              type="text"
              value={form.company_name}
              onChange={(e) => setForm((p) => ({ ...p, company_name: e.target.value }))}
              className="mt-1.5 w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink outline-none focus:border-primary"
            />
            {errors.company_name && (
              <p className="mt-1 text-xs text-danger">{errors.company_name}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="c-wa" className="block text-xs font-semibold text-ink">
                Nomor WhatsApp Resmi (62...)
              </label>
              <input
                id="c-wa"
                type="text"
                value={form.whatsapp_number}
                onChange={(e) => setForm((p) => ({ ...p, whatsapp_number: e.target.value }))}
                className="mt-1.5 w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink outline-none focus:border-primary"
              />
              {errors.whatsapp_number && (
                <p className="mt-1 text-xs text-danger">{errors.whatsapp_number}</p>
              )}
            </div>

            <div>
              <label htmlFor="c-email" className="block text-xs font-semibold text-ink">
                Email Resmi
              </label>
              <input
                id="c-email"
                type="email"
                value={form.company_email}
                onChange={(e) => setForm((p) => ({ ...p, company_email: e.target.value }))}
                className="mt-1.5 w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink outline-none focus:border-primary"
              />
            </div>
          </div>

          <div>
            <label htmlFor="c-address" className="block text-xs font-semibold text-ink">
              Alamat Lengkap
            </label>
            <textarea
              id="c-address"
              rows={3}
              value={form.company_address}
              onChange={(e) => setForm((p) => ({ ...p, company_address: e.target.value }))}
              className="mt-1.5 w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink outline-none focus:border-primary"
            />
            {errors.company_address && (
              <p className="mt-1 text-xs text-danger">{errors.company_address}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="c-ig" className="block text-xs font-semibold text-ink">
                Tautan Instagram
              </label>
              <input
                id="c-ig"
                type="url"
                value={form.instagram_url}
                onChange={(e) => setForm((p) => ({ ...p, instagram_url: e.target.value }))}
                className="mt-1.5 w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink outline-none focus:border-primary"
              />
              {errors.instagram_url && (
                <p className="mt-1 text-xs text-danger">{errors.instagram_url}</p>
              )}
            </div>
            <div>
              <label htmlFor="c-hours" className="block text-xs font-semibold text-ink">
                Jam Operasional
              </label>
              <input
                id="c-hours"
                type="text"
                value={form.operational_hours}
                onChange={(e) => setForm((p) => ({ ...p, operational_hours: e.target.value }))}
                className="mt-1.5 w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink outline-none focus:border-primary"
              />
            </div>
          </div>

          <div>
            <label htmlFor="c-telegram" className="block text-xs font-semibold text-ink">
              Username Bot Telegram SIKA
            </label>
            <input
              id="c-telegram"
              type="text"
              placeholder="@nama_bot atau https://t.me/nama_bot"
              value={form.telegram_bot_username || ''}
              onChange={(e) => setForm((p) => ({ ...p, telegram_bot_username: e.target.value }))}
              aria-describedby="c-telegram-help"
              className="mt-1.5 w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink outline-none focus:border-primary"
            />
            <p id="c-telegram-help" className="mt-1 text-xs text-ink-muted">
              Username bot dari @BotFather (selalu berakhiran &quot;bot&quot;). Tombol Telegram di website membuka bot
              ini. Kosongkan untuk menyembunyikan tombolnya.
            </p>
            {errors.telegram_bot_username && (
              <p className="mt-1 text-xs text-danger">{errors.telegram_bot_username}</p>
            )}
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-5 shadow-[0_2px_10px_rgba(27,19,13,0.03)] lg:col-span-4">
        <h2 className="text-base font-bold text-ink">Simpan</h2>
        <div className="mt-3 flex items-center justify-between text-xs">
          <span className="text-ink-muted">Terakhir diperbarui</span>
          <span className="font-semibold text-ink">{formatDateTimeId(form.updated_at)}</span>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="btn-primary mt-4 w-full rounded-full py-2.5 text-xs font-semibold disabled:opacity-60"
        >
          {saving ? 'Menyimpan...' : 'Simpan perubahan'}
        </button>
      </section>
    </form>
  );
}

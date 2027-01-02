/** Info situs (nama, WhatsApp, alamat, email) dari pengaturan admin, dipakai layout desktop & mobile. */
export function getSiteInfo(settings = {}) {
  const siteName = settings.company_name || settings.site_name || 'LPK Star Skills Innovations';
  const cleanSiteName = siteName.replace(/^LPK\s+/i, '');
  const whatsappNumber = settings.whatsapp_number || '6285551500993';
  const cleanWa = String(whatsappNumber).replace(/[^\d]/g, '');
  const waUrl = `https://wa.me/${cleanWa}?text=${encodeURIComponent(
    'Halo Admin LPK Star Skills Innovations, saya ingin bertanya seputar pelatihan.'
  )}`;
  // Bot Telegram SIKA: admin boleh mengisi username (@nama_bot) atau tautan t.me lengkap
  const telegramRaw = String(settings.telegram_bot_username || '').trim();
  const telegramName = telegramRaw.replace(/^https?:\/\/(www\.)?(t|telegram)\.me\//i, '').replace(/^@/, '').split(/[/?#]/)[0];
  // Username bot Telegram wajib berakhiran "bot"; selain itu (mis. akun pribadi) tombol tidak ditampilkan
  const telegramUrl = /^[A-Za-z0-9_]{2,29}bot$/i.test(telegramName) ? `https://t.me/${telegramName}` : '';
  return {
    CURRENT_YEAR: new Date().getFullYear(),
    telegramUrl,
    siteName,
    cleanSiteName,
    whatsappNumber,
    cleanWa,
    waUrl,
    address:
      settings.company_address ||
      'Gedung LPK Star Skills Innovations, Berbek, Kec. Waru, Kabupaten Sidoarjo, Jawa Timur',
    email: settings.company_email || 'LPKSSIHebat@gmail.com',
    // Jam operasional dari Admin > Kontak (tidak ditampilkan bila kosong)
    operationalHours: String(settings.operational_hours || '').trim(),
    // Dari Admin > Kontak; hanya tautan https yang dipakai
    instagramUrl: /^https:\/\/\S+$/.test(String(settings.instagram_url || '').trim())
      ? String(settings.instagram_url).trim()
      : 'https://instagram.com/starskillsinnovation',
  };
}

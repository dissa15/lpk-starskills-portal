/**
 * Pembatas percobaan login (tanpa paket tambahan, disimpan di memori server).
 * - Maks. 5 kali gagal per kombinasi IP + email dalam 15 menit.
 * - Maks. 20 kali gagal per IP dalam 15 menit (menebak banyak email sekaligus).
 * Sengaja tidak memblokir per email saja, agar orang lain tidak bisa mengunci akun admin asli.
 * Catatan: data hilang saat server di-restart; di balik proxy/hosting, aktifkan app.set('trust proxy', ...).
 */
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILS_PER_ACCOUNT = 5;
const MAX_FAILS_PER_IP = 20;

const failures = new Map(); // key -> { count, firstAt }

const ipOf = (req) => req.ip || req.socket?.remoteAddress || 'unknown';
const accountKey = (req, email) => `acct:${ipOf(req)}:${String(email || '').trim().toLowerCase()}`;
const ipKey = (req) => `ip:${ipOf(req)}`;

function activeEntry(key, now) {
  const entry = failures.get(key);
  if (!entry) return null;
  if (now - entry.firstAt > WINDOW_MS) {
    failures.delete(key);
    return null;
  }
  return entry;
}

/** Detik sampai boleh mencoba lagi; 0 bila tidak sedang diblokir. */
function retryAfterSeconds(req, email) {
  const now = Date.now();
  const blocked = [
    [activeEntry(accountKey(req, email), now), MAX_FAILS_PER_ACCOUNT],
    [activeEntry(ipKey(req), now), MAX_FAILS_PER_IP],
  ].filter(([entry, max]) => entry && entry.count >= max);
  if (!blocked.length) return 0;
  const until = Math.max(...blocked.map(([entry]) => entry.firstAt + WINDOW_MS));
  return Math.max(1, Math.ceil((until - now) / 1000));
}

function recordLoginFailure(req, email) {
  const now = Date.now();
  for (const key of [accountKey(req, email), ipKey(req)]) {
    const entry = activeEntry(key, now);
    if (entry) entry.count += 1;
    else failures.set(key, { count: 1, firstAt: now });
  }
}

function resetLoginFailures(req, email) {
  failures.delete(accountKey(req, email));
}

/** Middleware: tolak dengan 429 bila terlalu banyak percobaan gagal. */
function loginRateLimit(req, res, next) {
  const wait = retryAfterSeconds(req, req.body?.email);
  if (!wait) return next();
  res.set('Retry-After', String(wait));
  return res.status(429).json({
    status: 'error',
    message: `Terlalu banyak percobaan login yang gagal. Coba lagi dalam ${Math.ceil(wait / 60)} menit.`,
  });
}

// Bersihkan catatan lama tiap 10 menit (tidak menahan proses tetap hidup)
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of failures) if (now - entry.firstAt > WINDOW_MS) failures.delete(key);
}, 10 * 60 * 1000).unref();

module.exports = { loginRateLimit, recordLoginFailure, resetLoginFailures };

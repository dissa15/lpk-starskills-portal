/**
 * Pembatas jumlah permintaan per IP (tanpa paket tambahan, disimpan di memori server) —
 * mekanisme yang sama dengan pembatas login (loginRateLimit.js).
 * Setiap aturan punya jendela waktu & batas sendiri; permintaan ditolak (429) bila salah satu
 * aturan sudah penuh. Data hilang saat server di-restart; di balik proxy/hosting aktifkan
 * app.set('trust proxy', ...) agar IP pengunjung terbaca benar.
 */
const ipOf = (req) => req.ip || req.socket?.remoteAddress || 'unknown';

/**
 * @param {object} opts
 * @param {string} opts.name   awalan kunci (mis. 'chat')
 * @param {{ windowMs: number, max: number, message: (waitSeconds: number) => string }[]} opts.rules
 */
function createRequestRateLimit({ name, rules }) {
  const hits = new Map(); // `${name}:${ruleIndex}:${ip}` -> { count, firstAt }

  const entryFor = (key, windowMs, now) => {
    const entry = hits.get(key);
    if (entry && now - entry.firstAt <= windowMs) return entry;
    const fresh = { count: 0, firstAt: now };
    hits.set(key, fresh);
    return fresh;
  };

  // Bersihkan catatan kedaluwarsa tiap 10 menit (tidak menahan proses tetap hidup)
  const longestWindow = Math.max(...rules.map((rule) => rule.windowMs));
  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits) if (now - entry.firstAt > longestWindow) hits.delete(key);
  }, 10 * 60 * 1000).unref();

  return function requestRateLimit(req, res, next) {
    const now = Date.now();
    const ip = ipOf(req);
    const entries = rules.map((rule, index) => ({ rule, entry: entryFor(`${name}:${index}:${ip}`, rule.windowMs, now) }));

    const blocked = entries.find(({ rule, entry }) => entry.count >= rule.max);
    if (blocked) {
      const wait = Math.max(1, Math.ceil((blocked.entry.firstAt + blocked.rule.windowMs - now) / 1000));
      res.set('Retry-After', String(wait));
      return res.status(429).json({
        status: 'error',
        code: 'RATE_LIMITED',
        message: blocked.rule.message(wait),
      });
    }

    entries.forEach(({ entry }) => {
      entry.count += 1;
    });
    return next();
  };
}

module.exports = { createRequestRateLimit };

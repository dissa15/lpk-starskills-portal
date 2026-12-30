const nodemailer = require('nodemailer');

/**
 * Pengiriman email lewat SMTP (akun email hosting). Pengaturan di .env: SMTP_HOST, SMTP_PORT,
 * SMTP_USER, SMTP_PASS, MAIL_FROM_NAME.
 */
const isMailConfigured = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

let transporter = null;
function getTransporter() {
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT) || 465;
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465, // 465 = langsung terenkripsi; port lain (587) wajib naik ke TLS
      requireTLS: port !== 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      connectionTimeout: 15000,
      greetingTimeout: 15000,
      socketTimeout: 30000,
    });
  }
  return transporter;
}

function sendMail({ to, subject, text, html }) {
  return getTransporter().sendMail({
    from: { name: process.env.MAIL_FROM_NAME || 'LPK Star Skills Innovations', address: process.env.SMTP_USER },
    to,
    subject,
    text,
    html,
  });
}

module.exports = { isMailConfigured, sendMail };

import { useEffect, useRef, useState } from 'react';
import { useHeroVisible } from '../../hooks/useHeroVisible';
import { ChatCircleDots, X } from '@phosphor-icons/react';
import logoSika from '../../assets/lpk/logo-sika.png';
import logoTelegram from '../../assets/lpk/logo-telegram.png';
import logoWa from '../../assets/lpk/logo-wa.png';
import { VERSION_SWITCH_EVENT } from '../../utils/versionSwitch';

/**
 * Tombol kontak gabungan (speed dial): satu tombol utama membuka Telegram, WhatsApp, dan chatbot.
 * variant "mobile": di atas navbar bawah, disembunyikan selama hero beranda masih terlihat.
 * variant "desktop": kanan bawah, selalu terlihat.
 */
export default function ContactFab({ variant = 'desktop', whatsappUrl, telegramUrl = '', onOpenChat }) {
  const [open, setOpen] = useState(false);
  const mainRef = useRef(null);
  const mobile = variant === 'mobile';
  // Mobile: tersembunyi selama hero terlihat (observer bersama dengan tombol Daftar di header HP)
  const hidden = useHeroVisible(mobile);

  // Kembali ke hero → menu ikut tertutup (penyesuaian state saat render, tanpa effect)
  const [wasHidden, setWasHidden] = useState(hidden);
  if (wasHidden !== hidden) {
    setWasHidden(hidden);
    if (hidden) setOpen(false);
  }

  // Tutup sebelum versi mobile/desktop berganti (seperti popup lain)
  useEffect(() => {
    const close = () => setOpen(false);
    window.addEventListener(VERSION_SWITCH_EVENT, close);
    return () => window.removeEventListener(VERSION_SWITCH_EVENT, close);
  }, []);

  // Esc menutup menu dan mengembalikan fokus ke tombol utama
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        mainRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  // Dari atas ke bawah: Telegram, WhatsApp, Chatbot (chatbot paling dekat tombol utama)
  const actions = [
    // Logo asli seperti tombol melayang sebelumnya
    telegramUrl && { key: 'telegram', label: 'Telegram', href: telegramUrl, logo: logoTelegram },
    { key: 'whatsapp', label: 'WhatsApp', href: whatsappUrl, logo: logoWa },
    { key: 'chatbot', label: 'Tanya Chatbot', logo: logoSika, onClick: onOpenChat },
  ].filter(Boolean);

  return (
    <>
      {/* Latar: klik di luar menutup menu */}
      <div
        aria-hidden="true"
        onClick={() => setOpen(false)}
        className={`cfab-backdrop ${mobile ? 'is-mobile' : 'is-desktop'} ${open ? 'is-open' : ''}`}
      />
      <div
        data-vt="chat"
        className={`cfab ${mobile ? 'cfab-mobile' : 'cfab-desktop'} ${open ? 'is-open' : ''} ${hidden ? 'is-hidden' : ''}`}
        inert={hidden}
      >
        <ul className="cfab-list" aria-label="Pilihan kontak" aria-hidden={!open}>
          {actions.map((action, idx) => {
            // Stagger 40ms dimulai dari yang terdekat tombol utama
            const delay = `${(actions.length - 1 - idx) * 40}ms`;
            const content = (
              <>
                <span className="cfab-label">{action.label}</span>
                <span className="cfab-child-icon">
                  <img src={action.logo} alt="" className="h-full w-full object-cover" />
                </span>
              </>
            );
            return (
              <li key={action.key} className="cfab-item" style={{ '--cfab-delay': delay }}>
                {action.href ? (
                  <a
                    href={action.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    tabIndex={open ? 0 : -1}
                    aria-label={`Hubungi lewat ${action.label}`}
                    className="cfab-child"
                    onClick={() => setOpen(false)}
                  >
                    {content}
                  </a>
                ) : (
                  <button
                    type="button"
                    tabIndex={open ? 0 : -1}
                    aria-label={action.label}
                    className="cfab-child"
                    onClick={() => {
                      setOpen(false);
                      action.onClick?.();
                    }}
                  >
                    {content}
                  </button>
                )}
              </li>
            );
          })}
        </ul>

        <button
          ref={mainRef}
          type="button"
          className="cfab-main"
          aria-label={open ? 'Tutup menu kontak' : 'Buka menu kontak'}
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          <ChatCircleDots weight="fill" className="cfab-main-icon cfab-icon-chat" aria-hidden="true" />
          <X weight="bold" className="cfab-main-icon cfab-icon-close" aria-hidden="true" />
        </button>
      </div>
    </>
  );
}

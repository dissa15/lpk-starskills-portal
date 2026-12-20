import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { X, Send, ExternalLink, Sparkles } from 'lucide-react';
import { chatApi } from '../api/portalApi';
import logoSika from '../assets/lpk/logo-sika.png';
import ContactFab from './public/ContactFab';

const DEFAULT_LPK_WHATSAPP = '6285551500993';
const WA_ACTIONS = new Set(['handoff_whatsapp', 'handoff_admin', 'show_contact_whatsapp']);
const QUIZ_ACTIONS = new Set(['open_recommendation', 'redirect_quiz']);
const MAX_MESSAGE_LENGTH = 500; // sama dengan batas di backend

function buildDefaultWaUrl(whatsappNumber) {
  const cleanWa =
    String(whatsappNumber || DEFAULT_LPK_WHATSAPP).replace(/[^\d]/g, '') ||
    DEFAULT_LPK_WHATSAPP;
  return `https://wa.me/${cleanWa}?text=${encodeURIComponent(
    'Halo Admin LPK Star Skills Innovations, saya ingin bertanya lebih lanjut.'
  )}`;
}

function normalizeHistoryItem(item, defaultWaUrl) {
  const action = item.action || null;
  const hasWa = Boolean(item.whatsapp_url) || WA_ACTIONS.has(action);
  return {
    ...item,
    action,
    whatsapp_url: hasWa ? item.whatsapp_url || defaultWaUrl : null,
  };
}

const LINK_OR_ROUTE_REGEX = /(https?:\/\/[^\s<]+|\/rekomendasi(?:-jurusan)?(?=$|[\s.,!?)?]))/g;

function renderMessageWithLinks(text, isUser, onNavigate) {
  if (!text) return null;
  const parts = String(text).split(LINK_OR_ROUTE_REGEX);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (/^https?:\/\//i.test(part)) {
      return (
        <a
          key={`${idx}-${part}`}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className={`underline break-all ${
            isUser ? 'text-amber-100 hover:text-white' : 'text-primary hover:text-primary-dark'
          }`}
        >
          {part}
        </a>
      );
    }
    if (/^\/rekomendasi(?:-jurusan)?$/i.test(part)) {
      return (
        <Link
          key={`${idx}-${part}`}
          to={part}
          onClick={onNavigate}
          className={`font-semibold underline ${
            isUser ? 'text-amber-100 hover:text-white' : 'text-primary hover:text-primary-dark'
          }`}
        >
          {part}
        </Link>
      );
    }
    return part;
  });
}

const QUICK_PROMPTS = [
  'Program pelatihan apa saja yang buka?',
  'Bagaimana syarat & cara daftarnya?',
  'Di mana alamat LPK Star Skills?',
];

function getOrCreateVisitorKey() {
  const existing = localStorage.getItem('sika_visitor_key');
  if (existing) return existing;
  const generated =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? `visitor-${crypto.randomUUID().slice(0, 8)}`
      : `visitor-${Date.now()}`;
  localStorage.setItem('sika_visitor_key', generated);
  return generated;
}

// variant "mobile" | "desktop": posisi tombol kontak & panel chat mengikuti versi tampilan.
// telegramUrl: tautan t.me bot Telegram SIKA (dari Admin > Kontak); pilihan Telegram disembunyikan bila kosong
export default function SikaChatWidget({ whatsappNumber = DEFAULT_LPK_WHATSAPP, telegramUrl = '', variant = 'desktop' }) {
  const mobile = variant === 'mobile';
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState(
    () => localStorage.getItem('sika_session_id') || null
  );
  const [visitorKey] = useState(() => getOrCreateVisitorKey());
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      sender_type: 'bot',
      message_text:
        'Halo! Saya SIKA, asisten virtual LPK Star Skills Innovations. Ada informasi program pelatihan atau pendaftaran yang bisa saya bantu?',
      action: null,
      whatsapp_url: null,
    },
  ]);

  const messagesEndRef = useRef(null);
  const defaultWaUrl = buildDefaultWaUrl(whatsappNumber);

  useEffect(() => {
    if (sessionId) {
      chatApi
        .getHistory(sessionId)
        .then((res) => {
          if (res.data?.data?.length > 0) {
            setMessages(
              res.data.data.map((item) => normalizeHistoryItem(item, defaultWaUrl))
            );
          }
        })
        .catch(() => {
          localStorage.removeItem('sika_session_id');
          setSessionId(null);
        });
    }
  }, [sessionId, defaultWaUrl]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  async function handleSend(textToSend) {
    const cleanText = (textToSend ?? input).trim().slice(0, MAX_MESSAGE_LENGTH);
    if (!cleanText || isLoading) return;

    setMessages((prev) => [
      ...prev,
      { id: `user-${Date.now()}`, sender_type: 'user', message_text: cleanText },
    ]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await chatApi.sendMessage(
        {
          session_id: sessionId,
          visitor_key: visitorKey,
          message: cleanText,
        },
        { timeout: 28000 }
      );

      const data = response.data?.data || {};
      if (data.session_id && data.session_id !== sessionId) {
        setSessionId(data.session_id);
        localStorage.setItem('sika_session_id', data.session_id);
      }

      const action = data.action || null;
      const needsWa = Boolean(data.whatsapp_url) || WA_ACTIONS.has(action);

      setMessages((prev) => [
        ...prev,
        {
          id: `bot-${Date.now()}`,
          sender_type: 'bot',
          message_text:
            data.reply ||
            'Terima kasih telah menghubungi SIKA. Ada yang bisa saya bantu?',
          action,
          whatsapp_url: needsWa ? data.whatsapp_url || defaultWaUrl : null,
        },
      ]);
    } catch (err) {
      // Penolakan dari server (terlalu banyak pesan / pesan tidak valid) ditampilkan apa adanya
      // sebagai balasan SIKA; gangguan lain memakai pesan cadangan.
      const status = err?.response?.status;
      const serverMessage = err?.response?.data?.message;
      const isRejected = (status === 429 || status === 400) && typeof serverMessage === 'string';
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender_type: 'bot',
          message_text: isRejected
            ? serverMessage
            : 'Maaf, layanan chatbot AI sedang sibuk. Anda dapat langsung bertanya ke admin kami melalui WhatsApp.',
          action: 'handoff_whatsapp',
          whatsapp_url: status === 400 ? null : defaultWaUrl,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <>
      {isOpen && (
        <div
          role="dialog"
          aria-label="Chat dengan SIKA"
          className={`fixed z-50 flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl ${
            mobile
              ? 'right-4 bottom-[calc(144px+env(safe-area-inset-bottom))] h-[min(470px,calc(100dvh-170px))] w-[min(340px,calc(100vw-32px))]'
              : 'right-6 bottom-[92px] h-[min(470px,calc(100vh-120px))] w-[380px]'
          }`}
        >
          <div className="flex items-center justify-between bg-espresso px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <img
                src={logoSika}
                alt="Logo SIKA"
                className="h-9 w-9 shrink-0 rounded-full object-cover shadow-xs"
              />
              <div>
                <h3 className="text-sm font-bold leading-tight">SIKA Virtual Assistant</h3>
                <p className="text-xs text-[#BF8E63]">LPK Star Skills Innovations</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="rounded-lg p-1 text-stone-300 hover:bg-white/10 hover:text-white"
              aria-label="Tutup chat"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto bg-cream p-4 text-sm">
            {messages.map((msg) => {
              const showQuizCta = QUIZ_ACTIONS.has(msg.action);
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.sender_type === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[82%] whitespace-pre-line break-words rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                      msg.sender_type === 'user'
                        ? 'rounded-br-sm bg-primary text-white'
                        : 'rounded-bl-sm border border-stone-200 bg-white text-stone-700 shadow-xs'
                    }`}
                  >
                    {renderMessageWithLinks(msg.message_text, msg.sender_type === 'user', () =>
                      setIsOpen(false)
                    )}
                  </div>

                  {showQuizCta && (
                    <Link
                      to="/rekomendasi"
                      onClick={() => setIsOpen(false)}
                      className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-primary-dark"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Buka Kuis Rekomendasi
                    </Link>
                  )}

                  {msg.whatsapp_url && (
                    <a
                      href={msg.whatsapp_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700"
                    >
                      Tanya Admin via WhatsApp
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              );
            })}

            {isLoading && (
              <div className="inline-block rounded-2xl border border-stone-200 bg-white px-3.5 py-2 text-xs text-stone-500">
                SIKA sedang mengetik...
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Pemberitahuan privasi singkat */}
          <p className="border-t border-stone-100 bg-stone-50 px-3 py-1.5 text-[11px] leading-snug text-stone-600">
            Percakapan diproses AI dan disimpan untuk meningkatkan layanan. Jangan kirim data pribadi seperti NIK
            atau kata sandi.
          </p>

          {messages.length <= 2 && (
            <div className="flex gap-1.5 overflow-x-auto border-t border-stone-100 bg-white px-3 py-2">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => handleSend(prompt)}
                  className="shrink-0 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs text-primary hover:bg-amber-100"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="border-t border-stone-200 bg-white px-3 pt-3 pb-2"
          >
            <div className="flex items-center gap-2">
              <input
                type="text"
                maxLength={MAX_MESSAGE_LENGTH}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Tanya seputar LPK Star Skills..."
                aria-label="Tulis pesan untuk SIKA"
                aria-describedby="sika-char-count"
                className="flex-1 rounded-full border border-stone-300 px-3.5 py-2 text-sm focus:border-primary focus:outline-none"
              />
              <button
                type="submit"
                disabled={isLoading || !input.trim()}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-white hover:bg-primary-dark disabled:opacity-50"
                aria-label="Kirim pesan"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
            {/* Penghitung karakter (batas sama dengan server) */}
            <p
              id="sika-char-count"
              className={`mt-1 pr-12 text-right text-[11px] tabular-nums ${
                input.length >= MAX_MESSAGE_LENGTH
                  ? 'font-semibold text-red-700'
                  : input.length >= MAX_MESSAGE_LENGTH - 50
                    ? 'text-amber-700'
                    : 'text-stone-500'
              }`}
            >
              {input.length}/{MAX_MESSAGE_LENGTH} karakter
            </p>
          </form>
        </div>
      )}

      {/* Tombol kontak gabungan: Telegram, WhatsApp, Tanya Chatbot */}
      <ContactFab
        variant={variant}
        whatsappUrl={defaultWaUrl}
        telegramUrl={telegramUrl}
        onOpenChat={() => setIsOpen(true)}
      />
    </>
  );
}

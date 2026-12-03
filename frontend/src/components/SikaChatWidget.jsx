import { useState, useEffect, useRef } from 'react';
import { MessageCircle, X, Send, ExternalLink, Bot, ArrowUp } from 'lucide-react';
import { chatApi } from '../api/portalApi';

const QUICK_PROMPTS = [
  'Program pelatihan apa saja yang buka?',
  'Bagaimana syarat & cara daftarnya?',
  'Di mana alamat LPK Star Skills?',
];

export default function SikaChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState(() => localStorage.getItem('sika_session_id') || null);
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      sender_type: 'bot',
      message_text:
        'Halo! Saya SIKA, asisten virtual LPK Star Skills Innovations. Ada informasi program pelatihan atau pendaftaran yang bisa saya bantu?',
      whatsapp_url: null,
    },
  ]);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (sessionId) {
      chatApi
        .getHistory(sessionId)
        .then((res) => {
          if (res.data?.data?.length > 0) {
            setMessages(res.data.data);
          }
        })
        .catch(() => {
          localStorage.removeItem('sika_session_id');
          setSessionId(null);
        });
    }
  }, [sessionId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  async function handleSend(textToSend) {
    const cleanText = (textToSend ?? input).trim();
    if (!cleanText || isLoading) return;

    setMessages((prev) => [
      ...prev,
      { id: `user-${Date.now()}`, sender_type: 'user', message_text: cleanText },
    ]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await chatApi.sendMessage({
        session_id: sessionId,
        message: cleanText,
      });

      const data = response.data?.data;
      if (data?.session_id && data.session_id !== sessionId) {
        setSessionId(data.session_id);
        localStorage.setItem('sika_session_id', data.session_id);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `bot-${Date.now()}`,
          sender_type: 'bot',
          message_text: data.reply,
          whatsapp_url: data.whatsapp_url || null,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender_type: 'bot',
          message_text: 'Maaf, server sedang sibuk. Silakan coba beberapa saat lagi.',
          whatsapp_url: null,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="fixed right-5 bottom-5 z-50 flex flex-col items-end gap-2.5">
      {isOpen && (
        <div className="mb-1 flex h-[470px] w-[340px] flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl sm:w-[380px]">
          <div className="flex items-center justify-between bg-primary px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold leading-tight">SIKA Virtual Assistant</h3>
                <p className="text-xs text-amber-100">LPK Star Skills Innovations</p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="rounded-lg p-1 text-amber-100 hover:bg-white/10 hover:text-white"
              aria-label="Tutup chat"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto bg-cream p-4 text-sm">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.sender_type === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                    msg.sender_type === 'user'
                      ? 'rounded-br-sm bg-primary text-white'
                      : 'rounded-bl-sm border border-stone-200 bg-white text-stone-700 shadow-xs'
                  }`}
                >
                  {msg.message_text}
                </div>

                {msg.whatsapp_url && (
                  <a
                    href={msg.whatsapp_url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700"
                  >
                    Lanjut ke WhatsApp Admin
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            ))}

            {isLoading && (
              <div className="inline-block rounded-2xl border border-stone-200 bg-white px-3.5 py-2 text-xs text-stone-500">
                SIKA sedang mengetik...
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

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
            className="flex items-center gap-2 border-t border-stone-200 bg-white p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Tanya seputar LPK Star Skills..."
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
          </form>
        </div>
      )}

      {/* Tombol Scroll to Top (sesuai desain lingkaran oranye-perunggu) */}
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className="flex h-10 w-10 items-center justify-center rounded-full bg-gold text-white shadow-md transition hover:bg-primary"
        aria-label="Kembali ke atas"
      >
        <ArrowUp className="h-4 w-4" />
      </button>

      {/* Tombol Chat SIKA */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-emerald-700"
      >
        <MessageCircle className="h-5 w-5" />
        <span>Tanya SIKA</span>
      </button>
    </div>
  );
}
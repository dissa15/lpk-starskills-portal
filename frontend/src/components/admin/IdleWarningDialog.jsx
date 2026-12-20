import { useEffect, useRef } from 'react';

/** Peringatan 1 menit sebelum keluar otomatis karena tidak aktif. Esc = "Tetap masuk". */
export default function IdleWarningDialog({ secondsLeft, onStay, onLogout }) {
  const stayRef = useRef(null);
  const open = secondsLeft !== null;

  useEffect(() => {
    if (!open) return undefined;
    stayRef.current?.focus();
    const onKey = (event) => {
      if (event.key === 'Escape') onStay();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onStay]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-(--backdrop) p-4">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="idle-title"
        aria-describedby="idle-desc"
        className="w-full max-w-sm rounded-2xl border border-border bg-surface p-6 text-ink shadow-xl"
      >
        <h2 id="idle-title" className="text-base font-bold">
          Sesi akan berakhir dalam {secondsLeft} detik
        </h2>
        <p id="idle-desc" className="mt-2 text-sm text-ink-muted">
          Anda tidak aktif cukup lama. Demi keamanan, Anda akan keluar otomatis kecuali memilih tetap masuk.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onLogout}
            className="rounded-full border border-border px-4 py-2 text-xs font-semibold text-ink hover:bg-surface-muted"
          >
            Keluar sekarang
          </button>
          <button
            ref={stayRef}
            type="button"
            onClick={onStay}
            className="btn-primary rounded-full px-4 py-2 text-xs font-semibold"
          >
            Tetap masuk
          </button>
        </div>
      </div>
    </div>
  );
}

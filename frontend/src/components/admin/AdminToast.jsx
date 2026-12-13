import { useEffect } from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

export default function AdminToast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => {
      onClose();
    }, 3500);
    return () => clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;

  const isError = toast.type === 'error';
  const isInfo = toast.type === 'info';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed right-5 bottom-5 z-50 flex max-w-sm items-start gap-3 rounded-2xl border px-4 py-3 shadow-lg transition-all ${
        isError
          ? 'border-danger/30 bg-danger-bg text-danger'
          : isInfo
          ? 'border-primary/30 bg-surface text-ink'
          : 'border-success-text/25 bg-success-bg text-success-text'
      }`}
    >
      {isError ? (
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
      ) : isInfo ? (
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
      ) : (
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
      )}
      <div className="text-sm font-medium leading-snug">{toast.message}</div>
      <button
        type="button"
        onClick={onClose}
        className="ml-1 rounded-lg p-1 opacity-70 transition hover:opacity-100"
        aria-label="Tutup notifikasi"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export function StatusBadge({ status }) {
  const normalized = String(status || '').toLowerCase();

  if (normalized === 'published' || normalized === 'terbit') {
    return (
      <span className="inline-flex items-center rounded-full bg-success-bg px-3 py-1 text-xs font-semibold text-success-text">
        Terbit
      </span>
    );
  }

  if (normalized === 'draft' || normalized === 'draf') {
    return (
      <span className="inline-flex items-center rounded-full bg-warning-bg px-3 py-1 text-xs font-semibold text-warning-text">
        Draf
      </span>
    );
  }

  if (normalized === 'tampil' || normalized === 'true') {
    return (
      <span className="inline-flex items-center rounded-full bg-success-bg px-3 py-1 text-xs font-semibold text-success-text">
        Tampil
      </span>
    );
  }

  return (
    <span className="inline-flex items-center rounded-full bg-warning-bg px-3 py-1 text-xs font-semibold text-warning-text">
      Disembunyikan
    </span>
  );
}

export function CategoryBadge({ label }) {
  if (!label) return null;
  return (
    <span className="inline-flex items-center rounded-full bg-surface-muted px-3 py-1 text-xs font-semibold text-(--badge-cat-text)">
      {label}
    </span>
  );
}

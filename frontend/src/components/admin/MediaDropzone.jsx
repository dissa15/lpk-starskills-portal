import { useRef, useState } from 'react';
import { Trash2, Upload } from 'lucide-react';
import { uploadAdminImage } from '../../services/adminUploadService';
import { validateImageFile } from '../../utils/validation';
import MediaPreview from './MediaPreview';

export default function MediaDropzone({
  value,
  fileName,
  onChange,
  variant = 'box',
  buttonLabel = 'Pilih file',
  helperText = 'JPG atau PNG, maksimal 2 MB',
  maxSizeMB = 2,
  allowSvg = false,
  dropTitle = 'Seret gambar ke sini',
  previewShape = 'rect',
  previewFit = 'cover',
  previewSurfaceClassName = 'bg-surface-muted',
  transformFile = null,
  onUploadingChange = null,
}) {
  const inputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleFile = async (file) => {
    if (!file) return;
    const validationError = validateImageFile(file, { maxSizeMB, allowSvg });
    if (validationError) {
      setError(validationError);
      return;
    }

    setError('');
    setUploading(true);
    onUploadingChange?.(true);
    try {
      let fileToUpload = file;
      if (transformFile) {
        try {
          fileToUpload = await transformFile(file);
        } catch {
          fileToUpload = file;
        }
      }
      const uploaded = await uploadAdminImage(fileToUpload);
      onChange(uploaded.url, uploaded.filename || fileToUpload.name);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Gagal mengunggah gambar.');
    } finally {
      setUploading(false);
      onUploadingChange?.(false);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragActive(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) handleFile(file);
  };

  const triggerPick = () => {
    inputRef.current?.click();
  };

  const handleRemove = () => {
    setError('');
    onChange('', '');
  };

  const hiddenInput = (
    <input
      ref={inputRef}
      type="file"
      accept={allowSvg ? 'image/jpeg,image/png,image/webp,image/svg+xml' : 'image/jpeg,image/png,image/webp'}
      className="hidden"
      onChange={(e) => handleFile(e.target.files?.[0])}
    />
  );

  if (variant === 'compact') {
    return (
      <div>
        {hiddenInput}
        <div className="flex flex-wrap items-center gap-3">
          {value && (
            <div className="relative">
              <MediaPreview
                src={value}
                alt="Pratinjau gambar"
                fit={previewFit}
                surfaceClassName={previewSurfaceClassName}
                className={
                  previewShape === 'circle'
                    ? 'h-12 w-12 rounded-full'
                    : 'h-12 w-16 rounded-xl'
                }
              />
              <button
                type="button"
                onClick={handleRemove}
                title="Hapus gambar"
                aria-label="Hapus gambar"
                className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-danger text-white shadow hover:bg-danger/90"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={triggerPick}
            disabled={uploading}
            className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-surface px-4 py-2 text-xs font-semibold text-primary-dark transition hover:bg-surface-muted disabled:opacity-50"
          >
            <Upload className="h-3.5 w-3.5" />
            {uploading ? 'Mengunggah...' : value ? 'Ganti file' : buttonLabel}
          </button>
        </div>
        <p className="mt-1.5 text-xs text-ink-muted">{helperText}</p>
        {error && <p className="mt-1 text-xs font-medium text-danger">{error}</p>}
      </div>
    );
  }

  if (variant === 'horizontal') {
    return (
      <div>
        {hiddenInput}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          className={`flex flex-col gap-3 rounded-2xl border border-dashed p-3.5 transition sm:flex-row sm:items-center sm:justify-between ${
            dragActive
              ? 'border-primary bg-surface-muted'
              : 'border-border-dashed bg-surface-subtle'
          }`}
        >
          <div className="flex items-center gap-3.5">
            <MediaPreview
              src={value}
              alt={fileName || 'Pratinjau foto'}
              className="h-14 w-24 shrink-0 rounded-xl"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink">
                {fileName || (value ? 'Gambar tersimpan' : '[belum-ada-foto]')}
              </p>
              <p className="mt-0.5 text-xs text-ink-muted">{helperText}</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {value && (
              <button
                type="button"
                onClick={handleRemove}
                className="rounded-full border border-border bg-surface p-2 text-danger transition hover:bg-danger-bg"
                title="Hapus foto"
                aria-label="Hapus foto"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={triggerPick}
              disabled={uploading}
              className="inline-flex items-center gap-2 rounded-full border border-primary/50 bg-surface px-4 py-2 text-xs font-semibold text-primary-dark transition hover:bg-surface-muted disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" />
              {uploading ? 'Mengunggah...' : buttonLabel}
            </button>
          </div>
        </div>
        {error && <p className="mt-1.5 text-xs font-medium text-danger">{error}</p>}
      </div>
    );
  }

  return (
    <div>
      {hiddenInput}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        className={`flex flex-col items-center justify-center rounded-2xl border border-dashed p-5 text-center transition ${
          dragActive
            ? 'border-primary bg-surface-muted'
            : 'border-border-dashed bg-surface-subtle'
        }`}
      >
        {value ? (
          <div className="w-full space-y-3">
            <MediaPreview
              src={value}
              alt="Pratinjau unggahan"
              className={
                previewShape === 'square'
                  ? 'mx-auto h-28 w-28 rounded-2xl'
                  : 'h-36 w-full rounded-xl'
              }
            />
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={triggerPick}
                disabled={uploading}
                className="inline-flex items-center gap-1.5 rounded-full border border-primary/50 bg-surface px-4 py-1.5 text-xs font-semibold text-primary-dark transition hover:bg-surface-muted"
              >
                <Upload className="h-3.5 w-3.5" />
                {uploading ? 'Mengunggah...' : 'Ganti'}
              </button>
              <button
                type="button"
                onClick={handleRemove}
                className="inline-flex items-center gap-1.5 rounded-full border border-danger/30 bg-surface px-3 py-1.5 text-xs font-semibold text-danger transition hover:bg-danger-bg"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Hapus
              </button>
            </div>
          </div>
        ) : (
          <>
            <Upload className="h-5 w-5 text-ink-muted" />
            <p className="mt-2.5 text-sm font-semibold text-ink">{dropTitle}</p>
            <p className="mt-1 text-xs text-ink-muted">{helperText}</p>
            <button
              type="button"
              onClick={triggerPick}
              disabled={uploading}
              className="mt-3.5 inline-flex items-center gap-2 rounded-full border border-primary/50 bg-surface px-5 py-2 text-xs font-semibold text-primary-dark transition hover:bg-surface-muted disabled:opacity-50"
            >
              {uploading ? 'Mengunggah...' : buttonLabel}
            </button>
          </>
        )}
      </div>
      {error && <p className="mt-1.5 text-xs font-medium text-danger">{error}</p>}
    </div>
  );
}

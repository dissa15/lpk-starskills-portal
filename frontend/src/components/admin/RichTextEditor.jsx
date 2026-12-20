import { useEffect, useRef, useState } from 'react';
import {
  Bold,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Underline,
} from './DuoIcons';
import { uploadAdminImage } from '../../services/adminUploadService';
import { isValidExternalUrl, validateImageFile } from '../../utils/validation';
import { sanitizeHtml } from '../../utils/sanitizeHtml';

/**
 * Editor rich text berbasis contentEditable yang benar-benar mengeksekusi seluruh
 * tombol toolbar (Bold, Italic, Underline, Bullet List, Numbered List, Blockquote, Link, Gambar).
 */
export default function RichTextEditor({
  value,
  onChange,
  placeholder = 'Tulis isi berita acara di sini...',
  error,
}) {
  const editorRef = useRef(null);
  const imageInputRef = useRef(null);
  const savedRangeRef = useRef(null);

  const [activeFormats, setActiveFormats] = useState({
    bold: false,
    italic: false,
    underline: false,
    unorderedList: false,
    orderedList: false,
    blockquote: false,
  });
  const [linkPopoverOpen, setLinkPopoverOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('https://');
  const [linkError, setLinkError] = useState('');
  const [uploadError, setUploadError] = useState('');

  // Sinkronisasi nilai awal/dari luar ke DOM editor tanpa mengganggu posisi kursor saat mengetik
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (el.innerHTML !== (value || '')) {
      // HTML dari database disaring dulu (daftar izin yang sama dengan halaman publik)
      // agar skrip/atribut berbahaya tidak berjalan di browser admin
      el.innerHTML = sanitizeHtml(value || '');
    }
  }, [value]);

  const syncFormats = () => {
    try {
      const blockTag = String(document.queryCommandValue('formatBlock') || '').toLowerCase();
      setActiveFormats({
        bold: document.queryCommandState('bold'),
        italic: document.queryCommandState('italic'),
        underline: document.queryCommandState('underline'),
        unorderedList: document.queryCommandState('insertUnorderedList'),
        orderedList: document.queryCommandState('insertOrderedList'),
        blockquote: blockTag === 'blockquote',
      });
    } catch {
      // Abaikan apabila seleksi berada di luar dokumen
    }
  };

  const saveSelection = () => {
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      savedRangeRef.current = selection.getRangeAt(0);
    }
  };

  const restoreSelection = () => {
    const selection = window.getSelection();
    if (selection && savedRangeRef.current) {
      selection.removeAllRanges();
      selection.addRange(savedRangeRef.current);
    }
  };

  const emitChange = () => {
    const html = editorRef.current?.innerHTML || '';
    const cleaned = html === '<br>' ? '' : html;
    onChange(cleaned);
    syncFormats();
  };

  const runCommand = (command, arg = null) => {
    editorRef.current?.focus();
    document.execCommand(command, false, arg);
    emitChange();
  };

  const toggleBlockquote = () => {
    editorRef.current?.focus();
    const current = String(document.queryCommandValue('formatBlock') || '').toLowerCase();
    document.execCommand('formatBlock', false, current === 'blockquote' ? 'p' : 'blockquote');
    emitChange();
  };

  const openLinkPopover = () => {
    saveSelection();
    setLinkError('');
    setLinkUrl('https://');
    setLinkPopoverOpen((prev) => !prev);
  };

  const applyLink = (event) => {
    event.preventDefault();
    if (!isValidExternalUrl(linkUrl, { allowEmpty: false })) {
      setLinkError('Masukkan tautan valid diawali https:// atau http://');
      return;
    }
    editorRef.current?.focus();
    restoreSelection();
    const selection = window.getSelection();
    if (selection && selection.isCollapsed) {
      document.execCommand(
        'insertHTML',
        false,
        `<a href="${linkUrl.trim()}" target="_blank" rel="noopener noreferrer">${linkUrl.trim()}</a>`
      );
    } else {
      document.execCommand('createLink', false, linkUrl.trim());
    }
    setLinkPopoverOpen(false);
    emitChange();
  };

  const handleInsertImage = async (file) => {
    if (!file) return;
    const validationErr = validateImageFile(file, { maxSizeMB: 2 });
    if (validationErr) {
      setUploadError(validationErr);
      return;
    }
    setUploadError('');
    try {
      const uploaded = await uploadAdminImage(file);
      // Untuk konten HTML berita, gunakan Data URL agar gambar inline tetap muncul meski artikel dibuka terpisah
      let imgSrc = uploaded.url;
      if (imgSrc.startsWith('idb://')) {
        imgSrc = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.readAsDataURL(file);
        });
      }
      editorRef.current?.focus();
      restoreSelection();
      document.execCommand(
        'insertHTML',
        false,
        `<img src="${imgSrc}" alt="${file.name}" />`
      );
      emitChange();
    } catch {
      setUploadError('Gagal menyisipkan gambar ke isi berita.');
    } finally {
      if (imageInputRef.current) imageInputRef.current.value = '';
    }
  };

  const isEmpty = !value || value.replace(/<[^>]*>/g, '').trim() === '';

  const toolBtnClass = (active) =>
    `flex h-8 w-8 items-center justify-center rounded-lg text-sm transition ${
      active
        ? 'bg-primary text-on-primary shadow-xs'
        : 'text-ink hover:bg-surface-muted'
    }`;

  return (
    <div>
      <div
        className={`overflow-hidden rounded-2xl border bg-surface transition ${
          error ? 'border-danger' : 'border-border focus-within:border-primary'
        }`}
      >
        {/* Toolbar */}
        <div className="relative flex flex-wrap items-center gap-1 border-b border-border bg-surface-subtle px-3 py-2">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCommand('bold')}
            className={toolBtnClass(activeFormats.bold)}
            title="Tebal (Bold)"
            aria-label="Tebal"
          >
            <Bold className="h-4 w-4" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCommand('italic')}
            className={toolBtnClass(activeFormats.italic)}
            title="Miring (Italic)"
            aria-label="Miring"
          >
            <Italic className="h-4 w-4" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCommand('underline')}
            className={toolBtnClass(activeFormats.underline)}
            title="Garis bawah (Underline)"
            aria-label="Garis bawah"
          >
            <Underline className="h-4 w-4" />
          </button>

          <span className="mx-1 h-4 w-px bg-border" />

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCommand('insertUnorderedList')}
            className={toolBtnClass(activeFormats.unorderedList)}
            title="Daftar poin"
            aria-label="Daftar poin"
          >
            <List className="h-4 w-4" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => runCommand('insertOrderedList')}
            className={toolBtnClass(activeFormats.orderedList)}
            title="Daftar bernomor"
            aria-label="Daftar bernomor"
          >
            <ListOrdered className="h-4 w-4" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={toggleBlockquote}
            className={toolBtnClass(activeFormats.blockquote)}
            title="Kutipan"
            aria-label="Kutipan"
          >
            <Quote className="h-4 w-4" />
          </button>

          <span className="mx-1 h-4 w-px bg-border" />

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={openLinkPopover}
            className={toolBtnClass(linkPopoverOpen)}
            title="Sisipkan tautan"
            aria-label="Sisipkan tautan"
          >
            <Link2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              saveSelection();
            }}
            onClick={() => imageInputRef.current?.click()}
            className={toolBtnClass(false)}
            title="Sisipkan gambar"
            aria-label="Sisipkan gambar"
          >
            <ImageIcon className="h-4 w-4" />
          </button>

          <input
            ref={imageInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => handleInsertImage(e.target.files?.[0])}
          />

          {linkPopoverOpen && (
            <form
              onSubmit={applyLink}
              className="absolute top-full left-3 z-20 mt-1 flex flex-col gap-2 rounded-xl border border-border bg-surface p-3 shadow-lg sm:flex-row sm:items-center"
            >
              <input
                type="url"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://contoh.id"
                className="w-56 rounded-lg border border-border px-2.5 py-1.5 text-xs text-ink outline-none focus:border-primary"
              />
              <div className="flex items-center gap-1.5">
                <button
                  type="submit"
                  className="btn-primary rounded-lg px-3 py-1.5 text-xs font-semibold"
                >
                  Pasang
                </button>
                <button
                  type="button"
                  onClick={() => setLinkPopoverOpen(false)}
                  className="rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-ink-muted hover:bg-surface-muted"
                >
                  Batal
                </button>
              </div>
              {linkError && <p className="text-xs text-danger">{linkError}</p>}
            </form>
          )}
        </div>

        {/* Area ketik */}
        <div className="relative">
          {isEmpty && (
            <span className="pointer-events-none absolute top-4 left-4 text-sm text-ink-muted/70">
              {placeholder}
            </span>
          )}
          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            onInput={emitChange}
            onKeyUp={syncFormats}
            onMouseUp={syncFormats}
            onBlur={emitChange}
            role="textbox"
            aria-multiline="true"
            aria-label="Isi berita acara"
            className="rich-editor-content min-h-[260px] w-full px-4 py-4 text-sm leading-relaxed text-ink outline-none"
          />
        </div>
      </div>

      {uploadError && <p className="mt-1.5 text-xs font-medium text-danger">{uploadError}</p>}
      {error && <p className="mt-1.5 text-xs font-medium text-danger">{error}</p>}
    </div>
  );
}

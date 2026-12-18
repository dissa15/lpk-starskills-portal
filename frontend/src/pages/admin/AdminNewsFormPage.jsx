import { useEffect, useState } from 'react';
import { useNavigate, useOutletContext, useParams } from 'react-router-dom';
import ConfirmModal from '../../components/admin/ConfirmModal';
import MediaDropzone from '../../components/admin/MediaDropzone';
import RichTextEditor from '../../components/admin/RichTextEditor';
import { useUnsavedChanges } from '../../hooks/useUnsavedChanges';
import { createNews, getNewsById, updateNews } from '../../services/adminNewsService';
import { toDateInputValue } from '../../utils/formatters';
import { isRequired, slugify } from '../../utils/validation';

const CATEGORIES = ['Kegiatan', 'Pengumuman', 'Tips & Trik'];

const INITIAL_FORM = {
  title: '',
  slug: '',
  excerpt: '',
  content: '',
  status: 'draft',
  published_at: '',
  category: 'Kegiatan',
  cover_image_url: '',
};

export default function AdminNewsFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { showToast } = useOutletContext();

  const [form, setForm] = useState(() => ({
    ...INITIAL_FORM,
    published_at: isEdit ? '' : new Date().toISOString().slice(0, 10),
  }));
  const [initialJson, setInitialJson] = useState(() =>
    JSON.stringify({
      ...INITIAL_FORM,
      published_at: isEdit ? '' : new Date().toISOString().slice(0, 10),
    })
  );
  const [slugTouched, setSlugTouched] = useState(isEdit);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isEdit) return undefined;

    let active = true;
    getNewsById(id)
      .then((res) => {
        if (!active) return;
        if (!res.item) {
          showToast('Berita acara tidak ditemukan.', 'error');
          navigate('/admin/berita', { replace: true });
          return;
        }
        const loaded = {
          title: res.item.title || '',
          slug: res.item.slug || '',
          excerpt: res.item.excerpt || '',
          content: res.item.content || '',
          status: res.item.status || 'draft',
          published_at: toDateInputValue(res.item.published_at || res.item.created_at),
          category: res.item.category || 'Kegiatan',
          cover_image_url: res.item.cover_image_url || '',
        };
        setForm(loaded);
        setInitialJson(JSON.stringify(loaded));
        setSlugTouched(true);
      })
      .catch(() => {
        if (active) showToast('Gagal memuat detail berita acara.', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, isEdit, navigate, showToast]);

  const isDirty = !loading && JSON.stringify(form) !== initialJson;
  const blocker = useUnsavedChanges(isDirty);

  const handleTitleChange = (val) => {
    setForm((prev) => ({
      ...prev,
      title: val,
      slug: slugTouched ? prev.slug : slugify(val),
    }));
    if (errors.title) setErrors((p) => ({ ...p, title: '' }));
  };

  const validate = () => {
    const next = {};
    if (!isRequired(form.title)) next.title = 'Judul berita acara wajib diisi.';
    if (!isRequired(form.slug)) next.slug = 'Alamat halaman (slug) wajib diisi.';
    if (!isRequired(form.excerpt)) next.excerpt = 'Ringkasan singkat wajib diisi.';
    const plainContent = (form.content || '').replace(/<[^>]*>/g, '').trim();
    if (!plainContent) next.content = 'Isi berita acara wajib ditulis.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = async (targetStatus) => {
    const finalStatus = targetStatus || form.status;
    if (!validate()) {
      showToast('Mohon lengkapi bagian berita yang masih kosong.', 'error');
      return;
    }

    const payload = { ...form, status: finalStatus };
    setSaving(true);
    try {
      if (isEdit) {
        await updateNews(id, payload);
        showToast(
          finalStatus === 'published'
            ? 'Berita acara berhasil diperbarui dan diterbitkan.'
            : 'Berita acara berhasil disimpan sebagai draf.'
        );
      } else {
        await createNews(payload);
        showToast(
          finalStatus === 'published'
            ? 'Berita acara baru berhasil diterbitkan.'
            : 'Berita acara berhasil disimpan sebagai draf.'
        );
      }
      
      const savedForm = { ...payload };
      setForm(savedForm);
      setInitialJson(JSON.stringify(savedForm));
      setTimeout(() => {
        navigate('/admin/berita');
      }, 50);
    } catch (err) {
      showToast(err?.response?.data?.message || 'Gagal menyimpan berita acara.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="h-96 animate-pulse rounded-2xl border border-border bg-surface" />;
  }

  return (
    <>
      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Left Main Editor */}
        <section className="rounded-2xl border border-border bg-surface p-6 shadow-[0_2px_10px_rgba(27,19,13,0.03)] lg:col-span-8">
          <div className="space-y-5">
            <div>
              <label htmlFor="news-title" className="block text-xs font-semibold text-ink">
                Judul berita acara
              </label>
              <input
                id="news-title"
                type="text"
                value={form.title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="[Judul berita acara]"
                className="mt-1.5 w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink outline-none focus:border-primary"
              />
              {errors.title && <p className="mt-1 text-xs text-danger">{errors.title}</p>}
            </div>

            <div>
              <label htmlFor="news-slug" className="block text-xs font-semibold text-ink">
                Alamat halaman
              </label>
              <div className="mt-1.5 flex overflow-hidden rounded-xl border border-border bg-surface focus-within:border-primary">
                <span className="flex items-center border-r border-border bg-surface-subtle px-3.5 text-xs font-medium text-ink-muted">
                  /berita/
                </span>
                <input
                  id="news-slug"
                  type="text"
                  value={form.slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setForm((p) => ({ ...p, slug: slugify(e.target.value) }));
                    if (errors.slug) setErrors((p) => ({ ...p, slug: '' }));
                  }}
                  placeholder="[judul-berita-acara]"
                  className="w-full px-3.5 py-2.5 text-sm text-ink outline-none"
                />
              </div>
              <p className="mt-1.5 text-xs text-ink-muted">
                Berita dibuka di halaman website ini sendiri.
              </p>
              {errors.slug && <p className="mt-1 text-xs text-danger">{errors.slug}</p>}
            </div>

            <div>
              <label htmlFor="news-excerpt" className="block text-xs font-semibold text-ink">
                Ringkasan singkat
              </label>
              <textarea
                id="news-excerpt"
                rows={3}
                value={form.excerpt}
                onChange={(e) => {
                  setForm((p) => ({ ...p, excerpt: e.target.value }));
                  if (errors.excerpt) setErrors((p) => ({ ...p, excerpt: '' }));
                }}
                placeholder="[Ringkasan singkat yang tampil di kartu berita]"
                className="mt-1.5 w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm text-ink outline-none focus:border-primary"
              />
              <p className="mt-1.5 text-xs text-ink-muted">
                Tampil di kartu berita pada beranda.
              </p>
              {errors.excerpt && <p className="mt-1 text-xs text-danger">{errors.excerpt}</p>}
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-semibold text-ink">Isi berita</span>
              <RichTextEditor
                value={form.content}
                onChange={(html) => {
                  setForm((p) => ({ ...p, content: html }));
                  if (errors.content) setErrors((p) => ({ ...p, content: '' }));
                }}
                error={errors.content}
              />
            </div>
          </div>
        </section>

        {/* Right Side Cards */}
        <div className="space-y-5 lg:sticky lg:top-6 lg:col-span-4">
          {/* Card 1: Publikasi */}
          <section className="rounded-2xl border border-border bg-surface p-5 shadow-[0_2px_10px_rgba(27,19,13,0.03)]">
            <h2 className="text-base font-bold text-ink">Publikasi</h2>
            <div className="mt-4 space-y-3.5">
              <div>
                <label htmlFor="news-status" className="block text-xs font-semibold text-ink">
                  Status
                </label>
                <select
                  id="news-status"
                  value={form.status}
                  onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                  className="mt-1.5 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-primary"
                >
                  <option value="draft">Draf</option>
                  <option value="published">Terbit</option>
                </select>
              </div>

              <div>
                <label htmlFor="news-date" className="block text-xs font-semibold text-ink">
                  Tanggal terbit
                </label>
                <input
                  id="news-date"
                  type="date"
                  value={form.published_at}
                  onChange={(e) => setForm((p) => ({ ...p, published_at: e.target.value }))}
                  className="mt-1.5 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink outline-none focus:border-primary"
                />
              </div>

              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSave('published')}
                  className="w-full rounded-full bg-primary py-2.5 text-xs font-semibold text-white transition hover:bg-primary-dark disabled:opacity-60"
                >
                  {saving ? 'Menyimpan...' : 'Terbitkan'}
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSave('draft')}
                  className="w-full rounded-full border border-primary/50 bg-surface py-2.5 text-xs font-semibold text-ink transition hover:bg-surface-muted disabled:opacity-60"
                >
                  Simpan sebagai draf
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/admin/berita')}
                  className="w-full py-1.5 text-xs font-semibold text-ink-muted transition hover:text-ink"
                >
                  Batal
                </button>
              </div>
            </div>
          </section>

          {/* Card 2: Kategori */}
          <section className="rounded-2xl border border-border bg-surface p-5 shadow-[0_2px_10px_rgba(27,19,13,0.03)]">
            <h2 className="text-base font-bold text-ink">Kategori</h2>
            <div className="mt-3.5 space-y-2.5">
              {CATEGORIES.map((cat) => (
                <label
                  key={cat}
                  className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-ink"
                >
                  <input
                    type="radio"
                    name="news-category"
                    value={cat}
                    checked={form.category === cat}
                    onChange={() => setForm((p) => ({ ...p, category: cat }))}
                    className="h-4 w-4 accent-primary"
                  />
                  <span>{cat}</span>
                </label>
              ))}
            </div>
          </section>

          {/* Card 3: Gambar sampul */}
          <section className="rounded-2xl border border-border bg-surface p-5 shadow-[0_2px_10px_rgba(27,19,13,0.03)]">
            <h2 className="mb-3 text-base font-bold text-ink">Gambar sampul</h2>
            <MediaDropzone
              variant="box"
              value={form.cover_image_url}
              buttonLabel="Pilih file"
              dropTitle="Seret gambar ke sini"
              helperText="JPG atau PNG, maksimal 2 MB"
              onChange={(url) => setForm((p) => ({ ...p, cover_image_url: url }))}
            />
          </section>
        </div>
      </div>

      <ConfirmModal
        open={blocker.state === 'blocked'}
        title="Perubahan belum disimpan"
        message="Berita acara yang sedang Anda tulis belum disimpan. Yakin ingin keluar dan membuang perubahan?"
        confirmLabel="Keluar tanpa simpan"
        cancelLabel="Tetap menulis"
        onConfirm={() => blocker.proceed()}
        onCancel={() => blocker.reset()}
      />
    </>
  );
}

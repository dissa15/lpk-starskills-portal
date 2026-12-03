import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, Clock, BookOpen } from 'lucide-react';
import { publicApi } from '../../api/portalApi';

export default function ProgramsPage() {
  const [programs, setPrograms] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    publicApi
      .getPrograms(false)
      .then((res) => setPrograms(res.data?.data || []))
      .catch((err) => console.error('Gagal memuat program:', err))
      .finally(() => setLoading(false));
  }, []);

  const filteredPrograms = programs.filter(
    (p) =>
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      (p.description && p.description.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold text-stone-900 sm:text-3xl">
            Katalog Program Pelatihan
          </h1>
          <p className="mt-1 text-sm text-stone-600">
            Pilih program pelatihan kerja sesuai minat dan target karir Anda.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-2.5 left-3.5 h-4 w-4 text-stone-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari program pelatihan..."
            className="w-full rounded-full border border-stone-300 bg-white py-2 pr-4 pl-10 text-sm focus:border-primary focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <p className="mt-10 text-sm text-stone-500">Memuat katalog program...</p>
      ) : filteredPrograms.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center text-sm text-stone-500">
          Program pelatihan tidak ditemukan.
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPrograms.map((prog) => (
            <div
              key={prog.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xs"
            >
              <div className="flex h-44 items-center justify-center bg-amber-50 text-primary">
                {prog.cover_image_url ? (
                  <img
                    src={prog.cover_image_url}
                    alt={prog.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <BookOpen className="h-12 w-12 opacity-60" />
                )}
              </div>

              <div className="flex flex-1 flex-col p-5">
                {prog.duration && (
                  <span className="inline-flex items-center gap-1 text-xs text-stone-500">
                    <Clock className="h-3.5 w-3.5 text-primary" /> {prog.duration}
                  </span>
                )}
                <h2 className="mt-1.5 text-lg font-bold text-stone-900">{prog.title}</h2>
                <p className="mt-2 line-clamp-3 flex-1 text-sm text-stone-600">
                  {prog.description}
                </p>

                <div className="mt-5 flex items-center justify-between border-t border-stone-100 pt-4">
                  <span className="text-sm font-bold text-stone-900">
                    {Number(prog.price) === 0
                      ? 'Gratis / Subsidi'
                      : `Rp ${Number(prog.price).toLocaleString('id-ID')}`}
                  </span>
                  <Link
                    to={`/programs/${prog.slug}`}
                    className="rounded-full bg-primary px-5 py-2 text-xs font-bold text-white hover:bg-primary-dark"
                  >
                    Detail & Daftar
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
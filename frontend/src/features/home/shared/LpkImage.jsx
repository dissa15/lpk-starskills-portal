import { useMediaUrl } from '../../../hooks/useMediaUrl';

/** Gambar dari media CMS, dengan gambar cadangan bila belum ada/gagal. */
export default function LpkImage({ src, fallback, alt, className, loading }) {
  const resolved = useMediaUrl(src);
  return <img src={resolved || fallback} alt={alt} className={className} loading={loading} />;
}

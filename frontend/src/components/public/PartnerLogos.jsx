import { useMediaUrl } from '../../hooks/useMediaUrl';

function UploadedPartnerLogo({ partner }) {
  const safeUri = partner.logo_url === '/favicon.svg' ? '' : partner.logo_url;
  const resolved = useMediaUrl(safeUri);
  if (!resolved) {
    return (
      <span className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-stone-200">
        {partner.name}
      </span>
    );
  }
  return (
    <img
      src={resolved}
      alt={partner.name}
      className="h-11 w-auto max-w-[180px] object-contain"
    />
  );
}

/**
 * Menampilkan logo mitra kerja sama yang diunggah melalui Admin CMS.
 * Tidak menampilkan placeholder bawaan apabila daftar mitra masih kosong.
 */
export default function PartnerLogos({ partners = [] }) {
  if (!Array.isArray(partners) || partners.length === 0) {
    return null;
  }

  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-4">
      {partners.map((partner) => (
        <a
          key={partner.id}
          href={partner.website_url || '#'}
          target={partner.website_url ? '_blank' : undefined}
          rel="noreferrer"
          title={partner.name}
          className="flex h-11 items-center opacity-95 transition hover:opacity-100"
        >
          <UploadedPartnerLogo partner={partner} />
        </a>
      ))}
    </div>
  );
}

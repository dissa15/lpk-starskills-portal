import { useEffect, useRef, useState } from 'react';
import { useMediaUrl } from '../../../hooks/useMediaUrl';

const GAP = 14;
const MAX_AREA = 1440; // lebar maksimal area marquee
const STYLE_COUNT = 8;

function initials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

// Lebar layar, diperbarui SEKALI setelah resize berhenti (bukan tiap piksel: render ulang
// marquee yang berisi puluhan kartu saat jendela ditarik membuat halaman patah-patah)
function useViewportWidth() {
  const [width, setWidth] = useState(() => (typeof window === 'undefined' ? 1280 : window.innerWidth));
  useEffect(() => {
    let timer = 0;
    const onResize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setWidth(window.innerWidth), 200);
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', onResize);
    };
  }, []);
  return width;
}

// Marquee hanya berjalan saat terlihat di layar; di luar layar dijeda (data-offscreen, lewat CSS).
// Diubah langsung di DOM agar tidak memicu render React.
function useRunWhenVisible() {
  const observerRef = useRef(null);
  // Callback ref: tetap bekerja walau marquee baru muncul setelah data testimoni dimuat
  const [ref] = useState(() => (el) => {
    observerRef.current?.disconnect();
    observerRef.current = null;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    el.dataset.offscreen = '';
    observerRef.current = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) delete el.dataset.offscreen;
      else el.dataset.offscreen = '';
    });
    observerRef.current.observe(el);
  });
  useEffect(() => () => observerRef.current?.disconnect(), []);
  return ref;
}

function Avatar({ item }) {
  const photo = useMediaUrl(item.photo_url);
  return (
    <span className="tm-avatar">
      {photo ? (
        <img src={photo} alt="" className="h-full w-full object-cover" loading="lazy" />
      ) : (
        initials(item.alumni_name)
      )}
    </span>
  );
}

function TestimonialFigure({ item, styleIndex, clone }) {
  const role = item.achievement || item.title || '';
  return (
    <figure
      className={`tm-card tm-style-${styleIndex + 1}`}
      // Kartu asli bisa difokus (fokus menghentikan gerakan); salinan aria-hidden & tanpa tabIndex
      // (tanpa inert, karena inert mematikan hover/jeda di kartu salinan)
      tabIndex={clone ? undefined : 0}
      aria-hidden={clone ? 'true' : undefined}
      data-clone={clone ? '' : undefined}
    >
      {item.program_title && (
        <span className="tm-label" title={item.program_title}>
          {item.program_title}
        </span>
      )}
      <blockquote className="tm-quote" title={item.story}>
        <p className="m-0">&ldquo;{item.story}&rdquo;</p>
      </blockquote>
      <figcaption className="tm-caption">
        <Avatar item={item} />
        <span className="min-w-0">
          <span className="tm-name">{item.alumni_name}</span>
          {role && <span className="tm-role">{role}</span>}
        </span>
      </figcaption>
    </figure>
  );
}

/**
 * Satu baris marquee. Isi track = daftar kartu (diulang bila perlu agar satu salinan
 * lebih lebar dari layar) lalu digandakan; CSS menggeser track sejauh satu salinan.
 */
function MarqueeRow({ items, direction, styleOffset, secondsPerCard, label, hidden = false, className = '' }) {
  const viewport = useViewportWidth();
  const cardWidth = viewport < 768 ? 260 : 300;
  const minCards = Math.ceil(Math.min(viewport, MAX_AREA) / (cardWidth + GAP)) + 1;
  const repeat = Math.max(1, Math.ceil(minCards / items.length));
  const base = Array.from({ length: repeat }, () => items).flat();
  const sequence = [...base, ...base];
  const duration = base.length * secondsPerCard;

  const pause = (event) => {
    event.currentTarget.dataset.paused = '';
  };
  const resume = (event) => {
    delete event.currentTarget.dataset.paused;
  };

  return (
    <div
      className={`tm-row ${className}`}
      role={hidden ? undefined : 'region'}
      aria-label={hidden ? undefined : label}
      aria-hidden={hidden ? 'true' : undefined}
      onPointerDown={pause}
      onPointerUp={resume}
      onPointerCancel={resume}
      onPointerLeave={resume}
    >
      <div
        className={`tm-track ${direction === 'right' ? 'tm-right' : ''}`}
        style={{ '--tm-duration': `${duration}s` }}
      >
        {sequence.map((item, idx) => (
          <TestimonialFigure
            key={`${item.id ?? 'item'}-${idx}`}
            item={item}
            styleIndex={((idx % base.length) + styleOffset) % STYLE_COUNT}
            // Hanya kemunculan pertama setiap testimoni di baris 1 yang dibaca pembaca layar
            clone={hidden || idx >= items.length}
          />
        ))}
      </div>
    </div>
  );
}

// compact = versi mobile: satu baris, kartu ringkas (.tm-compact)
export default function TestimonialMarquee({ items, compact = false }) {
  const wrapRef = useRunWhenVisible();
  if (!items.length) return null;

  // < 3 testimoni: kartu diam berjajar di tengah (tanpa animasi & tanpa duplikat)
  if (items.length < 3) {
    return (
      <div className={`tm-wrap mt-[22px] ${compact ? 'tm-compact' : ''}`}>
        <div className="tm-static" role="region" aria-label="Testimoni alumni">
          {items.map((item, idx) => (
            <TestimonialFigure key={item.id ?? idx} item={item} styleIndex={idx % STYLE_COUNT} clone={false} />
          ))}
        </div>
      </div>
    );
  }

  // 3–5 testimoni: satu baris; 6+: dua baris (baris 2 urutan dibalik & mulai dari gaya ke-5)
  const twoRows = !compact && items.length >= 6;
  return (
    <div ref={wrapRef} className={`tm-wrap mt-[22px] ${compact ? 'tm-compact' : ''}`}>
      <MarqueeRow items={items} direction="left" styleOffset={0} secondsPerCard={7} label="Testimoni alumni" />
      {twoRows && (
        <MarqueeRow
          items={[...items].reverse()}
          direction="right"
          styleOffset={4}
          secondsPerCard={7.6}
          label="Testimoni alumni (baris 2)"
          hidden
          className="tm-row-2"
        />
      )}
    </div>
  );
}

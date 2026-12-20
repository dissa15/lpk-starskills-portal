import { useCallback, useEffect, useRef, useState } from 'react';

// Carousel geser tanpa ujung: daftar diulang 3x, posisi awal di salinan tengah,
// dan saat mendekati tepi scroll dipindah diam-diam satu salinan.
// Dipakai bersama oleh Berita Acara dan Testimoni di beranda.
export function useLoopCarousel(items) {
  const count = items.length;
  const loopedItems = count > 0 ? [...items, ...items, ...items] : [];

  const trackRef = useRef(null);
  const cardRefs = useRef([]);
  const prevScrollLeftRef = useRef(0);
  const scrollStopTimerRef = useRef(null);
  const initializedRef = useRef(false);

  const [centeredIdx, setCenteredIdx] = useState(0);
  // 'idle' | 'right' | 'left'
  const [scrollDirection, setScrollDirection] = useState('idle');

  const updateCenteredCard = useCallback(() => {
    const track = trackRef.current;
    if (!track || count === 0) return;

    const trackCenter = track.scrollLeft + track.clientWidth / 2;
    let closestIdx = 0;
    let minDistance = Infinity;

    cardRefs.current.forEach((card, idx) => {
      if (!card) return;
      const distance = Math.abs(trackCenter - (card.offsetLeft + card.offsetWidth / 2));
      if (distance < minDistance) {
        minDistance = distance;
        closestIdx = idx;
      }
    });

    setCenteredIdx(closestIdx);
  }, [count]);

  useEffect(() => {
    initializedRef.current = false;
    if (count === 0) return undefined;

    const frame = window.requestAnimationFrame(() => {
      const track = trackRef.current;
      if (!track) return;

      const middleCard = cardRefs.current[count];
      track.scrollLeft = middleCard
        ? middleCard.offsetLeft - (track.clientWidth - middleCard.offsetWidth) / 2
        : track.scrollWidth / 3;

      prevScrollLeftRef.current = track.scrollLeft;
      initializedRef.current = true;
      updateCenteredCard();
    });

    return () => window.cancelAnimationFrame(frame);
  }, [count, updateCenteredCard]);

  // Ukuran layar berubah (mis. HP diputar): kartu tengah dipusatkan ulang
  useEffect(() => {
    if (count === 0) return undefined;
    // Sekali per frame saja (resize bisa memicu puluhan event per detik)
    let frame = 0;
    const recenter = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const track = trackRef.current;
        const card = cardRefs.current[centeredIdx];
        if (!track || !card) return;
        track.scrollLeft = card.offsetLeft - (track.clientWidth - card.offsetWidth) / 2;
      });
    };
    window.addEventListener('resize', recenter);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', recenter);
    };
  }, [count, centeredIdx]);

  useEffect(
    () => () => {
      if (scrollStopTimerRef.current) window.clearTimeout(scrollStopTimerRef.current);
    },
    []
  );

  const handleScroll = useCallback(() => {
    const track = trackRef.current;
    if (!track || count === 0) return;

    const delta = track.scrollLeft - prevScrollLeftRef.current;
    if (initializedRef.current && Math.abs(delta) > 0.5) {
      setScrollDirection(delta > 0 ? 'right' : 'left');
    }

    prevScrollLeftRef.current = track.scrollLeft;
    updateCenteredCard();

    if (scrollStopTimerRef.current) window.clearTimeout(scrollStopTimerRef.current);
    scrollStopTimerRef.current = window.setTimeout(() => {
      // Lompat ke salinan tengah hanya setelah geser berhenti, supaya animasi
      // smooth scroll tidak terpotong. Lebar satu putaran diukur dari posisi kartu
      // (bukan scrollWidth / 3, yang ikut menghitung padding kiri-kanan).
      const first = cardRefs.current[0];
      const firstOfMiddle = cardRefs.current[count];
      if (first && firstOfMiddle) {
        const cycle = firstOfMiddle.offsetLeft - first.offsetLeft;
        const cardStep = cycle / count;
        // 0 = kartu pertama salinan tengah tepat di tengah layar
        const fromMiddle =
          track.scrollLeft -
          (firstOfMiddle.offsetLeft - (track.clientWidth - firstOfMiddle.offsetWidth) / 2);
        if (fromMiddle < -cardStep / 2) track.scrollLeft += cycle;
        else if (fromMiddle >= cycle - cardStep / 2) track.scrollLeft -= cycle;
        prevScrollLeftRef.current = track.scrollLeft;
      }
      setScrollDirection('idle');
      updateCenteredCard();
    }, 140);
  }, [count, updateCenteredCard]);

  const step = useCallback(
    (stepDelta) => {
      const track = trackRef.current;
      if (!track || count === 0) return;

      const baseIdx = centeredIdx > 0 ? centeredIdx : count;
      const targetIdx = Math.min(Math.max(baseIdx + stepDelta, 0), count * 3 - 1);
      const targetCard = cardRefs.current[targetIdx];
      if (!targetCard) return;

      setScrollDirection(stepDelta >= 0 ? 'right' : 'left');
      const targetLeft = targetCard.offsetLeft - (track.clientWidth - targetCard.offsetWidth) / 2;
      track.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
    },
    [centeredIdx, count]
  );

  const setCardRef = (idx) => (el) => {
    cardRefs.current[idx] = el;
  };

  return {
    count,
    loopedItems,
    trackRef,
    setCardRef,
    centeredIdx,
    scrollDirection,
    handleScroll,
    step,
    updateCenteredCard,
  };
}

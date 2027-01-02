import { Suspense } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useHomeData } from '../../features/home/data/useHomeData';
import { HomeDesktop, HomeMobile } from '../../layouts/versionComponents';
import { usePageTitle } from '../../hooks/usePageTitle';

/** Beranda: satu sumber data, tampilan mengikuti versi yang dipilih layout publik. */
export default function HomePage() {
  const { isMobile } = useOutletContext();
  const data = useHomeData();
  usePageTitle();
  return (
    <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
      {isMobile ? <HomeMobile data={data} /> : <HomeDesktop data={data} />}
    </Suspense>
  );
}

import { Suspense, useEffect, useMemo, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { publicApi } from '../api/portalApi';
import { useResponsiveVersion } from '../hooks/useResponsiveVersion';
import { getSiteInfo } from './siteInfo';
import { ChatWidget, DesktopBottom, DesktopTop, MobileBottom, MobileTop, preloadVersion } from './versionComponents';

/**
 * Layout publik: ambil pengaturan situs & mitra SEKALI, lalu pilih tampilan
 * desktop atau mobile. Data yang sama diteruskan ke halaman lewat Outlet context.
 * <main> selalu di posisi yang sama, jadi isi halaman (mis. isian formulir) tidak
 * dipasang ulang saat versi berganti — hanya navbar/footer yang berganti.
 */
export default function PublicLayout() {
  const isMobile = useResponsiveVersion();
  const [settings, setSettings] = useState({});
  const [partners, setPartners] = useState([]);
  const [partnersLoaded, setPartnersLoaded] = useState(false);
  // true hanya jika daftar mitra aktif berhasil diambil dari API (dipakai untuk angka otomatis)
  const [partnersSynced, setPartnersSynced] = useState(false);

  useEffect(() => {
    Promise.all([publicApi.getSettings(), publicApi.getPartners()])
      .then(([setRes, partRes]) => {
        if (setRes.data?.data) setSettings(setRes.data.data);
        if (Array.isArray(partRes.data?.data)) {
          setPartners(partRes.data.data);
          setPartnersSynced(true);
        }
      })
      .catch(() => {
        // Fallback otomatis memakai data default apabila backend lokal belum dijalankan
      })
      .finally(() => {
        setPartnersLoaded(true);
      });
  }, []);

  // Di desktop saja: siapkan versi mobile saat senggang (pergantian saat jendela diperkecil instan).
  // HP tidak mengunduh kode desktop kecuali benar-benar diputar/diperlebar.
  useEffect(() => {
    if (isMobile) return undefined;
    const run = () => preloadVersion(true).catch(() => {});
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(run, { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = window.setTimeout(run, 2500);
    return () => window.clearTimeout(timer);
  }, [isMobile]);

  const outletContext = useMemo(
    () => ({ settings, partners, partnersLoaded, partnersSynced, isMobile }),
    [settings, partners, partnersLoaded, partnersSynced, isMobile]
  );

  const Top = isMobile ? MobileTop : DesktopTop;
  const Bottom = isMobile ? MobileBottom : DesktopBottom;

  // Satu Suspense: saat pertama dibuka, halaman muncul bersama navbar-nya (tanpa loncatan).
  // Saat versi berganti, modul tujuan sudah dipra-muat sehingga tidak ada fallback.
  return (
    <Suspense fallback={<div className="min-h-screen bg-cream" aria-busy="true" />}>
      <div className="flex min-h-screen flex-col bg-cream text-stone-800">
        <Top outletContext={outletContext} />
        <main className="flex-1">
          <Outlet context={outletContext} />
        </main>
        <Bottom outletContext={outletContext} />
      </div>
      <Suspense fallback={null}>
        <ChatWidget
          whatsappNumber={getSiteInfo(settings).whatsappNumber}
          telegramUrl={getSiteInfo(settings).telegramUrl}
          variant={isMobile ? 'mobile' : 'desktop'}
        />
      </Suspense>
    </Suspense>
  );
}

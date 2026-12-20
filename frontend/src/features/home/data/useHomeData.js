import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { publicApi } from '../../../api/portalApi';
import { readDemoStore } from '../../../services/adminStorage';
import { DEFAULT_PROFILE, parseProfileSetting } from '../../../utils/profileContent';
import {
  programSectionTitle,
  selectCollagePhotos,
  selectGallery,
  selectHeroText,
  selectStats,
  selectTestimonials,
} from './selectors';

/**
 * Satu sumber data beranda untuk versi desktop & mobile:
 * program, berita, artikel, testimoni, statistik, dan pengaturan beranda.
 * Disinkronkan ulang tiap 5 detik saat tab terlihat (perubahan admin langsung tampil).
 */
export function useHomeData() {
  const { settings = {}, partners = [], partnersSynced = false } = useOutletContext() || {};
  const [storeData, setStoreData] = useState(() => readDemoStore());

  const [programs, setPrograms] = useState([]);
  // true setelah daftar program terbit berhasil diambil dari API (dipakai untuk angka otomatis)
  const [programsSynced, setProgramsSynced] = useState(false);
  const [news, setNews] = useState([]);
  const [articles, setArticles] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const syncAllPublicData = async () => {
      try {
        if (typeof readDemoStore === 'function') {
          const latestStore = readDemoStore();
          if (active && latestStore) {
            setStoreData(latestStore);
          }
        }

        const [pRes, nRes, tRes, hRes] = await Promise.all([
          publicApi.getPrograms(false, { _t: Date.now() }).catch(() => null),
          publicApi.getNews(false, { _t: Date.now() }).catch(() => null),
          publicApi.getTestimonials({ _t: Date.now() }).catch(() => null),
          typeof publicApi.getHomeSettings === 'function'
            ? publicApi.getHomeSettings({ _t: Date.now() }).catch(() => null)
            : Promise.resolve(null),
        ]);

        if (!active) return;

        const apiPrograms = pRes?.data?.data;
        const apiAllNews = nRes?.data?.data;
        const apiTesti = tRes?.data?.data;
        const apiHome = hRes?.data?.data || hRes?.data;

        if (Array.isArray(apiPrograms)) {
          setPrograms(apiPrograms);
          setProgramsSynced(true);
          setStoreData((prev) => ({
            ...prev,
            programs: apiPrograms,
          }));
        }
        if (Array.isArray(apiAllNews)) {
          setNews(apiAllNews.filter((item) => item.content_type !== 'career_trend'));
          setArticles(apiAllNews.filter((item) => item.content_type === 'career_trend'));
        }
        if (Array.isArray(apiTesti)) {
          setTestimonials(apiTesti);
        }
        if (apiHome) {
          setStoreData((prev) => ({
            ...prev,
            home: {
              ...prev.home,
              ...apiHome,
              statistik:
                Array.isArray(apiHome.statistik) && apiHome.statistik.length > 0
                  ? apiHome.statistik
                  : prev.home?.statistik,
            },
          }));
        }
      } catch {
        // Pertahankan data yang sudah ada jika koneksi gagal
      } finally {
        if (active) setLoading(false);
      }
    };

    syncAllPublicData();

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        syncAllPublicData();
      }
    }, 5000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncAllPublicData();
      }
    };

    window.addEventListener('focus', syncAllPublicData);
    window.addEventListener('storage', syncAllPublicData);
    window.addEventListener('lpk-home-updated', syncAllPublicData);
    window.addEventListener('lpk-programs-updated', syncAllPublicData);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      active = false;
      window.clearInterval(intervalId);
      window.removeEventListener('focus', syncAllPublicData);
      window.removeEventListener('storage', syncAllPublicData);
      window.removeEventListener('lpk-home-updated', syncAllPublicData);
      window.removeEventListener('lpk-programs-updated', syncAllPublicData);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  const homeCms = storeData.home || {};
  // Isi "Apa itu" & "Visi Misi" dari server (sama untuk semua pengunjung); cadangan teks bawaan
  const profileCms = parseProfileSetting(settings.home_profil) || DEFAULT_PROFILE;
  const programSecCms = storeData.programSection || {};

  return {
    settings,
    loading,
    homeCms,
    profileCms,
    programSecCms,
    activePrograms: (programs.length > 0 ? programs : storeData.programs || []).slice(0, 6),
    activeNews: news.length > 0 ? news : storeData.news || [],
    activeArticles: (articles.length > 0 ? articles : storeData.articles || []).slice(0, 3),
    activeTestimonials: selectTestimonials(testimonials, storeData),
    ...selectHeroText(settings, homeCms),
    collagePhotos: selectCollagePhotos(profileCms),
    ribbonStats: selectStats({ settings, homeCms, storeData, partners, programs, programsSynced, partnersSynced }),
    // Judul tetap "PROGRAM UNGGULAN" (tidak memakai judul lama dari CMS)
    programSectionHeading: programSectionTitle(),
    ...selectGallery(profileCms),
  };
}

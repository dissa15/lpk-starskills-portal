import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { publicApi } from '../../../api/portalApi';
import { DEFAULT_PROFILE, parseProfileSetting } from '../../../utils/profileContent';
import { homeFromSettings, programSectionFromSettings } from '../../../utils/siteContent';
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
 * program, berita, artikel, testimoni, statistik, dan pengaturan beranda — semuanya dari server.
 * Tidak ada cadangan data dari browser: bila server kosong, bagian itu tampil kosong.
 * Daftar program/berita/testimoni disinkronkan ulang tiap 5 detik saat tab terlihat.
 */
export function useHomeData() {
  const { settings = {}, partners = [], partnersSynced = false } = useOutletContext() || {};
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
        const [pRes, nRes, tRes] = await Promise.all([
          publicApi.getPrograms(false, { _t: Date.now() }).catch(() => null),
          publicApi.getNews(false, { _t: Date.now() }).catch(() => null),
          publicApi.getTestimonials({ _t: Date.now() }).catch(() => null),
        ]);

        if (!active) return;

        const apiPrograms = pRes?.data?.data;
        const apiAllNews = nRes?.data?.data;
        const apiTesti = tRes?.data?.data;

        if (Array.isArray(apiPrograms)) {
          setPrograms(apiPrograms);
          setProgramsSynced(true);
        }
        if (Array.isArray(apiAllNews)) {
          setNews(apiAllNews.filter((item) => item.content_type !== 'career_trend'));
          setArticles(apiAllNews.filter((item) => item.content_type === 'career_trend'));
        }
        if (Array.isArray(apiTesti)) {
          setTestimonials(apiTesti);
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
    window.addEventListener('lpk-home-updated', syncAllPublicData);
    window.addEventListener('lpk-programs-updated', syncAllPublicData);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      active = false;
      window.clearInterval(intervalId);
      window.removeEventListener('focus', syncAllPublicData);
      window.removeEventListener('lpk-home-updated', syncAllPublicData);
      window.removeEventListener('lpk-programs-updated', syncAllPublicData);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Isian beranda & sub-judul program dari server (sama untuk semua pengunjung); cadangan teks bawaan
  const homeCms = homeFromSettings(settings);
  // Isi "Apa itu" & "Visi Misi" dari server (sama untuk semua pengunjung); cadangan teks bawaan
  const profileCms = parseProfileSetting(settings.home_profil) || DEFAULT_PROFILE;
  const programSecCms = programSectionFromSettings(settings);

  return {
    settings,
    loading,
    homeCms,
    profileCms,
    programSecCms,
    activePrograms: programs.slice(0, 6),
    activeNews: news,
    activeArticles: articles.slice(0, 3),
    activeTestimonials: selectTestimonials(testimonials),
    ...selectHeroText(homeCms),
    collagePhotos: selectCollagePhotos(profileCms),
    ribbonStats: selectStats({ settings, homeCms, partners, programs, programsSynced, partnersSynced }),
    // Judul tetap "PROGRAM UNGGULAN" (tidak memakai judul lama dari CMS)
    programSectionHeading: programSectionTitle(),
    ...selectGallery(profileCms),
  };
}

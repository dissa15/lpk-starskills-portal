import api from '../api/axiosInstance';
import { hasBackendToken } from './adminAuthService';
import { readDemoStore } from './adminStorage';
import { getHomeSettings } from './adminHomeService';
import { applyAutoStats, countActivePartners, countPublishedPrograms } from '../utils/homeStats';

export async function getDashboardData() {
  if (hasBackendToken()) {
    const [summaryRes, programsRes, newsRes, testiRes, docsRes, partnersRes, homeRes] = await Promise.all([
      api.get('/admin/dashboard'),
      api.get('/admin/programs'),
      api.get('/admin/news'),
      api.get('/admin/testimonials'),
      api.get('/admin/documentations'),
      api.get('/admin/partners').catch(() => null),
      getHomeSettings().catch(() => null),
    ]);

    const summary = summaryRes.data?.data || {};
    const programs = programsRes.data?.data || [];
    const allNews = newsRes.data?.data || [];
    const testimonials = testiRes.data?.data || [];
    const docs = docsRes.data?.data || [];
    const beritaItems = allNews.filter((item) => item.content_type !== 'career_trend');
    const demo = readDemoStore();

    return {
      mode: 'api',
      counts: {
        programs: programs.length || summary.total_programs || 0,
        news: beritaItems.length,
        testimonials: testimonials.length || summary.total_testimonials || 0,
        gallery: docs.length,
      },
      recentNews: beritaItems.slice(0, 3),
      // Program Pelatihan & Mitra Disnaker dihitung langsung dari data (sama dengan website publik)
      homeStats: applyAutoStats(
        Array.isArray(homeRes?.data?.statistik) && homeRes.data.statistik.length > 0
          ? homeRes.data.statistik
          : demo.home.statistik,
        {
          programs: countPublishedPrograms(programs),
          partners: Array.isArray(partnersRes?.data?.data) ? countActivePartners(partnersRes.data.data) : null,
        }
      ),
      searchIndex: {
        programs,
        news: beritaItems,
        articles: allNews.filter((item) => item.content_type === 'career_trend'),
        testimonials,
      },
    };
  }

  const demo = readDemoStore();
  return {
    mode: 'demo',
    counts: {
      programs: demo.programs.length,
      news: demo.news.length,
      testimonials: demo.testimonials.length,
      gallery: demo.profile.foto_profil.length || demo.galleryCount || 0,
    },
    recentNews: demo.news.slice(0, 3),
    homeStats: applyAutoStats(demo.home.statistik, {
      programs: countPublishedPrograms(demo.programs),
      partners: countActivePartners(demo.partners),
    }),
    searchIndex: {
      programs: demo.programs,
      news: demo.news,
      articles: demo.articles,
      testimonials: demo.testimonials,
    },
  };
}

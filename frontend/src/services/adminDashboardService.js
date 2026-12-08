import api from '../api/axiosInstance';
import { hasBackendToken } from './adminAuthService';
import { readDemoStore } from './adminStorage';

export async function getDashboardData() {
  if (hasBackendToken()) {
    const [summaryRes, programsRes, newsRes, testiRes, docsRes] = await Promise.all([
      api.get('/admin/dashboard'),
      api.get('/admin/programs'),
      api.get('/admin/news'),
      api.get('/admin/testimonials'),
      api.get('/admin/documentations'),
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
      homeStats: demo.home.statistik,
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
    homeStats: demo.home.statistik,
    searchIndex: {
      programs: demo.programs,
      news: demo.news,
      articles: demo.articles,
      testimonials: demo.testimonials,
    },
  };
}

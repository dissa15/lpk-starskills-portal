import api from './axiosInstance';

const noCacheConfig = (params = {}) => ({
  params: {
    ...params,
    _t: Date.now(),
  },
  headers: {
    'Cache-Control': 'no-cache, no-store, must-revalidate',
    Pragma: 'no-cache',
    Expires: '0',
  },
});

export const publicApi = {
  getSettings: () => api.get('/public/settings', noCacheConfig()),
  getPrograms: (recommendedOnly = false, extraParams = {}) =>
    api.get(
      '/public/programs',
      noCacheConfig({
        ...(recommendedOnly ? { recommended: 'true' } : {}),
        ...extraParams,
      })
    ),
  getProgramBySlug: (slug) => api.get(`/public/programs/${slug}`, noCacheConfig()),
  getTestimonials: (extraParams = {}) => api.get('/public/testimonials', noCacheConfig(extraParams)),
  getNews: (homeOnly = false, extraParams = {}) =>
    api.get(
      '/public/news',
      noCacheConfig({
        ...(homeOnly ? { home_only: 'true' } : {}),
        ...extraParams,
      })
    ),
  getNewsBySlug: (slug) => api.get(`/public/news/${slug}`, noCacheConfig()),
  getStatistics: () => api.get('/public/statistics', noCacheConfig()),
  getInstructors: () => api.get('/public/instructors', noCacheConfig()),
  getDocumentations: () => api.get('/public/documentations', noCacheConfig()),
  getPartners: () => api.get('/public/partners', noCacheConfig()),
  submitRegistration: (payload) => api.post('/public/registrations', payload),
};

export const chatApi = {
  sendMessage: (payload, config = {}) => api.post('/chat', payload, config),
  getHistory: (sessionId) => api.get(`/chat/history/${sessionId}`, noCacheConfig()),
};
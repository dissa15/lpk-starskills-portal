import api from './axiosInstance';

export const publicApi = {
  getSettings: () => api.get('/public/settings'),
  getPrograms: (recommendedOnly = false) =>
    api.get('/public/programs', { params: recommendedOnly ? { recommended: 'true' } : {} }),
  getProgramBySlug: (slug) => api.get(`/public/programs/${slug}`),
  getTestimonials: () => api.get('/public/testimonials'),
  getNews: (homeOnly = false) =>
    api.get('/public/news', { params: homeOnly ? { home_only: 'true' } : {} }),
  getNewsBySlug: (slug) => api.get(`/public/news/${slug}`),
  getStatistics: () => api.get('/public/statistics'),
  getInstructors: () => api.get('/public/instructors'),
  getDocumentations: () => api.get('/public/documentations'),
  getPartners: () => api.get('/public/partners'),
  submitRegistration: (payload) => api.post('/public/registrations', payload),
};

export const chatApi = {
  sendMessage: (payload, config = {}) => api.post('/chat', payload, config),
  getHistory: (sessionId) => api.get(`/chat/history/${sessionId}`),
};
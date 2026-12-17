import axios from 'axios';

// All backend calls live in one file, so components stay clean.
// In production set VITE_API_URL to your deployed backend URL.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8080/api',
  timeout: 90000,
});

export const checkOffer = (payload) => api.post('/checks', payload);
export const createReport = (payload) => api.post('/reports', payload);
export const searchReports = (q) => api.get('/reports/search', { params: { q } });
export const getStats = () => api.get('/stats');
// Admin only: backend checks the X-Admin-Key header.
export const approveReport = (id, adminKey) =>
  api.post(`/reports/${id}/approve`, null, { headers: { 'X-Admin-Key': adminKey } });

export default api;

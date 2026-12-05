import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

// System
export const getHealth = () => api.get('/health');
export const getMetadata = () => api.get('/metadata');

// Vehicle Data
export const getMakes = () => api.get('/vehicles/makes');
export const getModels = (make) => api.get(`/vehicles/models?make=${encodeURIComponent(make)}`);
export const getCities = () => api.get('/vehicles/cities');
export const getFilters = () => api.get('/vehicles/filters');

// Prediction
export const predictPrice = (vehicleData) => api.post('/predict', vehicleData);

// Analytics
export const getAnalyticsOverview = () => api.get('/analytics/overview');
export const getPriceDistribution = (bins = 20) => api.get(`/analytics/prices?bins=${bins}`);
export const getBrandAnalysis = () => api.get('/analytics/brands');
export const getCityAnalysis = () => api.get('/analytics/cities');
export const getYearTrends = () => api.get('/analytics/trends');
export const getEngineAnalysis = () => api.get('/analytics/engine');

// Comparison
export const compareVehicles = (vehicles) => api.post('/compare', { vehicles });

// Insights
export const getInsights = () => api.post('/insights');

// History
export const getHistory = (sessionId) => api.get(`/history?session_id=${sessionId}`);
export const addToHistory = (data) => api.post('/history', data);
export const clearHistory = (sessionId) => api.delete(`/history?session_id=${sessionId}`);

export default api;
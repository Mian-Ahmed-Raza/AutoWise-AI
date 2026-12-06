import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
})

export const getHealth = () => api.get('/health')
export const getSystemInfo = () => api.get('/system/info')
export const getMetadata = () => api.get('/metadata')

export const getFilters = () => api.get('/vehicles/filters')
export const searchVehicles = (params) => api.get('/vehicles', { params })
export const getVehicle = (id) => api.get(`/vehicles/${id}`)

export const getDashboardSummary = () => api.get('/dashboard/summary')
export const getDashboardCharts = () => api.get('/dashboard/charts')

export const predictPrice = (vehicle) => api.post('/predict', vehicle)
export const compareVehicles = (vehicles) => api.post('/compare', { vehicles })

export const getBrandAnalysis = () => api.get('/analytics/brands')
export const getCityAnalysis = () => api.get('/analytics/cities')
export const getYearTrends = () => api.get('/analytics/trends')
export const getEngineAnalysis = () => api.get('/analytics/engine')
export const getScatter = () => api.get('/analytics/scatter')
export const getInsights = () => api.post('/insights', {})

export const getHistory = (sessionId) => api.get('/history', { params: { session_id: sessionId } })
export const clearHistory = (sessionId) => api.delete('/history', { params: { session_id: sessionId } })

export async function downloadReport(payload) {
  const response = await api.post('/reports/valuation', payload, { responseType: 'blob' })
  return response.data
}

export default api

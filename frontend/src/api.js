
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000/api'

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, options)
  const contentType = response.headers.get('content-type') || ''
  const payload = contentType.includes('application/json')
    ? await response.json()
    : await response.text()

  if (!response.ok) {
    const message = typeof payload === 'object' && payload?.detail
      ? payload.detail
      : `Request failed (${response.status})`
    throw new Error(message)
  }

  return payload
}

export const api = {
  health: () => request('/health'),
  modelStatus: () => request('/models/status'),
  dashboard: () => request('/dashboard/summary'),

  readings: (intervalType = 'daily', limit = 30) =>
    request(`/readings?interval_type=${encodeURIComponent(intervalType)}&limit=${limit}`),

  monthlyReadings: (year, month) =>
    request(`/readings/month?year=${year}&month=${month}`),

  saveMonthlyReadings: (readings) => request('/readings/monthly', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ readings }),
  }),

  addManualReading: (data) => request('/readings/manual', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  }),

  appliances: () => request('/appliances'),

  addAppliance: (data) => request('/appliances', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  }),

  updateAppliance: (id, data) => request(`/appliances/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  }),

  deleteAppliance: (id) => request(`/appliances/${id}`, {
    method: 'DELETE',
  }),

  tariff: () => request('/settings/tariff'),

  updateTariff: (data) => request('/settings/tariff', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  }),

  recommendations: () => request('/recommendations'),

  forecast: (interval, horizon) => request(
    interval === 'daily'
      ? `/forecast/daily?days=${horizon}`
      : `/forecast/half-hourly?steps=${horizon}`
  ),

  manualDailyForecast: (data) => request('/forecast/daily/manual', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  }),

  metrics: () => request('/forecast/metrics'),

  // AI Assistant
  assistantChat: (message) => request('/assistant/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message }),
  }),
}

export function formatError(error) {
  if (!error) return 'Something went wrong.'
  return error.message || String(error)
}

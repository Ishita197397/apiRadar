const DEFAULT_API_BASE = import.meta.env.VITE_API_URL || 'https://apiradar-umog.onrender.com/api';

function normalizeApiBaseUrl(url) {
  const baseUrl = new URL(url.trim(), window.location.origin);
  const pathname = baseUrl.pathname.replace(/\/+$/, '');

  if (!pathname || pathname === '/') {
    baseUrl.pathname = '/api';
  } else {
    baseUrl.pathname = pathname;
  }

  return baseUrl.toString().replace(/\/+$/, '');
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function getApiBaseUrl() {
  return normalizeApiBaseUrl(localStorage.getItem('apiradar_api_base') || DEFAULT_API_BASE);
}

export function setApiBaseUrl(url) {
  localStorage.setItem('apiradar_api_base', normalizeApiBaseUrl(url));
}

async function request(path, options = {}, token = null) {
  const baseUrl = getApiBaseUrl();
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${baseUrl}${path}`, { ...options, headers });
  } catch {
    throw new ApiError(`Unable to reach apiRadar backend at ${baseUrl}. Ensure the server is running.`, 0);
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(data.message || `Request failed with HTTP ${response.status}`, response.status);
  }
  return data;
}

export const apiClient = {
  health: () => request('/health'),
  signup: (email, password) =>
    request('/auth/signup', { method: 'POST', body: JSON.stringify({ email, password }) }),
  login: (email, password) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  getEndpoints: (token) => request('/endpoints', {}, token),
  createEndpoint: (token, payload) =>
    request('/endpoints', { method: 'POST', body: JSON.stringify(payload) }, token),
  updateEndpoint: (token, id, payload) =>
    request(`/endpoints/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }, token),
  toggleEndpoint: (token, id, isActive) =>
    request(`/endpoints/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ is_active: isActive }),
    }, token),
  deleteEndpoint: (token, id) => request(`/endpoints/${id}`, { method: 'DELETE' }, token),
  getEndpointHistory: (token, id) => request(`/endpoints/${id}/history`, {}, token),
  getEndpointIncidents: (token, id) => request(`/endpoints/${id}/incidents`, {}, token),
};

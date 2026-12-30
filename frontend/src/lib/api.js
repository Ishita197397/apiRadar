const DEFAULT_API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function getApiBaseUrl() {
  return localStorage.getItem('apiradar_api_base') || DEFAULT_API_BASE;
}

export function setApiBaseUrl(url) {
  localStorage.setItem('apiradar_api_base', url.replace(/\/+$/, ''));
}

async function request(path, options = {}, token = null) {
  const baseUrl = getApiBaseUrl();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let res;
  try {
    res = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError(
      `Unable to reach apiRadar backend at ${baseUrl}. Ensure the server is running.`,
      0
    );
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(data.message || `Request failed with HTTP ${res.status}`, res.status);
  }
  return data;
}

export const apiClient = {
  health: () => request('/health'),

  signup: (email, password) =>
    request('/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  login: (email, password) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  getEndpoints: (token) => request('/endpoints', { method: 'GET' }, token),

  createEndpoint: (token, payload) =>
    request('/endpoints', { method: 'POST', body: JSON.stringify(payload) }, token),

  updateEndpoint: (token, id, payload) =>
    request(`/endpoints/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }, token),

  toggleEndpoint: (token, id, isActive) =>
    request(
      `/endpoints/${id}/status`,
      { method: 'PATCH', body: JSON.stringify({ is_active: isActive }) },
      token
    ),

  deleteEndpoint: (token, id) =>
    request(`/endpoints/${id}`, { method: 'DELETE' }, token),

  getEndpointHistory: (token, id) =>
    request(`/endpoints/${id}/history`, { method: 'GET' }, token),

  getEndpointIncidents: (token, id) =>
    request(`/endpoints/${id}/incidents`, { method: 'GET' }, token),
};

// Replace this with your actual deployed Render/Railway backend URL in production
const BACKEND_URL = 'https://iot-backend-placeholder.onrender.com';

const API_BASE = '/api/auth';
const TOKEN_KEY = 'mqtt_auth_token';
const USER_KEY = 'mqtt_user';

interface AuthResponse {
  token: string;
  user: { id: number; username: string; secret_code: string };
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getCurrentUser(): { id: number; username: string; secret_code: string } | null {
  const raw = localStorage.getItem(USER_KEY);
  return raw ? JSON.parse(raw) : null;
}

export function isAuthenticated(): boolean {
  return !!getToken();
}

export async function apiFetch(url: string, options: RequestInit = {}): Promise<any> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // Resolve absolute API URL when running on GitHub Pages
  const targetUrl = window.location.hostname.includes('github.io')
    ? `${BACKEND_URL}${url}`
    : url;

  const res = await fetch(targetUrl, {
    ...options,
    headers: {
      ...headers,
      ...(options.headers as Record<string, string> || {}),
    },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: `HTTP Error ${res.status}` }));
    throw new Error(err.error || 'Request failed');
  }
  return res.json();
}

export async function login(username: string, password: string): Promise<AuthResponse> {
  const data = await apiFetch(`${API_BASE}/login`, {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  localStorage.setItem(TOKEN_KEY, data.token);
  localStorage.setItem(USER_KEY, JSON.stringify(data.user));
  return data;
}

export async function register(username: string, password: string): Promise<AuthResponse> {
  const data = await apiFetch(`${API_BASE}/register`, {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  localStorage.setItem(TOKEN_KEY, data.token);
  localStorage.setItem(USER_KEY, JSON.stringify(data.user));
  return data;
}

export function logout(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export async function fetchProfile(): Promise<any> {
  const data = await apiFetch(`${API_BASE}/me`);
  localStorage.setItem(USER_KEY, JSON.stringify(data.user));
  return data.user;
}

export async function fetchUsers(): Promise<any[]> {
  return apiFetch(`${API_BASE}/users`);
}

export async function createUserAccount(username: string, password: string): Promise<any> {
  return apiFetch(`${API_BASE}/users`, {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
}

export async function deleteUserAccount(id: number): Promise<any> {
  return apiFetch(`${API_BASE}/users/${id}`, {
    method: 'DELETE',
  });
}

export async function regenerateSecret(id: number): Promise<string> {
  const res = await apiFetch(`${API_BASE}/users/${id}/regenerate`, {
    method: 'POST',
  });
  return res.secret_code;
}

export async function fetchBrokerStatus(): Promise<any> {
  return apiFetch('/api/broker/status');
}

import axios, { AxiosError, AxiosInstance } from 'axios';

import { useAuthStore } from '@/lib/auth/auth.store';
import { disconnectChatSocket } from '@/features/chat/chat.socket';

const BASE_URL = (import.meta.env.VITE_API_BASE_URL as string) ?? 'http://localhost:3000/api/v1';

// Origen del backend sin el prefijo /api/v1 (los archivos estáticos viven en /uploads).
export const ASSET_BASE = BASE_URL.replace(/\/api\/v\d+\/?$/, '');

/** Resuelve una ruta de imagen a URL absoluta. Acepta URLs http(s) o rutas /uploads. */
export function assetUrl(path?: string | null): string {
  if (!path) return '';
  if (/^https?:\/\//i.test(path) || path.startsWith('data:')) return path;
  return `${ASSET_BASE}${path.startsWith('/') ? '' : '/'}${path}`;
}

export const api: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshing: Promise<string | null> | null = null;

api.interceptors.response.use(
  (r) => r,
  async (error: AxiosError) => {
    const status = error.response?.status;
    const original = error.config;

    if (status !== 401 || !original || (original as { _retry?: boolean })._retry) {
      throw error;
    }

    (original as { _retry?: boolean })._retry = true;

    refreshing ??= refreshAccessToken().finally(() => {
      refreshing = null;
    });

    const newToken = await refreshing;
    if (!newToken) {
      disconnectChatSocket();
      useAuthStore.getState().clear();
      throw error;
    }

    original.headers = original.headers ?? {};
    (original.headers as Record<string, string>).Authorization = `Bearer ${newToken}`;
    return api(original);
  },
);

async function refreshAccessToken(): Promise<string | null> {
  const { refreshToken, setSession } = useAuthStore.getState();
  if (!refreshToken) return null;
  try {
    const response = await axios.post<{
      access_token: string;
      refresh_token: string;
      expires_in: number;
    }>(`${BASE_URL}/auth/refresh`, { refresh_token: refreshToken });
    setSession({
      accessToken: response.data.access_token,
      refreshToken: response.data.refresh_token,
      expiresIn: response.data.expires_in,
    });
    return response.data.access_token;
  } catch {
    return null;
  }
}

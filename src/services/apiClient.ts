import { ENV } from '../constants/env';

let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

export function clearAuthToken(): void {
  authToken = null;
}

/**
 * Resolves agent avatars/logos: returns absolute http(s) URLs as-is,
 * and prepends ENV.assetBaseUrl (https://aimall24.com) to relative paths.
 */
export function resolveAssetUrl(path?: string | null): string | null {
  if (!path) return null;
  const trimmed = path.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  const normalizedBase = ENV.assetBaseUrl.replace(/\/+$/, '');
  const normalizedPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${normalizedBase}${normalizedPath}`;
}

async function executeFetch<T>(
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  url: string,
  headers: Record<string, string>,
  body?: unknown
): Promise<{ data: T }> {
  const response = await fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await response.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text;
    }
  }

  if (!response.ok) {
    const errObj =
      typeof parsed === 'object' && parsed !== null
        ? (parsed as { error?: unknown; message?: unknown })
        : null;
    const errMsg =
      errObj && typeof errObj.error === 'string'
        ? errObj.error
        : errObj && typeof errObj.message === 'string'
          ? errObj.message
          : `HTTP ${response.status}`;
    throw new Error(errMsg);
  }

  return { data: parsed as T };
}

async function request<T>(
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  endpoint: string,
  body?: unknown
): Promise<{ data: T }> {
  const base = ENV.apiBaseUrl.replace(/\/+$/, '');
  const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${base}${path}`;

  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };

  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const maxAttempts = method === 'GET' ? 3 : 1;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await executeFetch<T>(method, url, headers, body);
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : '';
      const isTransientSocketError =
        msg.includes('SocketException') ||
        msg.includes('connection abort') ||
        msg.includes('Network request failed');

      if (attempt < maxAttempts && isTransientSocketError) {
        await new Promise((res) => setTimeout(res, 400 * attempt));
        continue;
      }
      throw err;
    }
  }

  throw lastError;
}

export const apiClient = {
  get<T = unknown>(endpoint: string): Promise<{ data: T }> {
    return request<T>('GET', endpoint);
  },
  post<T = unknown>(endpoint: string, body?: unknown): Promise<{ data: T }> {
    return request<T>('POST', endpoint, body);
  },
  put<T = unknown>(endpoint: string, body?: unknown): Promise<{ data: T }> {
    return request<T>('PUT', endpoint, body);
  },
  delete<T = unknown>(endpoint: string): Promise<{ data: T }> {
    return request<T>('DELETE', endpoint);
  },
};

import { useAuthStore } from '../store/authStore';

const BASE_URL = '/api';

interface FetchOptions extends RequestInit {
  headers?: Record<string, string>;
}

export const apiClient = {
  async get<T>(url: string, options?: FetchOptions): Promise<T> {
    return this.request<T>('GET', url, undefined, options);
  },

  async post<T>(url: string, body?: unknown, options?: FetchOptions): Promise<T> {
    return this.request<T>('POST', url, body, options);
  },

  async put<T>(url: string, body?: unknown, options?: FetchOptions): Promise<T> {
    return this.request<T>('PUT', url, body, options);
  },

  async delete<T>(url: string, options?: FetchOptions): Promise<T> {
    return this.request<T>('DELETE', url, undefined, options);
  },

  async request<T>(
    method: string,
    url: string,
    body?: unknown,
    options?: FetchOptions
  ): Promise<T> {
    const user = useAuthStore.getState().user;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...options?.headers,
    };

    if (user) {
      headers['X-User-ID'] = String(user.id);
      headers['X-User-Role'] = user.role;
    }

    const response = await fetch(`${BASE_URL}${url}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      ...options,
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return response.json();
  },
};

import { apiClient } from './client';
import type { User, UserRole } from '../types';
import { snakeToCamel, camelToSnake, convertTimestamps } from '../utils/transform';

interface LoginResponse {
  user: User;
  token: string;
}

interface UsersResponse {
  users: Record<string, unknown>[];
}

export const usersApi = {
  async login(userId: number): Promise<LoginResponse> {
    const body = camelToSnake({ userId });
    const response = await apiClient.post<Record<string, unknown>>('/login', body);
    const converted = snakeToCamel<LoginResponse>(convertTimestamps(response));
    return converted;
  },

  async getMe(): Promise<User> {
    const response = await apiClient.get<Record<string, unknown>>('/users/me');
    return snakeToCamel<User>(convertTimestamps(response));
  },

  async getUsers(role?: UserRole): Promise<User[]> {
    const params = new URLSearchParams();
    if (role) {
      params.append('role', role);
    }
    const queryString = params.toString() ? `?${params.toString()}` : '';
    const response = await apiClient.get<UsersResponse>(`/users${queryString}`);
    return response.users.map((u) => snakeToCamel<User>(convertTimestamps(u)));
  },

  async getPublicUsers(role?: UserRole): Promise<User[]> {
    const params = new URLSearchParams();
    if (role) {
      params.append('role', role);
    }
    const queryString = params.toString() ? `?${params.toString()}` : '';
    const response = await apiClient.get<UsersResponse>(`/users/public${queryString}`);
    return response.users.map((u) => snakeToCamel<User>(convertTimestamps(u)));
  },
};

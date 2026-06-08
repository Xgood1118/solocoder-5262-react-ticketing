import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User } from '../types';
import { usersApi } from '../api/users';

interface AuthState {
  user: User | null;
  token: string | null;
  login: (userId: number) => Promise<void>;
  loginWithUser: (user: User) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      login: async (userId: number) => {
        const response = await usersApi.login(userId);
        set({ user: response.user, token: response.token });
      },
      loginWithUser: (user: User) => set({ user, token: null }),
      logout: () => set({ user: null, token: null }),
    }),
    {
      name: 'auth-storage',
    }
  )
);

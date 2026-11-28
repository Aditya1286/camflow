import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface ThemeState {
  mode: 'dark' | 'light';
  toggleTheme: () => void;
  setMode: (mode: 'dark' | 'light') => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      mode: 'dark',
      toggleTheme: () =>
        set((state) => {
          const next = state.mode === 'dark' ? 'light' : 'dark';
          document.documentElement.classList.toggle('light', next === 'light');
          document.documentElement.classList.toggle('dark', next === 'dark');
          return { mode: next };
        }),
      setMode: (mode) => {
        document.documentElement.classList.toggle('light', mode === 'light');
        document.documentElement.classList.toggle('dark', mode === 'dark');
        set({ mode });
      },
    }),
    { name: 'campusflow-theme' },
  ),
);

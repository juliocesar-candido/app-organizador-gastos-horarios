import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Mode = 'dark' | 'light';

export type Colors = {
  bg: string;
  card: string;
  cardAlt: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  green: string;
  red: string;
  amber: string;
};

export const darkColors: Colors = {
  bg: '#0f1115',
  card: '#181b22',
  cardAlt: '#20242d',
  border: '#2a2f3a',
  text: '#f2f4f8',
  muted: '#8b93a3',
  accent: '#6c8cff',
  green: '#2fb36b',
  red: '#e5484d',
  amber: '#f5a524',
};

export const lightColors: Colors = {
  bg: '#f3f5f9',
  card: '#ffffff',
  cardAlt: '#eceff5',
  border: '#d9dee8',
  text: '#161a22',
  muted: '#667085',
  accent: '#4f6df5',
  green: '#1f9d5b',
  red: '#d92d34',
  amber: '#c27803',
};

type Ctx = { mode: Mode; colors: Colors; setMode: (m: Mode) => void };

const ThemeContext = createContext<Ctx>({ mode: 'dark', colors: darkColors, setMode: () => {} });

const KEY = 'pref:theme';

// Sem JSX de propósito: o arquivo continua .ts e substitui o theme.ts antigo sem sobrar duplicata.
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<Mode>('dark');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => {
        if (v === 'light' || v === 'dark') setModeState(v);
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  const setMode = useCallback((m: Mode) => {
    setModeState(m);
    AsyncStorage.setItem(KEY, m).catch(() => {});
  }, []);

  const value = useMemo<Ctx>(
    () => ({ mode, colors: mode === 'dark' ? darkColors : lightColors, setMode }),
    [mode, setMode],
  );

  if (!loaded) return createElement(View, { style: { flex: 1, backgroundColor: darkColors.bg } });
  return createElement(ThemeContext.Provider, { value }, children);
}

export function useTheme(): Ctx {
  return useContext(ThemeContext);
}

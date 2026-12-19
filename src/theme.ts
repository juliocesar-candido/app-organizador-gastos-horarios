import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Mode = 'dark' | 'light'; // claro/escuro base (barra de status etc.)
export type ThemeId = 'dark' | 'light' | 'ocean' | 'forest' | 'sunset' | 'sakura' | 'neon';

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

export type ThemeDef = { id: ThemeId; name: string; emoji: string; mode: Mode; colors: Colors };

// Para criar um tema novo: adicione o id em ThemeId, uma entrada aqui e (se for pago) o preço em src/lib/shop.ts.
export const THEMES: ThemeDef[] = [
  { id: 'dark', name: 'Escuro', emoji: '🌙', mode: 'dark', colors: darkColors },
  { id: 'light', name: 'Claro', emoji: '☀️', mode: 'light', colors: lightColors },
  {
    id: 'ocean', name: 'Oceano', emoji: '🌊', mode: 'dark',
    colors: { bg: '#08141f', card: '#0f2233', cardAlt: '#16304a', border: '#1f405f', text: '#eaf4fb', muted: '#7fa0b8', accent: '#38bdf8', green: '#34d399', red: '#f87171', amber: '#fbbf24' },
  },
  {
    id: 'forest', name: 'Floresta', emoji: '🌲', mode: 'dark',
    colors: { bg: '#0c1410', card: '#14211a', cardAlt: '#1c3024', border: '#28402f', text: '#eef5ee', muted: '#86a08c', accent: '#3fb56b', green: '#34c26b', red: '#f87171', amber: '#fbbf24' },
  },
  {
    id: 'sunset', name: 'Pôr do sol', emoji: '🌅', mode: 'dark',
    colors: { bg: '#1a1020', card: '#271730', cardAlt: '#34203f', border: '#47294f', text: '#fdf0ea', muted: '#b79aaa', accent: '#ff7a45', green: '#4ade80', red: '#fb7185', amber: '#fbbf24' },
  },
  {
    id: 'sakura', name: 'Sakura', emoji: '🌸', mode: 'light',
    colors: { bg: '#fdf2f5', card: '#ffffff', cardAlt: '#fbe4eb', border: '#f2cbd6', text: '#3a1d28', muted: '#8f6676', accent: '#e0457b', green: '#1f9d5b', red: '#d92d34', amber: '#c27803' },
  },
  {
    id: 'neon', name: 'Neon', emoji: '🔮', mode: 'dark',
    colors: { bg: '#07060d', card: '#110e1f', cardAlt: '#1a1530', border: '#2b2250', text: '#f4f0ff', muted: '#8d84b5', accent: '#a855f7', green: '#22e3a0', red: '#ff4d6d', amber: '#ffd23f' },
  },
];

export function getTheme(id: string): ThemeDef {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}

type Ctx = {
  themeId: ThemeId;
  mode: Mode;
  colors: Colors;
  setThemeId: (id: ThemeId) => void;
  setMode: (m: Mode) => void; // atalho: escolhe o tema Escuro ou Claro
};

const ThemeContext = createContext<Ctx>({
  themeId: 'dark',
  mode: 'dark',
  colors: darkColors,
  setThemeId: () => {},
  setMode: () => {},
});

const KEY = 'pref:theme';

// Sem JSX de propósito: o arquivo continua .ts.
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [themeId, setThemeIdState] = useState<ThemeId>('dark');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => {
        if (v && THEMES.some((t) => t.id === v)) setThemeIdState(v as ThemeId);
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  const setThemeId = useCallback((id: ThemeId) => {
    setThemeIdState(id);
    AsyncStorage.setItem(KEY, id).catch(() => {});
  }, []);

  const value = useMemo<Ctx>(() => {
    const def = getTheme(themeId);
    return { themeId, mode: def.mode, colors: def.colors, setThemeId, setMode: (m) => setThemeId(m) };
  }, [themeId, setThemeId]);

  if (!loaded) return createElement(View, { style: { flex: 1, backgroundColor: darkColors.bg } });
  return createElement(ThemeContext.Provider, { value }, children);
}

export function useTheme(): Ctx {
  return useContext(ThemeContext);
}

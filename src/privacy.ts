import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { compactBRL, formatBRL } from './lib/money';

const KEY = 'pref:hideValues';
const HIDDEN_TEXT = 'R$ ••••';

type Ctx = { hidden: boolean; toggle: () => void };

const PrivacyContext = createContext<Ctx>({ hidden: false, toggle: () => {} });

export function PrivacyProvider({ children }: { children: ReactNode }) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => {
        if (v === '1') setHidden(true);
      })
      .catch(() => {});
  }, []);

  const toggle = useCallback(() => {
    setHidden((h) => {
      AsyncStorage.setItem(KEY, h ? '0' : '1').catch(() => {});
      return !h;
    });
  }, []);

  const value = useMemo(() => ({ hidden, toggle }), [hidden, toggle]);
  return createElement(PrivacyContext.Provider, { value }, children);
}

// fmt: valor completo (R$ 1.234,56) | compact: valor curto do calendário (12, 1,2k)
export function usePrivacy() {
  const { hidden, toggle } = useContext(PrivacyContext);
  return useMemo(
    () => ({
      hidden,
      toggle,
      fmt: (cents: number) => (hidden ? HIDDEN_TEXT : formatBRL(cents)),
      compact: (cents: number) => (hidden ? '•' : compactBRL(cents)),
    }),
    [hidden, toggle],
  );
}

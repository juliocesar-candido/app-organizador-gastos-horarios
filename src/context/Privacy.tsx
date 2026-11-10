import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setMoneyHidden } from '../lib/money';

// Modo "olhinho": esconde todos os valores em reais do app.
type Ctx = { hidden: boolean; setHidden: (v: boolean) => void; toggleHidden: () => void };

const PrivacyContext = createContext<Ctx>({ hidden: false, setHidden: () => {}, toggleHidden: () => {} });
const KEY = 'pref:hidden';

export function PrivacyProvider({ children }: { children: React.ReactNode }) {
  const [hidden, setHiddenState] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => {
        if (v === '1') setHiddenState(true);
      })
      .catch(() => {});
  }, []);

  // atualiza a flag lida por formatBRL antes de os filhos renderizarem
  setMoneyHidden(hidden);

  const setHidden = useCallback((v: boolean) => {
    setHiddenState(v);
    AsyncStorage.setItem(KEY, v ? '1' : '0').catch(() => {});
  }, []);

  const value = useMemo<Ctx>(
    () => ({ hidden, setHidden, toggleHidden: () => setHidden(!hidden) }),
    [hidden, setHidden],
  );

  return <PrivacyContext.Provider value={value}>{children}</PrivacyContext.Provider>;
}

export function usePrivacy(): Ctx {
  return useContext(PrivacyContext);
}

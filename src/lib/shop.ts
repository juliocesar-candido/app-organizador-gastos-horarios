import { supabase } from './supabase';
import { THEMES, type ThemeDef } from '../theme';

// Preço em moedas de cada tema. Quem não está aqui é grátis (Escuro e Claro).
export const THEME_PRICES: Record<string, number> = {
  ocean: 80,
  forest: 80,
  sunset: 150,
  sakura: 150,
  neon: 250,
};

export type ShopTheme = ThemeDef & { price: number };

export const SHOP_THEMES: ShopTheme[] = THEMES.map((t) => ({ ...t, price: THEME_PRICES[t.id] ?? 0 }));

// Ids dos itens que você já comprou (vêm do livro-caixa: ref 'buy:<id>').
export async function fetchOwned(): Promise<string[]> {
  const res = await supabase.from('coin_ledger').select('ref').like('ref', 'buy:%');
  if (res.error) throw new Error(res.error.message);
  return (res.data ?? []).map((r: { ref: string }) => r.ref.slice(4));
}

export async function buyItem(id: string, price: number): Promise<void> {
  const res = await supabase.rpc('buy_item', { p_item: id, p_price: price });
  if (res.error) throw new Error(res.error.message);
}

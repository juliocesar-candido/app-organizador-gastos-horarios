export type Category = { id: string; label: string; emoji: string; color: string };

export const CATEGORIES: Category[] = [
  { id: 'alimentacao', label: 'Alimentação', emoji: '🍔', color: '#f5a524' },
  { id: 'transporte', label: 'Transporte', emoji: '🚌', color: '#6c8cff' },
  { id: 'lazer', label: 'Lazer', emoji: '🎮', color: '#b36cff' },
  { id: 'moradia', label: 'Moradia', emoji: '🏠', color: '#2fb36b' },
  { id: 'saude', label: 'Saúde', emoji: '💊', color: '#e5484d' },
  { id: 'educacao', label: 'Educação', emoji: '📚', color: '#3ec1d3' },
  { id: 'compras', label: 'Compras', emoji: '🛍️', color: '#ff7ac6' },
  { id: 'contas', label: 'Contas', emoji: '🧾', color: '#9aa5b8' },
  { id: 'outros', label: 'Outros', emoji: '📦', color: '#8b93a3' },
];

export function categoryOf(id: string): Category {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];
}

export const METHOD_LABEL = { pix_debito: 'Pix/Débito', credito: 'Crédito' } as const;

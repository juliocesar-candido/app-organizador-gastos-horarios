// Modo "olhinho": quando ligado, nenhum valor em reais aparece na tela.
let hidden = false;
export function setMoneyHidden(v: boolean) {
  hidden = v;
}

export function formatBRL(cents: number): string {
  if (hidden) return 'R$ ••••';
  const neg = cents < 0;
  const abs = Math.abs(cents);
  const reais = Math.floor(abs / 100);
  const cs = abs % 100;
  const withDots = String(reais).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${neg ? '-' : ''}R$ ${withDots},${String(cs).padStart(2, '0')}`;
}

// Versão curta para caber na célula do calendário: 12, 85, 1,2k
export function compactBRL(cents: number): string {
  if (hidden) return '•••';
  const r = cents / 100;
  if (r >= 1000) return `${(r / 1000).toFixed(1).replace('.', ',')}k`;
  return String(Math.round(r));
}

// Aceita "12,50", "12.50", "1.500,00", "1500" ... e devolve centavos (ou null se inválido)
export function parseMoneyToCents(raw: string): number | null {
  let s = raw.replace(/[^\d.,]/g, '');
  if (!s) return null;
  if (s.includes(',')) {
    s = s.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
    s = s.replace(/\./g, ''); // 1.500 -> 1500
  }
  const n = Number(s);
  if (!isFinite(n) || n <= 0) return null;
  const cents = Math.round(n * 100);
  return cents > 2_000_000_000 ? null : cents;
}

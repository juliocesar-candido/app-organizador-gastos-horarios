import { diffDays, parseISO, toISO } from './dates';
import { formatBRL } from './money';
import type { Card, Expense, Payment } from '../expenseTypes';

// Regra usada: uma compra entra na primeira fatura que fecha DEPOIS do dia da compra.
// Ou seja, comprar no próprio dia do fechamento já cai na fatura seguinte
// (é o "melhor dia de compra" da maioria dos bancos).

// Dia `day` do mês `month` (1-12, pode estourar para 0 ou 13+), limitado ao último dia do mês.
function dateInMonth(year: number, month: number, day: number): string {
  const base = new Date(year, month - 1, 1);
  const y = base.getFullYear();
  const m = base.getMonth();
  const last = new Date(y, m + 1, 0).getDate();
  return toISO(new Date(y, m, Math.min(day, last)));
}

export function nextClosingAfter(dateISO: string, closingDay: number): string {
  const d = parseISO(dateISO);
  const same = dateInMonth(d.getFullYear(), d.getMonth() + 1, closingDay);
  return same > dateISO ? same : dateInMonth(d.getFullYear(), d.getMonth() + 2, closingDay);
}

export function dueAfterClosing(closingISO: string, dueDay: number): string {
  const d = parseISO(closingISO);
  const same = dateInMonth(d.getFullYear(), d.getMonth() + 1, dueDay);
  return same > closingISO ? same : dateInMonth(d.getFullYear(), d.getMonth() + 2, dueDay);
}

export type InvoiceStatus = 'open' | 'closed' | 'paid';

export type Invoice = {
  key: string;
  card: Card;
  closing: string;
  due: string;
  total: number; // centavos
  items: Expense[];
  status: InvoiceStatus;
};

export function buildInvoices(cards: Card[], credit: Expense[], payments: Payment[], today: string): Invoice[] {
  const paid = new Set(payments.map((p) => `${p.card_id}|${p.closing_date}`));
  const cardMap = new Map(cards.map((c) => [c.id, c]));
  const map = new Map<string, Invoice>();

  const ensure = (card: Card, closing: string): Invoice => {
    const key = `${card.id}|${closing}`;
    let inv = map.get(key);
    if (!inv) {
      const status: InvoiceStatus = paid.has(key) ? 'paid' : closing <= today ? 'closed' : 'open';
      inv = { key, card, closing, due: dueAfterClosing(closing, card.due_day), total: 0, items: [], status };
      map.set(key, inv);
    }
    return inv;
  };

  for (const e of credit) {
    const card = e.card_id ? cardMap.get(e.card_id) : undefined;
    if (!card) continue;
    const inv = ensure(card, nextClosingAfter(e.date, card.closing_day));
    inv.items.push(e);
    inv.total += e.amount_cents;
  }

  // garante que todo cartão tenha a fatura aberta atual, mesmo zerada
  for (const c of cards) ensure(c, nextClosingAfter(today, c.closing_day));

  return [...map.values()];
}

export function owedByCard(invoices: Invoice[], cardId: string): number {
  return invoices
    .filter((i) => i.card.id === cardId && i.status !== 'paid')
    .reduce((sum, i) => sum + i.total, 0);
}

export function dueLabel(diff: number): string {
  if (diff === 0) return 'vence hoje';
  if (diff === 1) return 'vence amanhã';
  if (diff === -1) return 'venceu ontem';
  if (diff < -1) return `venceu há ${-diff} dias`;
  return `vence em ${diff} dias`;
}

function closeLabel(diff: number): string {
  return diff === 1 ? 'fecha amanhã' : `fecha em ${diff} dias`;
}

export type Notice = { id: string; title: string; detail: string; tone: 'red' | 'amber' | 'normal'; days: number };

export function buildNotices(invoices: Invoice[], today: string): Notice[] {
  const out: Notice[] = [];
  for (const inv of invoices) {
    if (inv.status === 'paid' || inv.total <= 0) continue;
    if (inv.status === 'closed') {
      const diff = diffDays(inv.due, today);
      if (diff <= 7) {
        out.push({
          id: inv.key,
          title: `Cartão ${inv.card.name}`,
          detail: `${formatBRL(inv.total)} · ${dueLabel(diff)}`,
          tone: diff < 0 ? 'red' : diff <= 1 ? 'amber' : 'normal',
          days: diff,
        });
      }
    } else {
      const diff = diffDays(inv.closing, today);
      if (diff >= 1 && diff <= 3) {
        out.push({
          id: inv.key,
          title: `Fatura ${inv.card.name}`,
          detail: `${formatBRL(inv.total)} até agora · ${closeLabel(diff)}`,
          tone: 'normal',
          days: diff + 100, // fechamentos aparecem depois dos vencimentos
        });
      }
    }
  }
  return out.sort((a, b) => a.days - b.days);
}

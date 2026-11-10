import { supabase } from './supabase';
import type { Card, Expense, PayMethod, Payment } from '../expenseTypes';

const EXPENSE_COLS = 'id,date,amount_cents,category,description,method,card_id';

function check<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

// ---------- Cartões ----------

export async function listCards(): Promise<Card[]> {
  const res = await supabase
    .from('cards')
    .select('id,name,closing_day,due_day,active')
    .eq('active', true)
    .order('created_at');
  return check(res) ?? [];
}

// Todos os cartões, inclusive os arquivados (o resumo do mês precisa deles)
export async function listAllCards(): Promise<Card[]> {
  const res = await supabase.from('cards').select('id,name,closing_day,due_day,active').order('created_at');
  return check(res) ?? [];
}

export async function addCard(c: { name: string; closing_day: number; due_day: number }) {
  check(await supabase.from('cards').insert(c).select('id'));
}

// Arquiva (não apaga) para o histórico de gastos continuar existindo
export async function archiveCard(cardId: string) {
  check(await supabase.from('cards').update({ active: false }).eq('id', cardId).select('id'));
}

// ---------- Gastos ----------

export async function fetchExpensesRange(from: string, to: string): Promise<Expense[]> {
  const res = await supabase
    .from('expenses')
    .select(EXPENSE_COLS)
    .gte('date', from)
    .lte('date', to)
    .order('date')
    .order('created_at');
  return check(res) ?? [];
}

export async function addExpense(e: {
  date: string;
  amount_cents: number;
  category: string;
  description: string | null;
  method: PayMethod;
  card_id: string | null;
}) {
  check(await supabase.from('expenses').insert(e).select('id'));
}

export async function addExpenses(
  rows: {
    date: string;
    amount_cents: number;
    category: string;
    description: string | null;
    method: PayMethod;
    card_id: string | null;
  }[],
) {
  check(await supabase.from('expenses').insert(rows).select('id'));
}

export async function moveExpense(id: string, date: string) {
  check(await supabase.from('expenses').update({ date }).eq('id', id).select('id'));
}

export async function deleteExpense(id: string) {
  check(await supabase.from('expenses').delete().eq('id', id).select('id'));
}

// Todas as compras no crédito (de qualquer mês): é com elas que as faturas são calculadas
export async function fetchCreditExpenses(): Promise<Expense[]> {
  const out: Expense[] = [];
  const page = 1000;
  for (let from = 0; ; from += page) {
    const res = await supabase
      .from('expenses')
      .select(EXPENSE_COLS)
      .eq('method', 'credito')
      .order('date')
      .range(from, from + page - 1);
    const rows = (check(res) ?? []) as Expense[];
    out.push(...rows);
    if (rows.length < page) break;
  }
  return out;
}

// ---------- Pagamento de faturas ----------

export async function fetchPayments(): Promise<Payment[]> {
  const res = await supabase.from('invoice_payments').select('card_id,closing_date');
  return check(res) ?? [];
}

export async function markInvoicePaid(cardId: string, closingDate: string) {
  check(
    await supabase
      .from('invoice_payments')
      .upsert({ card_id: cardId, closing_date: closingDate }, { onConflict: 'card_id,closing_date', ignoreDuplicates: true })
      .select('id'),
  );
}

export async function unmarkInvoicePaid(cardId: string, closingDate: string) {
  check(
    await supabase.from('invoice_payments').delete().eq('card_id', cardId).eq('closing_date', closingDate).select('id'),
  );
}

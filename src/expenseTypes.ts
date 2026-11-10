export type PayMethod = 'pix_debito' | 'credito';

export type Card = {
  id: string;
  name: string;
  closing_day: number;
  due_day: number;
  active: boolean;
};

export type Expense = {
  id: string;
  date: string; // YYYY-MM-DD
  amount_cents: number;
  category: string;
  description: string | null;
  method: PayMethod;
  card_id: string | null;
};

export type Payment = { card_id: string; closing_date: string };

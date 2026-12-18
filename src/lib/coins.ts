import { supabase } from './supabase';
import { todayISO } from './dates';

// Quanto cada coisa rende (mantenha igual ao SQL de retroativas em supabase/schema_moedas.sql)
export const COINS_PER_TASK = 5;
export const COINS_TIMER_EXTRA = 3;
export const COINS_PERFECT_DAY = 10;

type Entry = { amount: number; reason: string; ref: string };

// Cada evento tem um "ref" único: concluir, desmarcar e marcar de novo NÃO dá moeda duas vezes.
async function addEntries(entries: Entry[]) {
  if (entries.length === 0) return;
  const res = await supabase
    .from('coin_ledger')
    .upsert(entries, { onConflict: 'user_id,ref', ignoreDuplicates: true })
    .select('id');
  if (res.error) throw new Error(res.error.message);
}

export async function fetchBalance(): Promise<number> {
  const res = await supabase.rpc('coin_balance');
  if (res.error) throw new Error(res.error.message);
  return Number(res.data ?? 0);
}

// Chamado depois que uma meta é marcada como feita.
export async function awardForTask(taskId: string): Promise<void> {
  const t = await supabase.from('tasks').select('date,timer_minutes').eq('id', taskId).single();
  if (t.error || !t.data) return;
  const { date, timer_minutes } = t.data as { date: string; timer_minutes: number | null };

  const entries: Entry[] = [{ amount: COINS_PER_TASK, reason: 'task', ref: `task:${taskId}` }];
  if (timer_minutes) entries.push({ amount: COINS_TIMER_EXTRA, reason: 'timer_bonus', ref: `timer:${taskId}` });

  // dia perfeito: todas as metas do dia feitas (só dias até hoje)
  if (date <= todayISO()) {
    const pending = await supabase
      .from('tasks')
      .select('id', { count: 'exact', head: true })
      .eq('date', date)
      .eq('done', false);
    if (!pending.error && pending.count === 0) {
      entries.push({ amount: COINS_PERFECT_DAY, reason: 'perfect_day', ref: `perfect:${date}` });
    }
  }
  await addEntries(entries);
}

import { supabase } from './supabase';
import { addDays, diffDays, todayISO } from './dates';
import type { Habit, Task } from '../types';
import type { StatRow } from './gamification';
import { awardForTask } from './coins';

const TASK_COLS = 'id,habit_id,title,date,time,timer_minutes,done,done_at';

function check<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

// ---------- Hábitos (tarefas diárias) ----------

export async function listHabits(): Promise<Habit[]> {
  const res = await supabase
    .from('habits')
    .select('id,title,time,timer_minutes,start_date,active')
    .eq('active', true)
    .order('created_at');
  return check(res) ?? [];
}

export async function addHabit(h: {
  title: string;
  time: string | null;
  timer_minutes: number | null;
  start_date: string;
}) {
  const res = await supabase.from('habits').insert(h).select().single();
  return check(res);
}

export async function removeHabit(habitId: string) {
  // desativa o hábito e apaga só as tarefas futuras ainda não feitas (o histórico fica)
  check(await supabase.from('habits').update({ active: false }).eq('id', habitId).select());
  check(
    await supabase
      .from('tasks')
      .delete()
      .eq('habit_id', habitId)
      .eq('done', false)
      .gte('date', todayISO())
      .select(),
  );
}

// Cria as tarefas dos hábitos para os dias de um intervalo (até 60 dias à frente).
export async function ensureHabitTasks(from: string, to: string) {
  const habits = await listHabits();
  if (habits.length === 0) return;
  const horizon = addDays(todayISO(), 60);
  const end = to < horizon ? to : horizon;

  const rows: Omit<Task, 'id' | 'done' | 'done_at'>[] = [];
  for (const h of habits) {
    const start = from > h.start_date ? from : h.start_date;
    const n = diffDays(end, start);
    for (let i = 0; i <= n; i++) {
      rows.push({
        habit_id: h.id,
        title: h.title,
        date: addDays(start, i),
        time: h.time,
        timer_minutes: h.timer_minutes,
      });
    }
  }
  if (rows.length === 0) return;
  check(
    await supabase.from('tasks').upsert(rows, { onConflict: 'habit_id,date', ignoreDuplicates: true }).select('id'),
  );
}

// ---------- Tarefas ----------

export async function fetchRange(from: string, to: string): Promise<Task[]> {
  const res = await supabase
    .from('tasks')
    .select(TASK_COLS)
    .gte('date', from)
    .lte('date', to)
    .order('date')
    .order('time', { nullsFirst: false })
    .order('created_at');
  return check(res) ?? [];
}

// Prioridade: o que está mais perto de hoje (hoje, amanhã, sexta...).
// As atrasadas só ocupam as vagas que sobrarem, da mais recente para a mais antiga.
export async function fetchUpcoming(limit = 3): Promise<Task[]> {
  const today = todayISO();
  const ahead =
    check(
      await supabase
        .from('tasks')
        .select(TASK_COLS)
        .eq('done', false)
        .gte('date', today)
        .lte('date', addDays(today, 30))
        .order('date')
        .order('time', { nullsFirst: false })
        .limit(limit),
    ) ?? [];
  if (ahead.length >= limit) return ahead;

  const late =
    check(
      await supabase
        .from('tasks')
        .select(TASK_COLS)
        .eq('done', false)
        .lt('date', today)
        .order('date', { ascending: false })
        .limit(limit - ahead.length),
    ) ?? [];
  return [...ahead, ...late];
}

export async function addTask(t: {
  title: string;
  date: string;
  time: string | null;
  timer_minutes: number | null;
}) {
  check(await supabase.from('tasks').insert(t).select('id'));
}

export async function setDone(taskId: string, done: boolean) {
  check(
    await supabase
      .from('tasks')
      .update({ done, done_at: done ? new Date().toISOString() : null })
      .eq('id', taskId)
      .select('id'),
  );
  // moedas: se falhar (ex.: tabela ainda não criada), a meta continua marcada normalmente
  if (done) {
    try {
      await awardForTask(taskId);
    } catch {}
  }
}

export async function moveTask(taskId: string, date: string) {
  check(await supabase.from('tasks').update({ date }).eq('id', taskId).select('id'));
}

export async function deleteTask(taskId: string) {
  check(await supabase.from('tasks').delete().eq('id', taskId).select('id'));
}

// Todas as tarefas (só 3 colunas) para calcular pontos, nível e sequência.
export async function fetchStatRows(): Promise<StatRow[]> {
  const out: StatRow[] = [];
  const page = 1000;
  for (let from = 0; ; from += page) {
    const res = await supabase
      .from('tasks')
      .select('date,done,timer_minutes')
      .lte('date', todayISO())
      .order('date')
      .range(from, from + page - 1);
    const rows = (check(res) ?? []) as StatRow[];
    out.push(...rows);
    if (rows.length < page) break;
  }
  return out;
}

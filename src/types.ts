export type Task = {
  id: string;
  habit_id: string | null;
  title: string;
  date: string; // YYYY-MM-DD
  time: string | null; // HH:MM
  timer_minutes: number | null;
  done: boolean;
  done_at: string | null;
};

export type Habit = {
  id: string;
  title: string;
  time: string | null;
  timer_minutes: number | null;
  start_date: string;
  active: boolean;
};

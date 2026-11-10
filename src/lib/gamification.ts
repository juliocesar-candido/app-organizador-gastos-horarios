import { addDays, todayISO } from './dates';

export type StatRow = { date: string; done: boolean; timer_minutes: number | null };

export const POINTS_PER_TASK = 10;
export const POINTS_TIMER_EXTRA = 5;
export const POINTS_PERFECT_DAY = 20;
const POINTS_PER_LEVEL = 150;

const RANKS = [
  'Iniciante',
  'Aprendiz',
  'Focado',
  'Disciplinado',
  'Imparável',
  'Mestre da Rotina',
  'Lenda',
];

export type Badge = { id: string; emoji: string; name: string; unlocked: boolean; hint: string };

export type Stats = {
  points: number;
  level: number;
  rank: string;
  levelProgress: number; // 0..1
  pointsToNext: number;
  streak: number;
  bestStreak: number;
  perfectDays: number;
  badges: Badge[];
};

// Cor do dia: 0% = vermelho, 100% = verde
export function colorForPct(pct: number): string {
  const hue = Math.round((Math.max(0, Math.min(100, pct)) / 100) * 120);
  return `hsl(${hue}, 70%, 42%)`;
}

export type DaySummary = { total: number; done: number; pct: number };

export function summarizeByDay(rows: { date: string; done: boolean }[]): Record<string, DaySummary> {
  const map: Record<string, DaySummary> = {};
  for (const r of rows) {
    const s = (map[r.date] ??= { total: 0, done: 0, pct: 0 });
    s.total += 1;
    if (r.done) s.done += 1;
  }
  for (const k of Object.keys(map)) {
    map[k].pct = Math.round((map[k].done / map[k].total) * 100);
  }
  return map;
}

export function computeStats(rows: StatRow[], today: string = todayISO()): Stats {
  const byDay = summarizeByDay(rows);

  let points = 0;
  for (const r of rows) {
    if (r.done) points += POINTS_PER_TASK + (r.timer_minutes ? POINTS_TIMER_EXTRA : 0);
  }

  const perfect = (d: string) => {
    const s = byDay[d];
    return !!s && s.total > 0 && s.done === s.total;
  };

  const perfectDates = Object.keys(byDay)
    .filter((d) => d <= today && perfect(d))
    .sort();
  const perfectDays = perfectDates.length;
  points += perfectDays * POINTS_PERFECT_DAY;

  // sequência atual: hoje conta se já estiver completo; senão começa de ontem
  let cursor = perfect(today) ? today : addDays(today, -1);
  let streak = 0;
  while (perfect(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }

  // melhor sequência
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of perfectDates) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }

  const level = Math.floor(points / POINTS_PER_LEVEL) + 1;
  const inLevel = points % POINTS_PER_LEVEL;
  const rank = RANKS[Math.min(level - 1, RANKS.length - 1)];

  const doneCount = rows.filter((r) => r.done).length;
  const badges: Badge[] = [
    { id: 'first', emoji: '🌱', name: 'Primeiro passo', unlocked: doneCount >= 1, hint: 'Conclua 1 meta' },
    { id: 'p10', emoji: '🔟', name: '10 metas', unlocked: doneCount >= 10, hint: 'Conclua 10 metas' },
    { id: 'perfect1', emoji: '⭐', name: 'Dia perfeito', unlocked: perfectDays >= 1, hint: 'Cumpra 100% de um dia' },
    { id: 's3', emoji: '🔥', name: '3 dias seguidos', unlocked: best >= 3, hint: 'Sequência de 3 dias perfeitos' },
    { id: 's7', emoji: '🏆', name: 'Semana perfeita', unlocked: best >= 7, hint: 'Sequência de 7 dias perfeitos' },
    { id: 's30', emoji: '👑', name: 'Mês de ouro', unlocked: best >= 30, hint: 'Sequência de 30 dias perfeitos' },
    { id: 'p500', emoji: '💎', name: '500 pontos', unlocked: points >= 500, hint: 'Chegue a 500 pontos' },
    { id: 'p2000', emoji: '🚀', name: '2000 pontos', unlocked: points >= 2000, hint: 'Chegue a 2000 pontos' },
  ];

  return {
    points,
    level,
    rank,
    levelProgress: inLevel / POINTS_PER_LEVEL,
    pointsToNext: POINTS_PER_LEVEL - inLevel,
    streak,
    bestStreak: best,
    perfectDays,
    badges,
  };
}

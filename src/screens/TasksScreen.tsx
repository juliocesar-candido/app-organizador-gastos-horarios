import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Calendar } from 'react-native-calendars';
import '../lib/calendarLocale';
import type { DateData } from 'react-native-calendars';
import type { Task } from '../types';
import * as api from '../lib/api';
import { addDays, monthRange, todayISO } from '../lib/dates';
import { colorForPct, computeStats, summarizeByDay } from '../lib/gamification';
import NoticeBoard from '../components/NoticeBoard';
import StatsCard from '../components/StatsCard';
import DayModal from '../components/DayModal';
import TimerModal from '../components/TimerModal';
import { useTheme, type Colors } from '../theme';

type DayCellProps = {
  date?: DateData;
  state?: string;
  onPress?: (d?: DateData) => void;
};

export default function TasksScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const now = new Date();
  const [ym, setYm] = useState({ year: now.getFullYear(), month: now.getMonth() + 1 });
  const [monthTasks, setMonthTasks] = useState<Task[]>([]);
  const [upcoming, setUpcoming] = useState<Task[]>([]);
  const [statRows, setStatRows] = useState<Awaited<ReturnType<typeof api.fetchStatRows>>>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [timerTask, setTimerTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const today = todayISO();

  const load = useCallback(async () => {
    try {
      const { from, to } = monthRange(ym.year, ym.month);
      const start = from < today ? from : today;
      const horizon = addDays(today, 60);
      await api.ensureHabitTasks(start, to > horizon ? to : horizon);
      const [m, u, s] = await Promise.all([api.fetchRange(from, to), api.fetchUpcoming(3), api.fetchStatRows()]);
      setMonthTasks(m);
      setUpcoming(u);
      setStatRows(s);
    } catch (e) {
      Alert.alert('Erro ao carregar', e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [ym.year, ym.month, today]);

  useEffect(() => {
    load();
  }, [load]);

  const summaries = useMemo(() => summarizeByDay(monthTasks), [monthTasks]);
  const stats = useMemo(() => computeStats(statRows, today), [statRows, today]);
  const dayTasks = useMemo(() => monthTasks.filter((t) => t.date === selected), [monthTasks, selected]);

  const DayCell = useCallback(
    ({ date, state, onPress }: DayCellProps) => {
      if (!date) return <View />;
      const s = summaries[date.dateString];
      const isToday = date.dateString === today;
      const past = date.dateString <= today;
      const colored = !!s && past;
      return (
        <Pressable onPress={() => onPress?.(date)} style={styles.cellWrap}>
          <View
            style={[
              styles.cell,
              colored && { backgroundColor: colorForPct(s.pct) },
              isToday && styles.cellToday,
              state === 'disabled' && { opacity: 0.3 },
            ]}
          >
            <Text style={[styles.cellNum, colored && { color: '#fff', fontWeight: '800' }]}>{date.day}</Text>
            {s && (
              <Text style={[styles.cellPct, colored && { color: '#fff' }]}>
                {past ? `${s.pct}%` : `${s.total}`}
              </Text>
            )}
          </View>
        </Pressable>
      );
    },
    [summaries, today, styles],
  );

  async function handleToggle(task: Task) {
    try {
      await api.setDone(task.id, !task.done);
      await load();
    } catch (e) {
      Alert.alert('Erro', e instanceof Error ? e.message : String(e));
    }
  }

  async function handleTimerComplete(task: Task) {
    setTimerTask(null);
    try {
      await api.setDone(task.id, true);
      await load();
    } catch (e) {
      Alert.alert('Erro', e instanceof Error ? e.message : String(e));
    }
  }

  async function handleDelete(task: Task) {
    await api.deleteTask(task.id);
    await load();
  }

  // meta que se repete: apagar só o dia faria ela reaparecer, então para-se a repetição
  async function handleStopRepeat(task: Task) {
    if (!task.habit_id) return;
    await api.removeHabit(task.habit_id);
    await load();
  }

  async function handleCopy(task: Task, date: string) {
    await api.addTask({ title: task.title, date, time: task.time, timer_minutes: task.timer_minutes });
    await load();
  }

  async function handleMove(task: Task, date: string) {
    await api.moveTask(task.id, date);
    await load();
  }

  async function handleAdd(data: { title: string; time: string | null; timer_minutes: number | null; repeat: boolean }) {
    if (!selected) return;
    if (data.repeat) {
      const start = selected >= today ? selected : today;
      await api.addHabit({
        title: data.title,
        time: data.time,
        timer_minutes: data.timer_minutes,
        start_date: start,
      });
    } else {
      await api.addTask({
        title: data.title,
        date: selected,
        time: data.time,
        timer_minutes: data.timer_minutes,
      });
    }
    await load();
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  return (
    <>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={colors.accent}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
          />
        }
      >
        <NoticeBoard tasks={upcoming} />
        <View style={{ height: 12 }} />
        <StatsCard stats={stats} />
        <View style={{ height: 12 }} />

        <View style={styles.calendarCard}>
          <Calendar
            key={`${ym.year}-${ym.month}-${colors.bg}`}
            current={`${ym.year}-${String(ym.month).padStart(2, '0')}-01`}
            firstDay={0}
            hideExtraDays
            enableSwipeMonths
            onMonthChange={(d: DateData) => setYm({ year: d.year, month: d.month })}
            onDayPress={(d: DateData) => setSelected(d.dateString)}
            dayComponent={DayCell}
            theme={{
              calendarBackground: colors.card,
              monthTextColor: colors.text,
              arrowColor: colors.accent,
              textSectionTitleColor: colors.muted,
              textMonthFontWeight: '800',
            }}
          />
        </View>
        <Text style={styles.legend}>Dias passados: vermelho = 0% das metas, verde = 100%.</Text>
      </ScrollView>

      <DayModal
        date={selected}
        tasks={dayTasks}
        onClose={() => setSelected(null)}
        onToggle={handleToggle}
        onOpenTimer={setTimerTask}
        onDelete={handleDelete}
        onStopRepeat={handleStopRepeat}
        onCopy={handleCopy}
        onMove={handleMove}
        onAdd={handleAdd}
      />
      <TimerModal task={timerTask} onClose={() => setTimerTask(null)} onComplete={handleTimerComplete} />
    </>
  );
}

const makeStyles = (colors: Colors) => StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  content: { padding: 16, paddingBottom: 40 },
  calendarCard: { backgroundColor: colors.card, borderRadius: 16, padding: 6, borderColor: colors.border, borderWidth: 1 },
  legend: { color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: 10 },
  cellWrap: { alignItems: 'center', justifyContent: 'center', height: 46, width: 44 },
  cell: { width: 40, height: 42, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  cellToday: { borderWidth: 2, borderColor: colors.accent },
  cellNum: { color: colors.text, fontSize: 15 },
  cellPct: { color: colors.muted, fontSize: 9, marginTop: 1 },
});

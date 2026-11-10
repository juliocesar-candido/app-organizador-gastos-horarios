import React, { useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { Task } from '../types';
import { prettyDate } from '../lib/dates';
import ItemActions from './ItemActions';
import { useTheme, type Colors } from '../theme';

type Props = {
  date: string | null;
  tasks: Task[];
  onClose: () => void;
  onToggle: (task: Task) => void;
  onOpenTimer: (task: Task) => void;
  onDelete: (task: Task) => Promise<void>;
  onStopRepeat: (task: Task) => Promise<void>;
  onCopy: (task: Task, date: string) => Promise<void>;
  onMove: (task: Task, date: string) => Promise<void>;
  onAdd: (data: {
    title: string;
    time: string | null;
    timer_minutes: number | null;
    repeat: boolean;
  }) => Promise<void>;
};

function normalizeTime(raw: string): string | null | 'invalid' {
  const t = raw.trim();
  if (!t) return null;
  const m = t.match(/^(\d{1,2})(?::?(\d{2}))?$/);
  if (!m) return 'invalid';
  const h = Number(m[1]);
  const min = Number(m[2] ?? '0');
  if (h > 23 || min > 59) return 'invalid';
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

export default function DayModal({
  date,
  tasks,
  onClose,
  onToggle,
  onOpenTimer,
  onDelete,
  onStopRepeat,
  onCopy,
  onMove,
  onAdd,
}: Props) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('');
  const [timerMin, setTimerMin] = useState('');
  const [repeat, setRepeat] = useState(false);
  const [saving, setSaving] = useState(false);
  const [actionTask, setActionTask] = useState<Task | null>(null);

  if (!date) return null;

  async function submit() {
    if (!title.trim()) return;
    const t = normalizeTime(time);
    if (t === 'invalid') {
      Alert.alert('Horário inválido', 'Use o formato 14:30 ou deixe em branco.');
      return;
    }
    const tm = timerMin.trim() ? parseInt(timerMin, 10) : null;
    if (tm !== null && (isNaN(tm) || tm <= 0 || tm > 600)) {
      Alert.alert('Temporizador inválido', 'Informe os minutos (ex.: 15) ou deixe em branco.');
      return;
    }
    setSaving(true);
    try {
      await onAdd({ title: title.trim(), time: t, timer_minutes: tm, repeat });
      setTitle('');
      setTime('');
      setTimerMin('');
      setRepeat(false);
    } catch (e) {
      Alert.alert('Erro ao salvar', e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  }

  const done = tasks.filter((t) => t.done).length;
  const at = actionTask;

  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.sheet}>
          <View style={styles.headRow}>
            <View>
              <Text style={styles.title}>{prettyDate(date)}</Text>
              <Text style={styles.sub}>
                {tasks.length === 0 ? 'Nenhuma meta ainda' : `${done} de ${tasks.length} metas concluídas`}
              </Text>
            </View>
            <Pressable onPress={onClose} hitSlop={12}>
              <Text style={styles.x}>✕</Text>
            </Pressable>
          </View>

          <ScrollView style={{ maxHeight: 280 }} keyboardShouldPersistTaps="handled">
            {tasks.map((t) => (
              <Pressable key={t.id} style={styles.taskRow} onLongPress={() => setActionTask(t)}>
                <Pressable
                  hitSlop={8}
                  onPress={() => (t.timer_minutes ? (t.done ? undefined : onOpenTimer(t)) : onToggle(t))}
                  style={[styles.box, t.done && styles.boxDone]}
                >
                  {t.done ? <Text style={styles.check}>✓</Text> : t.timer_minutes ? <Text style={styles.timerIcon}>⏱</Text> : null}
                </Pressable>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.taskTitle, t.done && styles.taskDone]}>{t.title}</Text>
                  <Text style={styles.taskMeta}>
                    {[
                      t.time ? `🕒 ${t.time}` : null,
                      t.timer_minutes ? `⏱ ${t.timer_minutes} min` : null,
                      t.habit_id ? '🔁 diária' : null,
                    ]
                      .filter(Boolean)
                      .join('  ·  ')}
                  </Text>
                </View>
              </Pressable>
            ))}
            {tasks.length > 0 && <Text style={styles.tip}>Segure uma meta para copiar, mover ou apagar.</Text>}
          </ScrollView>

          <View style={styles.form}>
            <TextInput
              style={styles.input}
              placeholder="Nova meta (ex.: Trabalho EDB II)"
              placeholderTextColor={colors.muted}
              value={title}
              onChangeText={setTitle}
            />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="Horário (opcional)"
                placeholderTextColor={colors.muted}
                keyboardType="numbers-and-punctuation"
                value={time}
                onChangeText={setTime}
              />
              <TextInput
                style={[styles.input, { flex: 1 }]}
                placeholder="Temporizador (min)"
                placeholderTextColor={colors.muted}
                keyboardType="number-pad"
                value={timerMin}
                onChangeText={setTimerMin}
              />
            </View>
            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>Repetir todo dia</Text>
              <Switch value={repeat} onValueChange={setRepeat} />
            </View>
            <Pressable style={[styles.add, (!title.trim() || saving) && { opacity: 0.5 }]} onPress={submit} disabled={saving}>
              <Text style={styles.addText}>{saving ? 'Salvando...' : 'Adicionar meta'}</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>

      <ItemActions
        visible={!!at}
        title={at?.title ?? ''}
        baseDate={date}
        canMove={!!at && !at.habit_id}
        deleteLabel={at?.habit_id ? 'Parar de repetir esta meta' : 'Apagar meta'}
        onClose={() => setActionTask(null)}
        onCopy={(d) => (at ? onCopy(at, d) : Promise.resolve())}
        onMove={(d) => (at ? onMove(at, d) : Promise.resolve())}
        onDelete={() => (at ? (at.habit_id ? onStopRepeat(at) : onDelete(at)) : Promise.resolve())}
      />
    </Modal>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
    sheet: { backgroundColor: colors.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 },
    headRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
    title: { color: colors.text, fontSize: 20, fontWeight: '800', textTransform: 'capitalize' },
    sub: { color: colors.muted, marginTop: 2 },
    x: { color: colors.muted, fontSize: 22 },
    taskRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
    box: {
      width: 26,
      height: 26,
      borderRadius: 8,
      borderWidth: 2,
      borderColor: colors.muted,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 12,
    },
    boxDone: { backgroundColor: colors.green, borderColor: colors.green },
    check: { color: '#fff', fontWeight: '800' },
    timerIcon: { fontSize: 12 },
    taskTitle: { color: colors.text, fontSize: 16 },
    taskDone: { textDecorationLine: 'line-through', color: colors.muted },
    taskMeta: { color: colors.muted, fontSize: 12, marginTop: 2 },
    tip: { color: colors.muted, fontSize: 11, textAlign: 'center', marginTop: 6 },
    form: { marginTop: 12, borderTopColor: colors.border, borderTopWidth: 1, paddingTop: 12 },
    input: {
      backgroundColor: colors.cardAlt,
      borderRadius: 10,
      color: colors.text,
      padding: 12,
      fontSize: 15,
      marginBottom: 8,
    },
    switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
    switchLabel: { color: colors.text },
    add: { backgroundColor: colors.accent, borderRadius: 12, padding: 14, alignItems: 'center' },
    addText: { color: '#fff', fontWeight: '700' },
  });

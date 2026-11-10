import React from 'react';
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Task } from '../types';
import { diffDays, relativeLabel, todayISO } from '../lib/dates';
import { useTheme, type Colors } from '../theme';

export default function NoticeBoard({ tasks }: { tasks: Task[] }) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const today = todayISO();

  if (tasks.length === 0) {
    return (
      <View style={styles.card}>
        <Text style={styles.empty}>🎉 Nada pendente por enquanto</Text>
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <Text style={styles.header}>Próximas pendências</Text>
      {tasks.map((t) => {
        const diff = diffDays(t.date, today);
        const tone = diff < 0 ? colors.red : diff === 0 ? colors.amber : colors.text;
        return (
          <View key={t.id} style={styles.row}>
            <View style={[styles.dot, { backgroundColor: tone }]} />
            <Text style={styles.text} numberOfLines={1}>
              <Text style={{ fontWeight: '700' }}>{t.title}</Text>
              <Text style={{ color: tone }}>
                {' '}
                {relativeLabel(t.date, today)}
                {t.time ? ` às ${t.time}` : ''}
              </Text>
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const makeStyles = (colors: Colors) => StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 16, padding: 14, borderColor: colors.border, borderWidth: 1 },
  header: { color: colors.muted, fontSize: 12, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
  dot: { width: 8, height: 8, borderRadius: 4, marginRight: 10 },
  text: { color: colors.text, fontSize: 15, flex: 1 },
  empty: { color: colors.text, fontSize: 15 },
});

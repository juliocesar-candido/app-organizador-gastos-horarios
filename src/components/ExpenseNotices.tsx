import React from 'react';
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Notice } from '../lib/invoices';
import { useTheme, type Colors } from '../theme';

export default function ExpenseNotices({ notices }: { notices: Notice[] }) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  if (notices.length === 0) {
    return (
      <View style={styles.card}>
        <Text style={styles.empty}>✅ Nenhuma fatura para pagar nos próximos dias</Text>
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <Text style={styles.header}>Avisos</Text>
      {notices.slice(0, 4).map((n) => {
        const tone = n.tone === 'red' ? colors.red : n.tone === 'amber' ? colors.amber : colors.text;
        return (
          <View key={n.id} style={styles.row}>
            <View style={[styles.dot, { backgroundColor: tone }]} />
            <Text style={styles.text} numberOfLines={2}>
              <Text style={{ fontWeight: '700' }}>{n.title}</Text>
              <Text style={{ color: tone }}>  {n.detail}</Text>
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

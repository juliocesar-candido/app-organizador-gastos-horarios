import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Expense } from '../expenseTypes';
import { CATEGORIES } from '../lib/categories';
import { formatBRL } from '../lib/money';
import { useTheme, type Colors } from '../theme';

const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

export type ReportItem = Pick<Expense, 'amount_cents' | 'category' | 'method'>;

// `items` já vem pronto: Pix/Débito pela data da compra e Crédito pelo mês de vencimento da fatura.
export default function MonthReport({ items, month }: { items: ReportItem[]; month: number }) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const data = useMemo(() => {
    const total = items.reduce((s, e) => s + e.amount_cents, 0);
    const credit = items.filter((e) => e.method === 'credito').reduce((s, e) => s + e.amount_cents, 0);
    const byCat = CATEGORIES.map((c) => ({
      ...c,
      value: items.filter((e) => e.category === c.id).reduce((s, e) => s + e.amount_cents, 0),
    }))
      .filter((c) => c.value > 0)
      .sort((a, b) => b.value - a.value);
    return { total, credit, debit: total - credit, byCat };
  }, [items]);

  const pct = (v: number) => (data.total > 0 ? Math.round((v / data.total) * 100) : 0);
  const max = data.byCat[0]?.value ?? 1;

  return (
    <View style={styles.card}>
      <Text style={styles.header}>Resumo de {MONTHS[month - 1]}</Text>
      <Text style={styles.total}>{formatBRL(data.total)}</Text>
      <Text style={styles.totalSub}>Pix/Débito pela data da compra · Crédito no mês em que a fatura vence</Text>

      {data.total === 0 ? (
        <Text style={styles.empty}>Nada para pagar ou gasto neste mês ainda.</Text>
      ) : (
        <>
          <Text style={styles.section}>Forma de pagamento</Text>
          <View style={styles.stack}>
            {data.debit > 0 && <View style={{ flex: data.debit, backgroundColor: colors.green }} />}
            {data.credit > 0 && <View style={{ flex: data.credit, backgroundColor: colors.accent }} />}
          </View>
          <View style={styles.legendRow}>
            <Text style={styles.legend}>
              <Text style={{ color: colors.green }}>● </Text>Pix/Débito {formatBRL(data.debit)} ({pct(data.debit)}%)
            </Text>
            <Text style={styles.legend}>
              <Text style={{ color: colors.accent }}>● </Text>Faturas de crédito {formatBRL(data.credit)} ({pct(data.credit)}%)
            </Text>
          </View>

          <Text style={styles.section}>Para onde foi</Text>
          {data.byCat.map((c) => (
            <View key={c.id} style={styles.catRow}>
              <View style={styles.catHead}>
                <Text style={styles.catName}>
                  {c.emoji} {c.label}
                </Text>
                <Text style={styles.catValue}>
                  {formatBRL(c.value)} <Text style={styles.catPct}>{pct(c.value)}%</Text>
                </Text>
              </View>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${Math.max(3, Math.round((c.value / max) * 100))}%`, backgroundColor: c.color }]} />
              </View>
            </View>
          ))}
        </>
      )}
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    card: { backgroundColor: colors.card, borderRadius: 16, padding: 14, borderColor: colors.border, borderWidth: 1 },
    header: { color: colors.muted, fontSize: 12, textTransform: 'uppercase', letterSpacing: 1 },
    total: { color: colors.text, fontSize: 28, fontWeight: '800', marginTop: 4 },
    totalSub: { color: colors.muted, fontSize: 12, marginTop: 2 },
    empty: { color: colors.muted, marginTop: 14 },
    section: { color: colors.text, fontWeight: '700', marginTop: 18, marginBottom: 8 },
    stack: { flexDirection: 'row', height: 14, borderRadius: 7, overflow: 'hidden', backgroundColor: colors.cardAlt },
    legendRow: { marginTop: 8, gap: 2 },
    legend: { color: colors.muted, fontSize: 13 },
    catRow: { marginBottom: 10 },
    catHead: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
    catName: { color: colors.text, fontSize: 14 },
    catValue: { color: colors.text, fontSize: 14, fontWeight: '600' },
    catPct: { color: colors.muted, fontWeight: '400', fontSize: 12 },
    track: { height: 8, borderRadius: 4, backgroundColor: colors.cardAlt, overflow: 'hidden' },
    fill: { height: 8, borderRadius: 4 },
  });

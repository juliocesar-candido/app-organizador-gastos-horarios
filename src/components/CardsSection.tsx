import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Card } from '../expenseTypes';
import type { Invoice } from '../lib/invoices';
import { formatBRL } from '../lib/money';
import { parseISO } from '../lib/dates';
import { useTheme, type Colors } from '../theme';

const dm = (iso: string) => {
  const d = parseISO(iso);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
};

type Props = {
  cards: Card[];
  invoices: Invoice[];
  onAddCard: () => void;
  onOpenCard: (card: Card) => void;
};

export default function CardsSection({ cards, invoices, onAddCard, onOpenCard }: Props) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const totalOwed = invoices.filter((i) => i.status !== 'paid').reduce((s, i) => s + i.total, 0);

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View>
          <Text style={styles.header}>Cartões de crédito</Text>
          {cards.length > 0 && <Text style={styles.total}>{formatBRL(totalOwed)} <Text style={styles.totalLabel}>devendo</Text></Text>}
        </View>
        <Pressable style={styles.addBtn} onPress={onAddCard}>
          <Text style={styles.addBtnText}>+ Cartão</Text>
        </Pressable>
      </View>

      {cards.length === 0 && (
        <Text style={styles.empty}>Adicione seus cartões (dia de fechamento e vencimento) para acompanhar as faturas.</Text>
      )}

      {cards.map((c) => {
        const mine = invoices.filter((i) => i.card.id === c.id);
        const open = mine.find((i) => i.status === 'open');
        const closed = mine.filter((i) => i.status === 'closed' && i.total > 0).sort((a, b) => (a.due < b.due ? -1 : 1));
        const closedTotal = closed.reduce((s, i) => s + i.total, 0);
        return (
          <Pressable key={c.id} style={styles.cardRow} onPress={() => onOpenCard(c)}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardName}>💳 {c.name}</Text>
              <Text style={styles.cardMeta}>fecha dia {c.closing_day} · vence dia {c.due_day}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              {closed.length > 0 && (
                <Text style={[styles.closed]}>
                  {formatBRL(closedTotal)} · vence {dm(closed[0].due)}
                </Text>
              )}
              {open && (
                <Text style={styles.open}>
                  aberta {formatBRL(open.total)} · fecha {dm(open.closing)}
                </Text>
              )}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const makeStyles = (colors: Colors) => StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 16, padding: 14, borderColor: colors.border, borderWidth: 1 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  header: { color: colors.muted, fontSize: 12, textTransform: 'uppercase', letterSpacing: 1 },
  total: { color: colors.text, fontSize: 22, fontWeight: '800', marginTop: 2 },
  totalLabel: { color: colors.muted, fontSize: 13, fontWeight: '400' },
  addBtn: { backgroundColor: colors.cardAlt, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 12 },
  addBtnText: { color: colors.accent, fontWeight: '700' },
  empty: { color: colors.muted, fontSize: 13, marginTop: 6 },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderTopColor: colors.border,
    borderTopWidth: 1,
    marginTop: 8,
  },
  cardName: { color: colors.text, fontSize: 16, fontWeight: '700' },
  cardMeta: { color: colors.muted, fontSize: 12, marginTop: 2 },
  closed: { color: colors.amber, fontSize: 13, fontWeight: '700' },
  open: { color: colors.muted, fontSize: 12, marginTop: 2 },
});

import React, { useMemo } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Card } from '../expenseTypes';
import type { Invoice } from '../lib/invoices';
import { categoryOf } from '../lib/categories';
import { formatBRL } from '../lib/money';
import { parseISO } from '../lib/dates';
import { useTheme, type Colors } from '../theme';

const dm = (iso: string) => {
  const d = parseISO(iso);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
};

type Props = {
  card: Card | null;
  invoices: Invoice[];
  onClose: () => void;
  onPay: (inv: Invoice) => void;
  onUnpay: (inv: Invoice) => void;
  onArchive: (card: Card) => void;
};

const statusMap = (colors: Colors) => ({
  open: { label: 'Aberta', color: colors.accent },
  closed: { label: 'Fechada', color: colors.amber },
  paid: { label: 'Paga', color: colors.green },
});

export default function InvoiceModal({ card, invoices, onClose, onPay, onUnpay, onArchive }: Props) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const STATUS = statusMap(colors);
  if (!card) return null;

  const mine = invoices.filter((i) => i.card.id === card.id);
  const unpaid = mine.filter((i) => i.status !== 'paid').sort((a, b) => (a.closing < b.closing ? -1 : 1));
  const paid = mine
    .filter((i) => i.status === 'paid')
    .sort((a, b) => (a.closing < b.closing ? 1 : -1))
    .slice(0, 3);
  const list = [...unpaid, ...paid];

  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.headRow}>
            <View>
              <Text style={styles.title}>💳 {card.name}</Text>
              <Text style={styles.sub}>fecha dia {card.closing_day} · vence dia {card.due_day}</Text>
            </View>
            <Pressable onPress={onClose} hitSlop={12}>
              <Text style={styles.x}>✕</Text>
            </Pressable>
          </View>

          <ScrollView style={{ maxHeight: 460 }}>
            {list.map((inv) => {
              const st = STATUS[inv.status];
              return (
                <View key={inv.key} style={styles.invoice}>
                  <View style={styles.invHead}>
                    <View>
                      <Text style={styles.invTitle}>Fecha {dm(inv.closing)} · vence {dm(inv.due)}</Text>
                      <Text style={[styles.badge, { color: st.color }]}>{st.label}</Text>
                    </View>
                    <Text style={styles.invTotal}>{formatBRL(inv.total)}</Text>
                  </View>

                  {inv.items.length === 0 && <Text style={styles.none}>Sem compras nesta fatura.</Text>}
                  {inv.items.map((e) => (
                    <View key={e.id} style={styles.item}>
                      <Text style={styles.itemText} numberOfLines={1}>
                        {dm(e.date)} · {categoryOf(e.category).emoji} {e.description || categoryOf(e.category).label}
                      </Text>
                      <Text style={styles.itemValue}>{formatBRL(e.amount_cents)}</Text>
                    </View>
                  ))}

                  {inv.status === 'closed' && (
                    <Pressable style={styles.payBtn} onPress={() => onPay(inv)}>
                      <Text style={styles.payText}>Marcar como paga</Text>
                    </Pressable>
                  )}
                  {inv.status === 'open' && <Text style={styles.none}>Só dá para marcar como paga depois que fechar.</Text>}
                  {inv.status === 'paid' && (
                    <Pressable style={styles.undoBtn} onPress={() => onUnpay(inv)}>
                      <Text style={styles.undoText}>Desfazer pagamento</Text>
                    </Pressable>
                  )}
                </View>
              );
            })}
          </ScrollView>

          <Pressable
            style={styles.archive}
            onPress={() =>
              Alert.alert(
                'Arquivar cartão?',
                'Ele some da lista e as faturas dele deixam de ser somadas. Os gastos continuam no histórico do mês.',
                [
                  { text: 'Cancelar', style: 'cancel' },
                  { text: 'Arquivar', style: 'destructive', onPress: () => onArchive(card) },
                ],
              )
            }
          >
            <Text style={styles.archiveText}>Arquivar cartão</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const makeStyles = (colors: Colors) => StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: '90%' },
  headRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  title: { color: colors.text, fontSize: 20, fontWeight: '800' },
  sub: { color: colors.muted, marginTop: 2 },
  x: { color: colors.muted, fontSize: 22 },
  invoice: { backgroundColor: colors.cardAlt, borderRadius: 14, padding: 12, marginBottom: 10 },
  invHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  invTitle: { color: colors.text, fontWeight: '700' },
  badge: { fontSize: 12, fontWeight: '700', marginTop: 2 },
  invTotal: { color: colors.text, fontSize: 18, fontWeight: '800' },
  item: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 },
  itemText: { color: colors.muted, fontSize: 13, flex: 1, marginRight: 8 },
  itemValue: { color: colors.text, fontSize: 13 },
  none: { color: colors.muted, fontSize: 12, marginTop: 4 },
  payBtn: { backgroundColor: colors.green, borderRadius: 10, padding: 12, alignItems: 'center', marginTop: 10 },
  payText: { color: '#fff', fontWeight: '700' },
  undoBtn: { borderColor: colors.border, borderWidth: 1, borderRadius: 10, padding: 10, alignItems: 'center', marginTop: 10 },
  undoText: { color: colors.muted },
  archive: { padding: 14, alignItems: 'center' },
  archiveText: { color: colors.red },
});

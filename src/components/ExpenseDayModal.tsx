import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { Card, Expense, PayMethod } from '../expenseTypes';
import { CATEGORIES, categoryOf, METHOD_LABEL } from '../lib/categories';
import { formatBRL, parseMoneyToCents } from '../lib/money';
import { prettyDate } from '../lib/dates';
import { colors } from '../theme';

type Props = {
  date: string | null;
  expenses: Expense[];
  cards: Card[];
  onClose: () => void;
  onDelete: (e: Expense) => void;
  onAdd: (data: {
    amount_cents: number;
    category: string;
    description: string | null;
    method: PayMethod;
    card_id: string | null;
  }) => Promise<void>;
};

export default function ExpenseDayModal({ date, expenses, cards, onClose, onDelete, onAdd }: Props) {
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('alimentacao');
  const [description, setDescription] = useState('');
  const [method, setMethod] = useState<PayMethod>('pix_debito');
  const [cardId, setCardId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  if (!date) return null;

  const selectedCard = cardId && cards.some((c) => c.id === cardId) ? cardId : (cards[0]?.id ?? null);
  const cardName = (id: string | null) => cards.find((c) => c.id === id)?.name ?? 'cartão';
  const dayTotal = expenses.reduce((s, e) => s + e.amount_cents, 0);

  async function submit() {
    const cents = parseMoneyToCents(amount);
    if (cents === null) {
      Alert.alert('Valor inválido', 'Digite o valor, por exemplo 25,90.');
      return;
    }
    if (method === 'credito' && !selectedCard) {
      Alert.alert('Sem cartão', 'Adicione um cartão na tela de gastos antes de lançar no crédito.');
      return;
    }
    setSaving(true);
    try {
      await onAdd({
        amount_cents: cents,
        category,
        description: description.trim() || null,
        method,
        card_id: method === 'credito' ? selectedCard : null,
      });
      setAmount('');
      setDescription('');
    } catch (e) {
      Alert.alert('Erro ao salvar', e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.sheet}>
          <View style={styles.headRow}>
            <View>
              <Text style={styles.title}>{prettyDate(date)}</Text>
              <Text style={styles.sub}>
                {expenses.length === 0 ? 'Nenhum gasto neste dia' : `${expenses.length} gasto(s) · ${formatBRL(dayTotal)}`}
              </Text>
            </View>
            <Pressable onPress={onClose} hitSlop={12}>
              <Text style={styles.x}>✕</Text>
            </Pressable>
          </View>

          <ScrollView style={{ maxHeight: 200 }} keyboardShouldPersistTaps="handled">
            {expenses.map((e) => {
              const cat = categoryOf(e.category);
              return (
                <Pressable
                  key={e.id}
                  style={styles.row}
                  onLongPress={() =>
                    Alert.alert('Apagar gasto?', `${e.description || cat.label} · ${formatBRL(e.amount_cents)}`, [
                      { text: 'Cancelar', style: 'cancel' },
                      { text: 'Apagar', style: 'destructive', onPress: () => onDelete(e) },
                    ])
                  }
                >
                  <Text style={styles.emoji}>{cat.emoji}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowTitle} numberOfLines={1}>
                      {e.description || cat.label}
                    </Text>
                    <Text style={styles.rowMeta}>
                      {cat.label} · {e.method === 'credito' ? `Crédito ${cardName(e.card_id)}` : METHOD_LABEL.pix_debito}
                    </Text>
                  </View>
                  <Text style={styles.rowValue}>{formatBRL(e.amount_cents)}</Text>
                </Pressable>
              );
            })}
            {expenses.length > 0 && <Text style={styles.tip}>Segure um gasto para apagar.</Text>}
          </ScrollView>

          <View style={styles.form}>
            <TextInput
              style={styles.input}
              placeholder="Valor (ex.: 25,90)"
              placeholderTextColor={colors.muted}
              keyboardType="decimal-pad"
              value={amount}
              onChangeText={setAmount}
            />

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
              {CATEGORIES.map((c) => {
                const on = c.id === category;
                return (
                  <Pressable
                    key={c.id}
                    onPress={() => setCategory(c.id)}
                    style={[styles.chip, on && { backgroundColor: c.color, borderColor: c.color }]}
                  >
                    <Text style={[styles.chipText, on && { color: '#fff', fontWeight: '700' }]}>
                      {c.emoji} {c.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <TextInput
              style={styles.input}
              placeholder="Onde foi? (opcional)"
              placeholderTextColor={colors.muted}
              value={description}
              onChangeText={setDescription}
            />

            <View style={styles.methodRow}>
              {(['pix_debito', 'credito'] as PayMethod[]).map((m) => (
                <Pressable
                  key={m}
                  onPress={() => setMethod(m)}
                  style={[styles.methodBtn, method === m && styles.methodOn]}
                >
                  <Text style={[styles.methodText, method === m && { color: '#fff', fontWeight: '700' }]}>
                    {METHOD_LABEL[m]}
                  </Text>
                </Pressable>
              ))}
            </View>

            {method === 'credito' && (
              cards.length === 0 ? (
                <Text style={styles.warn}>Você ainda não tem cartão. Feche esta janela e toque em "+ Cartão".</Text>
              ) : (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
                  {cards.map((c) => {
                    const on = c.id === selectedCard;
                    return (
                      <Pressable key={c.id} onPress={() => setCardId(c.id)} style={[styles.chip, on && styles.chipOn]}>
                        <Text style={[styles.chipText, on && { color: '#fff', fontWeight: '700' }]}>💳 {c.name}</Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              )
            )}

            <Pressable style={[styles.add, saving && { opacity: 0.5 }]} onPress={submit} disabled={saving}>
              <Text style={styles.addText}>{saving ? 'Salvando...' : 'Adicionar gasto'}</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 },
  headRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  title: { color: colors.text, fontSize: 20, fontWeight: '800', textTransform: 'capitalize' },
  sub: { color: colors.muted, marginTop: 2 },
  x: { color: colors.muted, fontSize: 22 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  emoji: { fontSize: 24, width: 38 },
  rowTitle: { color: colors.text, fontSize: 15 },
  rowMeta: { color: colors.muted, fontSize: 12, marginTop: 1 },
  rowValue: { color: colors.text, fontWeight: '700' },
  tip: { color: colors.muted, fontSize: 11, textAlign: 'center', marginTop: 6 },
  form: { marginTop: 10, borderTopColor: colors.border, borderTopWidth: 1, paddingTop: 12 },
  input: { backgroundColor: colors.cardAlt, borderRadius: 10, color: colors.text, padding: 12, fontSize: 15, marginBottom: 8 },
  chip: {
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 999,
    paddingVertical: 7,
    paddingHorizontal: 12,
    marginRight: 6,
    backgroundColor: colors.cardAlt,
  },
  chipOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { color: colors.muted, fontSize: 13 },
  methodRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  methodBtn: { flex: 1, backgroundColor: colors.cardAlt, borderRadius: 10, padding: 11, alignItems: 'center' },
  methodOn: { backgroundColor: colors.accent },
  methodText: { color: colors.muted },
  warn: { color: colors.amber, fontSize: 13, marginBottom: 8 },
  add: { backgroundColor: colors.accent, borderRadius: 12, padding: 14, alignItems: 'center', marginTop: 2 },
  addText: { color: '#fff', fontWeight: '700' },
});

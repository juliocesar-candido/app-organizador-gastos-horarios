import React, { useMemo, useState } from 'react';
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
import { addMonths, prettyDate } from '../lib/dates';
import { dueAfterClosing, nextClosingAfter } from '../lib/invoices';
import ItemActions from './ItemActions';
import { useTheme, type Colors } from '../theme';

const dm = (iso: string) => {
  const [, m, d] = iso.split('-');
  return `${d}/${m}`;
};

type Props = {
  date: string | null;
  expenses: Expense[];
  cards: Card[];
  onClose: () => void;
  onDelete: (e: Expense) => Promise<void>;
  onCopy: (e: Expense, date: string) => Promise<void>;
  onMove: (e: Expense, date: string) => Promise<void>;
  onAdd: (data: {
    amount_cents: number;
    category: string;
    description: string | null;
    method: PayMethod;
    card_id: string | null;
    installments: number;
  }) => Promise<void>;
};

export default function ExpenseDayModal({ date, expenses, cards, onClose, onDelete, onCopy, onMove, onAdd }: Props) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('alimentacao');
  const [description, setDescription] = useState('');
  const [method, setMethod] = useState<PayMethod>('pix_debito');
  const [cardId, setCardId] = useState<string | null>(null);
  const [installments, setInstallments] = useState('1');
  const [saving, setSaving] = useState(false);
  const [actionExpense, setActionExpense] = useState<Expense | null>(null);

  if (!date) return null;

  const selectedCard = cardId && cards.some((c) => c.id === cardId) ? cardId : (cards[0]?.id ?? null);
  const cardName = (id: string | null) => cards.find((c) => c.id === id)?.name ?? 'cartão';
  const dayTotal = expenses.reduce((s, e) => s + e.amount_cents, 0);

  const nParsed = parseInt(installments, 10);
  const n = method === 'credito' && !isNaN(nParsed) && nParsed >= 1 ? Math.min(nParsed, 48) : 1;

  // prévia: em qual fatura essa compra vai cair
  let preview: string | null = null;
  const card = cards.find((c) => c.id === selectedCard);
  if (method === 'credito' && card) {
    const cents = parseMoneyToCents(amount);
    const first = nextClosingAfter(date, card.closing_day);
    const firstDue = dueAfterClosing(first, card.due_day);
    if (n > 1) {
      const last = nextClosingAfter(addMonths(date, n - 1), card.closing_day);
      const lastDue = dueAfterClosing(last, card.due_day);
      preview = `${n}x${cents ? ` de ${formatBRL(Math.floor(cents / n))}` : ''} · 1ª parcela vence ${dm(firstDue)} · última ${dm(lastDue)}`;
    } else {
      preview = `Entra na fatura que fecha ${dm(first)} e vence ${dm(firstDue)}.`;
    }
  }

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
    if (method === 'credito' && (isNaN(nParsed) || nParsed < 1 || nParsed > 48)) {
      Alert.alert('Parcelas inválidas', 'Informe de 1 a 48 parcelas.');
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
        installments: n,
      });
      setAmount('');
      setDescription('');
      setInstallments('1');
    } catch (e) {
      Alert.alert('Erro ao salvar', e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  }

  const ae = actionExpense;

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
                <Pressable key={e.id} style={styles.row} onLongPress={() => setActionExpense(e)}>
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
            {expenses.length > 0 && <Text style={styles.tip}>Segure um gasto para copiar, mover ou apagar.</Text>}
          </ScrollView>

          <View style={styles.form}>
            <TextInput
              style={styles.input}
              placeholder={method === 'credito' && n > 1 ? 'Valor TOTAL da compra (ex.: 300,00)' : 'Valor (ex.: 25,90)'}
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

            {method === 'credito' &&
              (cards.length === 0 ? (
                <Text style={styles.warn}>Você ainda não tem cartão. Feche esta janela e toque em "+ Cartão".</Text>
              ) : (
                <>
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
                  <View style={styles.installRow}>
                    <Text style={styles.installLabel}>Parcelas</Text>
                    <TextInput
                      style={[styles.input, styles.installInput]}
                      keyboardType="number-pad"
                      value={installments}
                      onChangeText={setInstallments}
                      maxLength={2}
                      selectTextOnFocus
                    />
                  </View>
                  {preview && <Text style={styles.preview}>{preview}</Text>}
                </>
              ))}

            <Pressable style={[styles.add, saving && { opacity: 0.5 }]} onPress={submit} disabled={saving}>
              <Text style={styles.addText}>{saving ? 'Salvando...' : 'Adicionar gasto'}</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>

      <ItemActions
        visible={!!ae}
        title={ae ? `${ae.description || categoryOf(ae.category).label} · ${formatBRL(ae.amount_cents)}` : ''}
        baseDate={date}
        canMove
        deleteLabel="Apagar gasto"
        onClose={() => setActionExpense(null)}
        onCopy={(d) => (ae ? onCopy(ae, d) : Promise.resolve())}
        onMove={(d) => (ae ? onMove(ae, d) : Promise.resolve())}
        onDelete={() => (ae ? onDelete(ae) : Promise.resolve())}
      />
    </Modal>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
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
    installRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    installLabel: { color: colors.text, fontSize: 15 },
    installInput: { width: 64, textAlign: 'center', marginBottom: 0 },
    preview: { color: colors.muted, fontSize: 12, marginTop: 6, marginBottom: 6 },
    add: { backgroundColor: colors.accent, borderRadius: 12, padding: 14, alignItems: 'center', marginTop: 6 },
    addText: { color: '#fff', fontWeight: '700' },
  });

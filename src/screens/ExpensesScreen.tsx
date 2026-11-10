import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Calendar } from 'react-native-calendars';
import '../lib/calendarLocale';
import type { DateData } from 'react-native-calendars';
import type { Card, Expense, Payment, PayMethod } from '../expenseTypes';
import * as api from '../lib/expensesApi';
import { addMonths, monthRange, todayISO } from '../lib/dates';
import { buildInvoices, buildNotices } from '../lib/invoices';
import { categoryOf } from '../lib/categories';
import { compactBRL } from '../lib/money';
import type { Invoice } from '../lib/invoices';
import ExpenseNotices from '../components/ExpenseNotices';
import CardsSection from '../components/CardsSection';
import AddCardModal from '../components/AddCardModal';
import InvoiceModal from '../components/InvoiceModal';
import ExpenseDayModal from '../components/ExpenseDayModal';
import MonthReport from '../components/MonthReport';
import type { ReportItem } from '../components/MonthReport';
import { usePrivacy } from '../context/Privacy';
import { useTheme, type Colors } from '../theme';

type DayCellProps = {
  date?: DateData;
  state?: string;
  onPress?: (d?: DateData) => void;
};

export default function ExpensesScreen() {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { hidden } = usePrivacy(); // só para a tela redesenhar quando o olhinho mudar
  const now = new Date();
  const [ym, setYm] = useState({ year: now.getFullYear(), month: now.getMonth() + 1 });
  const [allCards, setAllCards] = useState<Card[]>([]);
  const [monthExpenses, setMonthExpenses] = useState<Expense[]>([]);
  const [credit, setCredit] = useState<Expense[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [addingCard, setAddingCard] = useState(false);
  const [openCard, setOpenCard] = useState<Card | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const today = todayISO();

  const load = useCallback(async () => {
    try {
      const { from, to } = monthRange(ym.year, ym.month);
      const [c, m, cr, p] = await Promise.all([
        api.listAllCards(),
        api.fetchExpensesRange(from, to),
        api.fetchCreditExpenses(),
        api.fetchPayments(),
      ]);
      setAllCards(c);
      setMonthExpenses(m);
      setCredit(cr);
      setPayments(p);
    } catch (e) {
      Alert.alert('Erro ao carregar', e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [ym.year, ym.month]);

  useEffect(() => {
    load();
  }, [load]);

  const cards = useMemo(() => allCards.filter((c) => c.active), [allCards]);
  // faturas de todos os cartões (inclusive arquivados) para o resumo do mês; as telas só mostram as ativas
  const invoicesAll = useMemo(() => buildInvoices(allCards, credit, payments, today), [allCards, credit, payments, today]);
  const invoices = useMemo(() => invoicesAll.filter((i) => i.card.active), [invoicesAll]);
  const notices = useMemo(() => buildNotices(invoices, today), [invoices, today, hidden]);
  const dayExpenses = useMemo(() => monthExpenses.filter((e) => e.date === selected), [monthExpenses, selected]);

  // Resumo do mês: Pix/Débito pela data da compra; Crédito entra no mês em que a fatura VENCE.
  const reportItems = useMemo(() => {
    const key = `${ym.year}-${String(ym.month).padStart(2, '0')}`;
    const items: ReportItem[] = monthExpenses.filter((e) => e.method === 'pix_debito');
    for (const inv of invoicesAll) {
      if (inv.due.slice(0, 7) === key) items.push(...inv.items);
    }
    return items;
  }, [monthExpenses, invoicesAll, ym.year, ym.month]);

  // total por dia (para colorir e mostrar valor no calendário)
  const { dayTotals, maxDay } = useMemo(() => {
    const t: Record<string, number> = {};
    for (const e of monthExpenses) t[e.date] = (t[e.date] ?? 0) + e.amount_cents;
    return { dayTotals: t, maxDay: Math.max(1, ...Object.values(t)) };
  }, [monthExpenses]);

  const DayCell = useCallback(
    ({ date, state, onPress }: DayCellProps) => {
      if (!date) return <View />;
      const total = dayTotals[date.dateString];
      const isToday = date.dateString === today;
      const alpha = total ? 0.2 + 0.6 * (total / maxDay) : 0;
      return (
        <Pressable onPress={() => onPress?.(date)} style={styles.cellWrap}>
          <View
            style={[
              styles.cell,
              total ? { backgroundColor: `rgba(108,140,255,${alpha.toFixed(2)})` } : null,
              isToday && styles.cellToday,
              state === 'disabled' && { opacity: 0.3 },
            ]}
          >
            <Text style={[styles.cellNum, !!total && { fontWeight: '800' }]}>{date.day}</Text>
            {!!total && <Text style={styles.cellAmount}>{compactBRL(total)}</Text>}
          </View>
        </Pressable>
      );
    },
    [dayTotals, maxDay, today, hidden, styles],
  );

  async function run(action: () => Promise<void>) {
    try {
      await action();
      await load();
    } catch (e) {
      Alert.alert('Erro', e instanceof Error ? e.message : String(e));
    }
  }

  async function handleAddExpense(data: {
    amount_cents: number;
    category: string;
    description: string | null;
    method: PayMethod;
    card_id: string | null;
    installments: number;
  }) {
    if (!selected) return;
    const n = data.method === 'credito' ? Math.max(1, data.installments) : 1;
    const base = Math.floor(data.amount_cents / n);
    const rest = data.amount_cents - base * n;
    if (base <= 0) throw new Error('Valor pequeno demais para dividir em tantas parcelas.');
    const label = data.description || categoryOf(data.category).label;
    // cada parcela vai para a data do mês seguinte, e assim cai na fatura certa
    const rows = Array.from({ length: n }, (_, i) => ({
      date: addMonths(selected, i),
      amount_cents: base + (i === 0 ? rest : 0),
      category: data.category,
      description: n > 1 ? `${label} (${i + 1}/${n})` : data.description,
      method: data.method,
      card_id: data.card_id,
    }));
    await api.addExpenses(rows);
    await load();
  }

  async function handleCopy(e: Expense, date: string) {
    await api.addExpense({
      date,
      amount_cents: e.amount_cents,
      category: e.category,
      description: e.description,
      method: e.method,
      card_id: e.card_id,
    });
    await load();
  }

  async function handleMove(e: Expense, date: string) {
    await api.moveExpense(e.id, date);
    await load();
  }

  async function handleDelete(e: Expense) {
    await api.deleteExpense(e.id);
    await load();
  }

  async function handleAddCard(data: { name: string; closing_day: number; due_day: number }) {
    await api.addCard(data);
    setAddingCard(false);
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
        <ExpenseNotices notices={notices} />
        <View style={{ height: 12 }} />
        <CardsSection cards={cards} invoices={invoices} onAddCard={() => setAddingCard(true)} onOpenCard={setOpenCard} />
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
        <Text style={styles.legend}>
          Toque num dia para lançar um gasto. O calendário mostra a data da compra (o crédito parcelado aparece em cada mês).
        </Text>

        <View style={{ height: 12 }} />
        <MonthReport items={reportItems} month={ym.month} />
      </ScrollView>

      <ExpenseDayModal
        date={selected}
        expenses={dayExpenses}
        cards={cards}
        onClose={() => setSelected(null)}
        onDelete={handleDelete}
        onCopy={handleCopy}
        onMove={handleMove}
        onAdd={handleAddExpense}
      />

      <AddCardModal visible={addingCard} onClose={() => setAddingCard(false)} onSave={handleAddCard} />

      <InvoiceModal
        card={openCard}
        invoices={invoices}
        onClose={() => setOpenCard(null)}
        onPay={(inv: Invoice) => run(() => api.markInvoicePaid(inv.card.id, inv.closing))}
        onUnpay={(inv: Invoice) => run(() => api.unmarkInvoicePaid(inv.card.id, inv.closing))}
        onArchive={(card) =>
          run(async () => {
            await api.archiveCard(card.id);
            setOpenCard(null);
          })
        }
      />
    </>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    content: { padding: 16, paddingBottom: 40 },
    calendarCard: { backgroundColor: colors.card, borderRadius: 16, padding: 6, borderColor: colors.border, borderWidth: 1 },
    legend: { color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: 10 },
    cellWrap: { alignItems: 'center', justifyContent: 'center', height: 46, width: 44 },
    cell: { width: 40, height: 42, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
    cellToday: { borderWidth: 2, borderColor: colors.accent },
    cellNum: { color: colors.text, fontSize: 15 },
    cellAmount: { color: colors.text, fontSize: 9, marginTop: 1 },
  });

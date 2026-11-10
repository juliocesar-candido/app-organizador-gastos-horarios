import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Calendar } from 'react-native-calendars';
import type { DateData } from 'react-native-calendars';
// Obs.: o idioma pt-br do calendário é configurado em TasksScreen.tsx (carregado junto com o App).
import type { Card, Expense, Payment, PayMethod } from '../expenseTypes';
import * as api from '../lib/expensesApi';
import { monthRange, todayISO } from '../lib/dates';
import { buildInvoices, buildNotices } from '../lib/invoices';
import { compactBRL } from '../lib/money';
import type { Invoice } from '../lib/invoices';
import ExpenseNotices from '../components/ExpenseNotices';
import CardsSection from '../components/CardsSection';
import AddCardModal from '../components/AddCardModal';
import InvoiceModal from '../components/InvoiceModal';
import ExpenseDayModal from '../components/ExpenseDayModal';
import MonthReport from '../components/MonthReport';
import { colors } from '../theme';

type DayCellProps = {
  date?: DateData;
  state?: string;
  onPress?: (d?: DateData) => void;
};

export default function ExpensesScreen() {
  const now = new Date();
  const [ym, setYm] = useState({ year: now.getFullYear(), month: now.getMonth() + 1 });
  const [cards, setCards] = useState<Card[]>([]);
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
        api.listCards(),
        api.fetchExpensesRange(from, to),
        api.fetchCreditExpenses(),
        api.fetchPayments(),
      ]);
      setCards(c);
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

  const invoices = useMemo(() => buildInvoices(cards, credit, payments, today), [cards, credit, payments, today]);
  const notices = useMemo(() => buildNotices(invoices, today), [invoices, today]);
  const dayExpenses = useMemo(() => monthExpenses.filter((e) => e.date === selected), [monthExpenses, selected]);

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
    [dayTotals, maxDay, today],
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
  }) {
    if (!selected) return;
    await api.addExpense({ date: selected, ...data });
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
            key={`${ym.year}-${ym.month}`}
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
        <Text style={styles.legend}>Toque num dia para lançar um gasto. O valor aparece no dia (em reais).</Text>

        <View style={{ height: 12 }} />
        <MonthReport expenses={monthExpenses} year={ym.year} month={ym.month} />
      </ScrollView>

      <ExpenseDayModal
        date={selected}
        expenses={dayExpenses}
        cards={cards}
        onClose={() => setSelected(null)}
        onDelete={(e) => run(() => api.deleteExpense(e.id))}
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

const styles = StyleSheet.create({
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

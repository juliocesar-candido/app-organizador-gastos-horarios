import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Calendar } from 'react-native-calendars';
import type { DateData } from 'react-native-calendars';
import { useTheme, type Colors } from '../theme';

type Props = {
  visible: boolean;
  title: string;
  baseDate: string;
  canMove: boolean;
  deleteLabel: string;
  onClose: () => void;
  onCopy: (date: string) => Promise<void>;
  onMove: (date: string) => Promise<void>;
  onDelete: () => Promise<void>;
};

// Menu que abre ao segurar uma meta ou um gasto: copiar, mover ou apagar.
export default function ItemActions({ visible, title, baseDate, canMove, deleteLabel, onClose, onCopy, onMove, onDelete }: Props) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [step, setStep] = useState<'menu' | 'copy' | 'move'>('menu');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (visible) setStep('menu');
  }, [visible]);

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    try {
      await fn();
      onClose();
    } catch (e) {
      Alert.alert('Erro', e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  function confirmDelete() {
    Alert.alert(`${deleteLabel}?`, title, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Confirmar', style: 'destructive', onPress: () => run(onDelete) },
    ]);
  }

  function pick(d: DateData) {
    if (busy) return;
    if (step === 'move' && d.dateString === baseDate) return;
    run(() => (step === 'copy' ? onCopy(d.dateString) : onMove(d.dateString)));
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.box}>
          <Text style={styles.title} numberOfLines={2}>
            {title}
          </Text>

          {step === 'menu' ? (
            <>
              <Pressable style={styles.btn} onPress={() => setStep('copy')}>
                <Text style={styles.btnText}>📋  Copiar para outro dia</Text>
              </Pressable>
              {canMove && (
                <Pressable style={styles.btn} onPress={() => setStep('move')}>
                  <Text style={styles.btnText}>➡️  Mover para outro dia</Text>
                </Pressable>
              )}
              <Pressable style={styles.btn} onPress={confirmDelete}>
                <Text style={[styles.btnText, { color: colors.red }]}>🗑  {deleteLabel}</Text>
              </Pressable>
              <Pressable style={styles.cancel} onPress={onClose}>
                <Text style={styles.cancelText}>Cancelar</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text style={styles.hint}>
                {step === 'copy' ? 'Toque no dia para onde copiar' : 'Toque no dia para onde mover'}
              </Text>
              <Calendar
                key={`${step}-${colors.bg}`}
                current={baseDate}
                hideExtraDays
                enableSwipeMonths
                onDayPress={pick}
                markedDates={{ [baseDate]: { selected: true, selectedColor: colors.accent } }}
                theme={{
                  calendarBackground: colors.card,
                  monthTextColor: colors.text,
                  dayTextColor: colors.text,
                  textDisabledColor: colors.muted,
                  arrowColor: colors.accent,
                  todayTextColor: colors.accent,
                  textSectionTitleColor: colors.muted,
                  textMonthFontWeight: '800',
                }}
              />
              <Pressable style={styles.cancel} onPress={() => setStep('menu')}>
                <Text style={styles.cancelText}>Voltar</Text>
              </Pressable>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'center', padding: 20 },
    box: { backgroundColor: colors.card, borderRadius: 20, padding: 16 },
    title: { color: colors.text, fontSize: 16, fontWeight: '700', marginBottom: 12, textAlign: 'center' },
    btn: { backgroundColor: colors.cardAlt, borderRadius: 12, padding: 14, marginBottom: 8 },
    btnText: { color: colors.text, fontSize: 15, fontWeight: '600' },
    hint: { color: colors.muted, textAlign: 'center', marginBottom: 8 },
    cancel: { padding: 12, alignItems: 'center' },
    cancelText: { color: colors.accent },
  });

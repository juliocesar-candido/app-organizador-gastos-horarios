import React, { useState } from 'react';
import { useMemo } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useTheme, type Colors } from '../theme';

type Props = {
  visible: boolean;
  onClose: () => void;
  onSave: (data: { name: string; closing_day: number; due_day: number }) => Promise<void>;
};

function parseDay(raw: string): number | null {
  const n = parseInt(raw, 10);
  return isNaN(n) || n < 1 || n > 31 ? null : n;
}

export default function AddCardModal({ visible, onClose, onSave }: Props) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [name, setName] = useState('');
  const [closing, setClosing] = useState('');
  const [due, setDue] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit() {
    const c = parseDay(closing);
    const d = parseDay(due);
    if (!name.trim()) {
      Alert.alert('Falta o nome', 'Ex.: Nubank, Banco do Brasil.');
      return;
    }
    if (c === null || d === null) {
      Alert.alert('Dias inválidos', 'Informe o dia de fechamento e o de vencimento (de 1 a 31).');
      return;
    }
    setSaving(true);
    try {
      await onSave({ name: name.trim(), closing_day: c, due_day: d });
      setName('');
      setClosing('');
      setDue('');
    } catch (e) {
      Alert.alert('Erro ao salvar', e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.sheet}>
          <View style={styles.headRow}>
            <Text style={styles.title}>Novo cartão</Text>
            <Pressable onPress={onClose} hitSlop={12}>
              <Text style={styles.x}>✕</Text>
            </Pressable>
          </View>

          <TextInput
            style={styles.input}
            placeholder="Nome (ex.: Nubank)"
            placeholderTextColor={colors.muted}
            value={name}
            onChangeText={setName}
          />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Fecha no dia"
              placeholderTextColor={colors.muted}
              keyboardType="number-pad"
              value={closing}
              onChangeText={setClosing}
            />
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Vence no dia"
              placeholderTextColor={colors.muted}
              keyboardType="number-pad"
              value={due}
              onChangeText={setDue}
            />
          </View>
          <Text style={styles.note}>
            Compras feitas no próprio dia do fechamento entram na fatura seguinte (o chamado "melhor dia de compra").
          </Text>

          <Pressable style={[styles.save, saving && { opacity: 0.5 }]} onPress={submit} disabled={saving}>
            <Text style={styles.saveText}>{saving ? 'Salvando...' : 'Salvar cartão'}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const makeStyles = (colors: Colors) => StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 },
  headRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14 },
  title: { color: colors.text, fontSize: 20, fontWeight: '800' },
  x: { color: colors.muted, fontSize: 22 },
  input: { backgroundColor: colors.cardAlt, borderRadius: 10, color: colors.text, padding: 12, fontSize: 15, marginBottom: 8 },
  note: { color: colors.muted, fontSize: 12, marginBottom: 14 },
  save: { backgroundColor: colors.accent, borderRadius: 12, padding: 14, alignItems: 'center' },
  saveText: { color: '#fff', fontWeight: '700' },
});

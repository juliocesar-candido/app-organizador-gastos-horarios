import React, { useEffect, useMemo, useState } from 'react';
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
import { useTheme, type Colors } from '../theme';

export const MOODS = [
  { e: '😄', l: 'Feliz' },
  { e: '😎', l: 'Confiante' },
  { e: '🤩', l: 'Animado' },
  { e: '🥳', l: 'Comemorando' },
  { e: '🙂', l: 'Tranquilo' },
  { e: '🤔', l: 'Pensativo' },
  { e: '😴', l: 'Cansado' },
  { e: '😤', l: 'Estressado' },
  { e: '😰', l: 'Ansioso' },
  { e: '😔', l: 'Desanimado' },
  { e: '🤒', l: 'Doente' },
  { e: '🎯', l: 'Focado' },
];

type Props = {
  visible: boolean;
  name: string;
  emoji: string;
  onClose: () => void;
  onSave: (name: string, emoji: string) => Promise<void>;
};

export default function ProfileModal({ visible, name, emoji, onClose, onSave }: Props) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [n, setN] = useState(name);
  const [e, setE] = useState(emoji);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setN(name);
      setE(emoji);
    }
  }, [visible, name, emoji]);

  async function save() {
    if (!n.trim()) {
      Alert.alert('Falta o nome', 'Escolha como você quer ser chamado.');
      return;
    }
    setSaving(true);
    try {
      await onSave(n.trim(), e);
      onClose();
    } catch (err) {
      Alert.alert('Erro ao salvar', err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  }

  const mood = MOODS.find((m) => m.e === e);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.sheet}>
          <View style={styles.headRow}>
            <Text style={styles.title}>Perfil</Text>
            <Pressable onPress={onClose} hitSlop={12}>
              <Text style={styles.x}>✕</Text>
            </Pressable>
          </View>

          <View style={styles.preview}>
            <Text style={styles.previewEmoji}>{e}</Text>
            <Text style={styles.previewMood}>{mood ? mood.l : ' '}</Text>
          </View>

          <Text style={styles.label}>Seu nome</Text>
          <TextInput
            style={styles.input}
            placeholder="Como quer ser chamado"
            placeholderTextColor={colors.muted}
            value={n}
            onChangeText={setN}
            maxLength={30}
          />

          <Text style={styles.label}>Como você está hoje?</Text>
          <Text style={styles.sub}>O emoji é seu avatar. Troque quando o humor mudar.</Text>
          <ScrollView style={{ maxHeight: 220 }}>
            <View style={styles.grid}>
              {MOODS.map((m) => (
                <Pressable key={m.e} style={styles.cellWrap} onPress={() => setE(m.e)}>
                  <View style={[styles.cell, m.e === e && styles.cellOn]}>
                    <Text style={styles.cellEmoji}>{m.e}</Text>
                    <Text style={styles.cellLabel} numberOfLines={1}>
                      {m.l}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </View>
          </ScrollView>

          <Pressable style={[styles.save, saving && { opacity: 0.5 }]} onPress={save} disabled={saving}>
            <Text style={styles.saveText}>{saving ? 'Salvando...' : 'Salvar'}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
    sheet: { backgroundColor: colors.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 },
    headRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
    title: { color: colors.text, fontSize: 20, fontWeight: '800' },
    x: { color: colors.muted, fontSize: 22 },
    preview: { alignItems: 'center', marginVertical: 8 },
    previewEmoji: { fontSize: 56 },
    previewMood: { color: colors.muted, marginTop: 2 },
    label: { color: colors.text, fontWeight: '700', marginTop: 8, marginBottom: 6 },
    sub: { color: colors.muted, fontSize: 12, marginBottom: 8 },
    input: { backgroundColor: colors.cardAlt, borderRadius: 10, color: colors.text, padding: 12, fontSize: 16 },
    grid: { flexDirection: 'row', flexWrap: 'wrap' },
    cellWrap: { width: '25%', padding: 3 },
    cell: { alignItems: 'center', paddingVertical: 8, borderRadius: 12, borderWidth: 2, borderColor: 'transparent', backgroundColor: colors.cardAlt },
    cellOn: { borderColor: colors.accent },
    cellEmoji: { fontSize: 26 },
    cellLabel: { color: colors.muted, fontSize: 10, marginTop: 2 },
    save: { backgroundColor: colors.accent, borderRadius: 12, padding: 14, alignItems: 'center', marginTop: 12 },
    saveText: { color: '#fff', fontWeight: '700' },
  });

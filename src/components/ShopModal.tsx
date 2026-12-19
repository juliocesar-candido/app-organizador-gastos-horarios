import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { buyItem, fetchOwned, SHOP_THEMES, type ShopTheme } from '../lib/shop';
import { fetchBalance } from '../lib/coins';
import { useTheme, type Colors } from '../theme';

type Props = { visible: boolean; onClose: () => void };

export default function ShopModal({ visible, onClose }: Props) {
  const { colors, themeId, setThemeId } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const [balance, setBalance] = useState<number | null>(null);
  const [owned, setOwned] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [b, o] = await Promise.all([fetchBalance(), fetchOwned()]);
      setBalance(b);
      setOwned(o);
    } catch (e) {
      Alert.alert('Erro', e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (visible) load();
  }, [visible, load]);

  function confirmBuy(t: ShopTheme) {
    if (balance !== null && balance < t.price) {
      Alert.alert('Moedas insuficientes', `Faltam ${t.price - balance} 🪙 para o tema ${t.name}.`);
      return;
    }
    Alert.alert(`Comprar ${t.name}?`, `Custa ${t.price} 🪙.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Comprar',
        onPress: async () => {
          setBusy(t.id);
          try {
            await buyItem(t.id, t.price);
            setThemeId(t.id);
            await load();
          } catch (e) {
            Alert.alert('Não deu', e instanceof Error ? e.message : String(e));
          } finally {
            setBusy(null);
          }
        },
      },
    ]);
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.root, { paddingTop: insets.top + 8, paddingBottom: Math.max(insets.bottom, 12) }]}>
        <View style={styles.header}>
          <Text style={styles.title}>🛍️ Loja</Text>
          <View style={{ flex: 1 }} />
          <Text style={styles.balance}>🪙 {balance ?? '…'}</Text>
          <Pressable onPress={onClose} hitSlop={12} style={styles.close}>
            <Text style={styles.closeText}>✕</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
          <Text style={styles.section}>TEMAS</Text>
          {loading && owned.length === 0 && <ActivityIndicator color={colors.accent} style={{ marginTop: 20 }} />}
          {SHOP_THEMES.map((t) => {
            const has = t.price === 0 || owned.includes(t.id);
            const active = themeId === t.id;
            return (
              <View key={t.id} style={[styles.item, active && { borderColor: colors.accent }]}>
                <View style={[styles.preview, { backgroundColor: t.colors.bg, borderColor: t.colors.border }]}>
                  <View style={[styles.previewCard, { backgroundColor: t.colors.card, borderColor: t.colors.border }]}>
                    <View style={[styles.dot, { backgroundColor: t.colors.accent }]} />
                    <View style={[styles.line, { backgroundColor: t.colors.text }]} />
                  </View>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>
                    {t.emoji} {t.name}
                  </Text>
                  <Text style={styles.sub}>{t.price === 0 ? 'Grátis' : has ? 'Comprado' : `${t.price} 🪙`}</Text>
                </View>
                {active ? (
                  <Text style={styles.using}>Em uso</Text>
                ) : has ? (
                  <Pressable style={styles.btn} onPress={() => setThemeId(t.id)}>
                    <Text style={styles.btnText}>Usar</Text>
                  </Pressable>
                ) : (
                  <Pressable style={[styles.btn, busy === t.id && { opacity: 0.5 }]} disabled={busy !== null} onPress={() => confirmBuy(t)}>
                    <Text style={styles.btnText}>Comprar</Text>
                  </Pressable>
                )}
              </View>
            );
          })}
        </ScrollView>
      </View>
    </Modal>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: 16 },
    header: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
    title: { color: colors.text, fontSize: 22, fontWeight: '800' },
    balance: { color: colors.amber, fontSize: 18, fontWeight: '800', marginRight: 14 },
    close: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
    closeText: { color: colors.muted, fontSize: 16 },
    section: { color: colors.muted, fontSize: 12, letterSpacing: 1, marginTop: 12, marginBottom: 8 },
    item: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1.5,
      borderRadius: 16,
      padding: 12,
      marginBottom: 10,
      gap: 12,
    },
    preview: { width: 64, height: 64, borderRadius: 12, borderWidth: 1, padding: 8, justifyContent: 'center' },
    previewCard: { borderRadius: 8, borderWidth: 1, padding: 6, gap: 5 },
    dot: { width: 12, height: 12, borderRadius: 6 },
    line: { height: 4, borderRadius: 2, width: '70%', opacity: 0.8 },
    name: { color: colors.text, fontSize: 17, fontWeight: '700' },
    sub: { color: colors.muted, fontSize: 13, marginTop: 2 },
    using: { color: colors.accent, fontWeight: '700' },
    btn: { backgroundColor: colors.accent, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 16 },
    btnText: { color: '#fff', fontWeight: '700' },
  });

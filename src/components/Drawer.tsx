import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, BackHandler, Dimensions, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as api from '../lib/api';
import { fetchBalance } from '../lib/coins';
import { computeStats } from '../lib/gamification';
import type { Stats } from '../lib/gamification';
import { usePrivacy } from '../context/Privacy';
import { useTheme, type Colors } from '../theme';

type Props = {
  open: boolean;
  onClose: () => void;
  name: string;
  email: string;
  emoji: string;
  onProfile: () => void;
  onBadges: (stats: Stats | null) => void;
  onManual: () => void;
  onShop: () => void;
  onSignOut: () => void;
};

// Barra lateral estilo Twitter/X: abre pela esquerda ao tocar no avatar.
export default function Drawer({ open, onClose, name, email, emoji, onProfile, onBadges, onManual, onShop, onSignOut }: Props) {
  const { colors, themeId, setThemeId } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { hidden, setHidden } = usePrivacy();
  const insets = useSafeAreaInsets();

  const width = Math.min(340, Dimensions.get('window').width * 0.82);
  const x = useRef(new Animated.Value(-width)).current;
  const fade = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = useState(open);
  const [stats, setStats] = useState<Stats | null>(null);
  const [coins, setCoins] = useState<number | null>(null);

  useEffect(() => {
    if (open) {
      setMounted(true);
      Animated.parallel([
        Animated.timing(x, { toValue: 0, duration: 220, useNativeDriver: true }),
        Animated.timing(fade, { toValue: 1, duration: 220, useNativeDriver: true }),
      ]).start();
      let alive = true;
      api
        .fetchStatRows()
        .then((rows) => alive && setStats(computeStats(rows)))
        .catch(() => {});
      fetchBalance()
        .then((b) => alive && setCoins(b))
        .catch(() => {});
      return () => {
        alive = false;
      };
    }
    Animated.parallel([
      Animated.timing(x, { toValue: -width, duration: 180, useNativeDriver: true }),
      Animated.timing(fade, { toValue: 0, duration: 180, useNativeDriver: true }),
    ]).start(({ finished }) => {
      if (finished) setMounted(false);
    });
  }, [open, width, x, fade]);

  useEffect(() => {
    if (!open) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [open, onClose]);

  if (!mounted) return null;

  const row = (emojiIcon: string, label: string, onPress?: () => void, right?: React.ReactNode, danger?: boolean) => (
    <Pressable style={styles.row} onPress={onPress} disabled={!onPress}>
      <Text style={styles.rowEmoji}>{emojiIcon}</Text>
      <Text style={[styles.rowLabel, danger && { color: colors.red }]}>{label}</Text>
      {right}
    </Pressable>
  );

  return (
    <View style={styles.overlay}>
      <Animated.View style={[styles.backdrop, { opacity: fade }]}>
        <Pressable style={{ flex: 1 }} onPress={onClose} />
      </Animated.View>

      <Animated.View
        style={[
          styles.panel,
          { width, paddingTop: insets.top + 16, paddingBottom: Math.max(insets.bottom, 12), transform: [{ translateX: x }] },
        ]}
      >
        <ScrollView showsVerticalScrollIndicator={false}>
          <Pressable onPress={onProfile}>
            <View style={styles.avatar}>
              <Text style={styles.avatarEmoji}>{emoji}</Text>
            </View>
            <Text style={styles.name} numberOfLines={1}>
              {name}
            </Text>
            <Text style={styles.email} numberOfLines={1}>
              {email}
            </Text>
          </Pressable>

          {stats && (
            <View style={styles.statsBox}>
              <View style={styles.statsRow}>
                <Text style={styles.stat}>
                  🔥 <Text style={styles.statBold}>{stats.streak}</Text> {stats.streak === 1 ? 'dia' : 'dias'}
                </Text>
                <Text style={styles.stat}>
                  Nível <Text style={styles.statBold}>{stats.level}</Text>
                </Text>
                <Text style={styles.stat}>
                  <Text style={styles.statBold}>{stats.points}</Text> pts
                </Text>
              </View>
              <Text style={styles.rank}>
                {stats.rank}
                {coins !== null ? `  ·  🪙 ${coins}` : ''}
              </Text>
              <View style={styles.bar}>
                <View style={[styles.barFill, { width: `${Math.round(stats.levelProgress * 100)}%` }]} />
              </View>
            </View>
          )}

          <View style={styles.divider} />

          {row('👤', 'Perfil e humor', onProfile)}
          {row('🛍️', 'Loja', onShop)}
          {row('🏆', 'Conquistas', () => onBadges(stats))}
          {row('📖', 'Como usar', onManual)}
          {row(
            '🙈',
            'Esconder valores',
            () => setHidden(!hidden),
            <Switch value={hidden} onValueChange={setHidden} />,
          )}

          <View style={styles.themeRow}>
            <Text style={styles.rowEmoji}>🎨</Text>
            <Text style={styles.rowLabel}>Tema</Text>
            <View style={styles.chips}>
              {(['dark', 'light'] as const).map((m) => (
                <Pressable key={m} onPress={() => setThemeId(m)} style={[styles.chip, themeId === m && styles.chipOn]}>
                  <Text style={[styles.chipText, themeId === m && { color: '#fff', fontWeight: '700' }]}>
                    {m === 'dark' ? 'Escuro' : 'Claro'}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.divider} />
          {row('🚪', 'Sair da conta', onSignOut, undefined, true)}
        </ScrollView>
      </Animated.View>
    </View>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 50, elevation: 50 },
    backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.55)' },
    panel: {
      position: 'absolute',
      top: 0,
      bottom: 0,
      left: 0,
      backgroundColor: colors.card,
      paddingHorizontal: 20,
      borderRightColor: colors.border,
      borderRightWidth: 1,
    },
    avatar: {
      width: 72,
      height: 72,
      borderRadius: 36,
      backgroundColor: colors.cardAlt,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 2,
      borderColor: colors.accent,
    },
    avatarEmoji: { fontSize: 38 },
    name: { color: colors.text, fontSize: 22, fontWeight: '800', marginTop: 12 },
    email: { color: colors.muted, fontSize: 13, marginTop: 2 },
    statsBox: { marginTop: 14 },
    statsRow: { flexDirection: 'row', justifyContent: 'space-between' },
    stat: { color: colors.muted, fontSize: 14 },
    statBold: { color: colors.text, fontWeight: '800' },
    rank: { color: colors.accent, fontSize: 13, marginTop: 6 },
    bar: { height: 6, backgroundColor: colors.cardAlt, borderRadius: 3, marginTop: 8, overflow: 'hidden' },
    barFill: { height: 6, backgroundColor: colors.accent, borderRadius: 3 },
    divider: { height: 1, backgroundColor: colors.border, marginVertical: 14 },
    row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13 },
    rowEmoji: { fontSize: 22, width: 38 },
    rowLabel: { color: colors.text, fontSize: 17, fontWeight: '600', flex: 1 },
    themeRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
    chips: { flexDirection: 'row', gap: 6 },
    chip: { backgroundColor: colors.cardAlt, borderRadius: 999, paddingVertical: 6, paddingHorizontal: 12 },
    chipOn: { backgroundColor: colors.accent },
    chipText: { color: colors.muted, fontSize: 13 },
  });

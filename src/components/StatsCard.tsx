import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Stats } from '../lib/gamification';
import { useTheme, type Colors } from '../theme';

export function BadgesSheet({ visible, stats, onClose }: { visible: boolean; stats: Stats | null; onClose: () => void }) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <Text style={styles.sheetTitle}>Conquistas</Text>
          {stats ? (
            <>
              <Text style={styles.rules}>
                +10 pts por meta · +5 se tiver temporizador · +20 por dia 100% cumprido. Dias perfeitos seguidos formam sua
                sequência. Melhor sequência: {stats.bestStreak}.
              </Text>
              <ScrollView>
                {stats.badges.map((b) => (
                  <View key={b.id} style={[styles.badge, !b.unlocked && { opacity: 0.4 }]}>
                    <Text style={styles.badgeEmoji}>{b.unlocked ? b.emoji : '🔒'}</Text>
                    <View>
                      <Text style={styles.badgeName}>{b.name}</Text>
                      <Text style={styles.badgeHint}>{b.hint}</Text>
                    </View>
                  </View>
                ))}
              </ScrollView>
            </>
          ) : (
            <Text style={styles.rules}>Carregando suas conquistas...</Text>
          )}
          <Pressable style={styles.close} onPress={onClose}>
            <Text style={styles.closeText}>Fechar</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

export default function StatsCard({ stats }: { stats: Stats }) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [open, setOpen] = useState(false);
  const unlocked = stats.badges.filter((b) => b.unlocked);

  return (
    <>
      <Pressable style={styles.card} onPress={() => setOpen(true)}>
        <View style={styles.top}>
          <View>
            <Text style={styles.level}>Nível {stats.level}</Text>
            <Text style={styles.rank}>{stats.rank}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.streak}>
              🔥 {stats.streak} {stats.streak === 1 ? 'dia' : 'dias'}
            </Text>
            <Text style={styles.points}>{stats.points} pts</Text>
          </View>
        </View>
        <View style={styles.bar}>
          <View style={[styles.barFill, { width: `${Math.round(stats.levelProgress * 100)}%` }]} />
        </View>
        <Text style={styles.hint}>
          Faltam {stats.pointsToNext} pts para o próximo nível · {unlocked.length}/{stats.badges.length} conquistas
        </Text>
      </Pressable>

      <BadgesSheet visible={open} stats={stats} onClose={() => setOpen(false)} />
    </>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    card: { backgroundColor: colors.card, borderRadius: 16, padding: 14, borderColor: colors.border, borderWidth: 1 },
    top: { flexDirection: 'row', justifyContent: 'space-between' },
    level: { color: colors.text, fontSize: 20, fontWeight: '800' },
    rank: { color: colors.accent, fontSize: 13, marginTop: 2 },
    streak: { color: colors.amber, fontSize: 16, fontWeight: '700' },
    points: { color: colors.muted, fontSize: 13, marginTop: 2 },
    bar: { height: 8, backgroundColor: colors.cardAlt, borderRadius: 4, marginTop: 12, overflow: 'hidden' },
    barFill: { height: 8, backgroundColor: colors.accent, borderRadius: 4 },
    hint: { color: colors.muted, fontSize: 12, marginTop: 8 },
    backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
    sheet: {
      backgroundColor: colors.card,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      padding: 20,
      maxHeight: '80%',
    },
    sheetTitle: { color: colors.text, fontSize: 20, fontWeight: '800', marginBottom: 6 },
    rules: { color: colors.muted, fontSize: 13, marginBottom: 14 },
    badge: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
    badgeEmoji: { fontSize: 30, width: 48 },
    badgeName: { color: colors.text, fontSize: 16, fontWeight: '600' },
    badgeHint: { color: colors.muted, fontSize: 12 },
    close: { backgroundColor: colors.cardAlt, borderRadius: 12, padding: 14, alignItems: 'center', marginTop: 12 },
    closeText: { color: colors.text, fontWeight: '700' },
  });

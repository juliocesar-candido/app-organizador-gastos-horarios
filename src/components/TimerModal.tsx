import React, { useEffect, useState } from 'react';
import { useMemo } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Task } from '../types';
import { clearTimer, formatRemaining, getTimer, startTimer } from '../lib/timer';
import { useTheme, type Colors } from '../theme';

type Props = {
  task: Task | null;
  onClose: () => void;
  onComplete: (task: Task) => void;
};

export default function TimerModal({ task, onClose, onComplete }: Props) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());

  // ao abrir, recupera um temporizador que já estava rodando
  useEffect(() => {
    let alive = true;
    setEndsAt(null);
    if (task) {
      getTimer(task.id).then((v) => alive && setEndsAt(v));
    }
    return () => {
      alive = false;
    };
  }, [task?.id]);

  useEffect(() => {
    if (!endsAt) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [endsAt]);

  if (!task) return null;

  const minutes = task.timer_minutes ?? 0;
  const remaining = endsAt ? endsAt - now : minutes * 60_000;
  const finished = !!endsAt && remaining <= 0;

  async function start() {
    if (!task) return;
    setNow(Date.now());
    setEndsAt(await startTimer(task.id, minutes));
  }

  async function giveUp() {
    if (!task) return;
    await clearTimer(task.id);
    setEndsAt(null);
  }

  async function complete() {
    if (!task) return;
    await clearTimer(task.id);
    onComplete(task);
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.box}>
          <Text style={styles.title}>{task.title}</Text>
          <Text style={[styles.clock, finished && { color: colors.green }]}>
            {finished ? '00:00' : formatRemaining(remaining)}
          </Text>

          {!endsAt && (
            <>
              <Text style={styles.info}>Só dá pra concluir depois de {minutes} min de foco.</Text>
              <Pressable style={styles.primary} onPress={start}>
                <Text style={styles.primaryText}>Começar</Text>
              </Pressable>
            </>
          )}

          {endsAt && !finished && (
            <>
              <Text style={styles.info}>Pode fechar o app, o tempo continua correndo.</Text>
              <Pressable style={styles.secondary} onPress={giveUp}>
                <Text style={styles.secondaryText}>Desistir e zerar</Text>
              </Pressable>
            </>
          )}

          {finished && (
            <Pressable style={[styles.primary, { backgroundColor: colors.green }]} onPress={complete}>
              <Text style={styles.primaryText}>✅ Concluir meta</Text>
            </Pressable>
          )}

          <Pressable onPress={onClose} style={{ padding: 12 }}>
            <Text style={styles.link}>Voltar</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const makeStyles = (colors: Colors) => StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'center', padding: 24 },
  box: { backgroundColor: colors.card, borderRadius: 24, padding: 24, alignItems: 'center' },
  title: { color: colors.text, fontSize: 18, fontWeight: '700', textAlign: 'center' },
  clock: { color: colors.text, fontSize: 64, fontWeight: '800', marginVertical: 16, fontVariant: ['tabular-nums'] },
  info: { color: colors.muted, textAlign: 'center', marginBottom: 16 },
  primary: { backgroundColor: colors.accent, borderRadius: 12, paddingVertical: 14, paddingHorizontal: 32 },
  primaryText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  secondary: { backgroundColor: colors.cardAlt, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 24 },
  secondaryText: { color: colors.text },
  link: { color: colors.accent },
});

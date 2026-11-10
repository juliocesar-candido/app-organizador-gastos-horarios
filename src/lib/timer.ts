import AsyncStorage from '@react-native-async-storage/async-storage';

// O fim do temporizador fica salvo no aparelho. Se você fechar o app e voltar,
// o tempo continua contando (o relógio é o horário real, não um contador em memória).
const key = (taskId: string) => `timer:${taskId}`;

export async function startTimer(taskId: string, minutes: number): Promise<number> {
  const endsAt = Date.now() + minutes * 60_000;
  await AsyncStorage.setItem(key(taskId), String(endsAt));
  return endsAt;
}

export async function getTimer(taskId: string): Promise<number | null> {
  const v = await AsyncStorage.getItem(key(taskId));
  return v ? Number(v) : null;
}

export async function clearTimer(taskId: string): Promise<void> {
  await AsyncStorage.removeItem(key(taskId));
}

export function formatRemaining(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

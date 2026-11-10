import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './src/lib/supabase';
import AuthScreen from './src/screens/AuthScreen';
import TasksScreen from './src/screens/TasksScreen';
import { colors } from './src/theme';

type Tab = 'tasks' | 'expenses';

function Main() {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('tasks');

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <Text style={styles.brand}>Organiza</Text>
        <Pressable
          onPress={() =>
            Alert.alert('Sair da conta?', undefined, [
              { text: 'Cancelar', style: 'cancel' },
              { text: 'Sair', style: 'destructive', onPress: () => supabase.auth.signOut() },
            ])
          }
        >
          <Text style={styles.logout}>Sair</Text>
        </Pressable>
      </View>

      <View style={{ flex: 1 }}>
        {tab === 'tasks' ? (
          <TasksScreen />
        ) : (
          <View style={styles.soon}>
            <Text style={styles.soonEmoji}>💸</Text>
            <Text style={styles.soonTitle}>Gastos</Text>
            <Text style={styles.soonText}>Esta parte vem na próxima etapa.</Text>
          </View>
        )}
      </View>

      <View style={[styles.tabs, { paddingBottom: Math.max(insets.bottom, 8) }]}>
        <Pressable style={styles.tab} onPress={() => setTab('tasks')}>
          <Text style={[styles.tabText, tab === 'tasks' && styles.tabActive]}>📅 Tarefas</Text>
        </Pressable>
        <Pressable style={styles.tab} onPress={() => setTab('expenses')}>
          <Text style={[styles.tabText, tab === 'expenses' && styles.tabActive]}>💸 Gastos</Text>
        </Pressable>
      </View>
    </View>
  );
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {!ready ? (
        <View style={[styles.root, { justifyContent: 'center' }]}>
          <ActivityIndicator color={colors.accent} />
        </View>
      ) : session ? (
        <Main />
      ) : (
        <AuthScreen />
      )}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10 },
  brand: { color: colors.text, fontSize: 22, fontWeight: '800' },
  logout: { color: colors.muted },
  tabs: { flexDirection: 'row', backgroundColor: colors.card, borderTopColor: colors.border, borderTopWidth: 1 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 12 },
  tabText: { color: colors.muted, fontSize: 14, fontWeight: '600' },
  tabActive: { color: colors.accent },
  soon: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  soonEmoji: { fontSize: 48 },
  soonTitle: { color: colors.text, fontSize: 22, fontWeight: '800', marginTop: 8 },
  soonText: { color: colors.muted, marginTop: 4 },
});

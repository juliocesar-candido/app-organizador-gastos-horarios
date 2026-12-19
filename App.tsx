import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './src/lib/supabase';
import AuthScreen from './src/screens/AuthScreen';
import TasksScreen from './src/screens/TasksScreen';
import ExpensesScreen from './src/screens/ExpensesScreen';
import Drawer from './src/components/Drawer';
import ProfileModal from './src/components/ProfileModal';
import ManualModal from './src/components/ManualModal';
import ShopModal from './src/components/ShopModal';
import { BadgesSheet } from './src/components/StatsCard';
import type { Stats } from './src/lib/gamification';
import { PrivacyProvider, usePrivacy } from './src/context/Privacy';
import { ThemeProvider, useTheme, type Colors } from './src/theme';

type Tab = 'tasks' | 'expenses';

function Main({ session }: { session: Session }) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const { hidden, toggleHidden } = usePrivacy();
  const [tab, setTab] = useState<Tab>('tasks');
  const [drawer, setDrawer] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [badgeStats, setBadgeStats] = useState<Stats | null>(null);
  const [badgesOpen, setBadgesOpen] = useState(false);

  const meta = (session.user.user_metadata ?? {}) as { display_name?: string; avatar_emoji?: string };
  const email = session.user.email ?? '';
  const name = meta.display_name?.trim() || email.split('@')[0] || 'Você';
  const emoji = meta.avatar_emoji || '🙂';

  async function saveProfile(newName: string, newEmoji: string) {
    const { error } = await supabase.auth.updateUser({ data: { display_name: newName, avatar_emoji: newEmoji } });
    if (error) throw new Error(error.message);
  }

  function signOut() {
    Alert.alert('Sair da conta?', undefined, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: () => supabase.auth.signOut() },
    ]);
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <Pressable style={styles.avatar} onPress={() => setDrawer(true)} hitSlop={8}>
          <Text style={styles.avatarEmoji}>{emoji}</Text>
        </Pressable>
        <Text style={styles.brand}>Organiza</Text>
        <View style={{ flex: 1 }} />
        {tab === 'expenses' && (
          <Pressable onPress={toggleHidden} hitSlop={12}>
            <Text style={styles.eye}>{hidden ? '🙈' : '👁️'}</Text>
          </Pressable>
        )}
      </View>

      <View style={{ flex: 1 }}>{tab === 'tasks' ? <TasksScreen /> : <ExpensesScreen />}</View>

      <View style={[styles.tabs, { paddingBottom: Math.max(insets.bottom, 8) }]}>
        <Pressable style={styles.tab} onPress={() => setTab('tasks')}>
          <Text style={[styles.tabText, tab === 'tasks' && styles.tabActive]}>📅 Tarefas</Text>
        </Pressable>
        <Pressable style={styles.tab} onPress={() => setTab('expenses')}>
          <Text style={[styles.tabText, tab === 'expenses' && styles.tabActive]}>💸 Gastos</Text>
        </Pressable>
      </View>

      <Drawer
        open={drawer}
        onClose={() => setDrawer(false)}
        name={name}
        email={email}
        emoji={emoji}
        onProfile={() => {
          setDrawer(false);
          setProfileOpen(true);
        }}
        onBadges={(s) => {
          setDrawer(false);
          setBadgeStats(s);
          setBadgesOpen(true);
        }}
        onManual={() => {
          setDrawer(false);
          setManualOpen(true);
        }}
        onShop={() => {
          setDrawer(false);
          setShopOpen(true);
        }}
        onSignOut={() => {
          setDrawer(false);
          signOut();
        }}
      />

      <ProfileModal visible={profileOpen} name={name} emoji={emoji} onClose={() => setProfileOpen(false)} onSave={saveProfile} />
      <ShopModal visible={shopOpen} onClose={() => setShopOpen(false)} />
      <ManualModal visible={manualOpen} onClose={() => setManualOpen(false)} />
      <BadgesSheet visible={badgesOpen} stats={badgeStats} onClose={() => setBadgesOpen(false)} />
    </View>
  );
}

function Root() {
  const { colors, mode } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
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
    <View style={styles.root}>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      {!ready ? (
        <View style={[styles.root, { justifyContent: 'center' }]}>
          <ActivityIndicator color={colors.accent} />
        </View>
      ) : session ? (
        <Main session={session} />
      ) : (
        <AuthScreen />
      )}
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <PrivacyProvider>
          <Root />
        </PrivacyProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const makeStyles = (colors: Colors) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.bg },
    topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10 },
    avatar: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: colors.card,
      borderColor: colors.border,
      borderWidth: 1,
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: 10,
    },
    avatarEmoji: { fontSize: 22 },
    brand: { color: colors.text, fontSize: 22, fontWeight: '800' },
    eye: { fontSize: 24 },
    tabs: { flexDirection: 'row', backgroundColor: colors.card, borderTopColor: colors.border, borderTopWidth: 1 },
    tab: { flex: 1, alignItems: 'center', paddingVertical: 12 },
    tabText: { color: colors.muted, fontSize: 14, fontWeight: '600' },
    tabActive: { color: colors.accent },
  });

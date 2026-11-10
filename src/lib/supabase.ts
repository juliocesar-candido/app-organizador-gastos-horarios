import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Cole aqui os dados do seu projeto: Supabase > Project Settings > API
const SUPABASE_URL = 'https://sflfoayjgueblgyahayl.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_KBthsxZJCtZ7PZfRXJQ24Q_Jihulf4E';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

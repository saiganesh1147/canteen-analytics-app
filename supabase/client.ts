import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

// TODO: Replace with your real values. For development, using anon key is fine.
const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? 'https://YOUR-PROJECT.supabase.co';
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? 'YOUR-ANON-KEY';

// Debug: Log the environment variables (without exposing the actual keys)
console.log('Supabase URL configured:', SUPABASE_URL !== 'https://YOUR-PROJECT.supabase.co');
console.log('Supabase Key configured:', SUPABASE_ANON_KEY !== 'YOUR-ANON-KEY');

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
    storage: AsyncStorage as any,
  },
});



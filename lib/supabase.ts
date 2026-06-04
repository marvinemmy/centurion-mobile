import { createClient } from '@supabase/supabase-js'
import * as SecureStore from 'expo-secure-store'

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? ''
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? ''

const SecureStoreAdapter = {
  getItem: (key: string) => {
    try { return SecureStore.getItemAsync(key) } catch { return Promise.resolve(null) }
  },
  setItem: (key: string, value: string) => {
    try { return SecureStore.setItemAsync(key, value) } catch { return Promise.resolve() }
  },
  removeItem: (key: string) => {
    try { return SecureStore.deleteItemAsync(key) } catch { return Promise.resolve() }
  },
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: SecureStoreAdapter as any,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
})

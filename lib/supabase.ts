import { createClient, SupportedStorage } from '@supabase/supabase-js'
import * as SecureStore from 'expo-secure-store'

const supabaseUrl = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').trim()
const supabaseAnonKey = (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '').trim()

const SecureStoreAdapter: SupportedStorage = {
  getItem: async (key: string) => {
    try { return await SecureStore.getItemAsync(key) } catch { return null }
  },
  setItem: async (key: string, value: string) => {
    try { await SecureStore.setItemAsync(key, value) } catch {}
  },
  removeItem: async (key: string) => {
    try { await SecureStore.deleteItemAsync(key) } catch {}
  },
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: SecureStoreAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
})

import * as SecureStore from 'expo-secure-store'

const TTL_MS = 5 * 60 * 1000 // 5 minutes

type CacheEntry<T> = { data: T; ts: number }

export async function getCached<T>(key: string): Promise<T | null> {
  try {
    const raw = await SecureStore.getItemAsync('cache_' + key)
    if (!raw) return null
    const entry: CacheEntry<T> = JSON.parse(raw)
    if (Date.now() - entry.ts > TTL_MS) return null
    return entry.data
  } catch { return null }
}

export async function setCached<T>(key: string, data: T): Promise<void> {
  try {
    const entry: CacheEntry<T> = { data, ts: Date.now() }
    await SecureStore.setItemAsync('cache_' + key, JSON.stringify(entry))
  } catch {}
}

export async function clearCache(key?: string): Promise<void> {
  try {
    if (key) await SecureStore.deleteItemAsync('cache_' + key)
  } catch {}
}

const ALL_CACHE_KEYS = ['courses_list', 'podcasts_list']
const ALL_PREFS_KEYS = ['mv_recent_searches']

export async function clearAllCaches(): Promise<void> {
  await Promise.allSettled([
    ...ALL_CACHE_KEYS.map(k => SecureStore.deleteItemAsync('cache_' + k).catch(() => {})),
    ...ALL_PREFS_KEYS.map(k => SecureStore.deleteItemAsync(k).catch(() => {})),
  ])
}

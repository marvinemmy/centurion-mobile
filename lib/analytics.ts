import { supabase } from './supabase'
import * as Device from 'expo-device'
import * as Notifications from 'expo-notifications'
import * as SecureStore from 'expo-secure-store'
import Constants from 'expo-constants'

// Toutes les fonctions swallow silencieusement leurs erreurs pour ne jamais crasher l'app

export async function trackAppOpen(userId: string) {
  try {
    await supabase.from('app_sessions').insert({
      user_id: userId,
      device_model: Device.modelName,
      device_os: Device.osName,
      device_os_version: Device.osVersion,
      app_version: Constants.expoConfig?.version ?? '1.0.0',
      opened_at: new Date().toISOString(),
    })
  } catch {}
}

export async function trackLocation(userId: string) {
  try {
    const res = await fetch('https://ipapi.co/json/', { signal: AbortSignal.timeout(5000) })
    if (!res.ok) return
    const data = await res.json()
    if (!data.city && !data.country_name) return
    await supabase.from('user_locations').upsert({
      user_id: userId,
      city: data.city ?? null,
      country: data.country_name ?? null,
      ip: data.ip ?? null,
      updated_at: new Date().toISOString(),
    })
  } catch {}
}

export async function trackDownloadEvent(userId: string, itemId: string, itemType: 'podcast' | 'course') {
  try {
    await supabase.from('download_events').insert({
      user_id: userId,
      item_id: itemId,
      item_type: itemType,
      downloaded_at: new Date().toISOString(),
    })
  } catch {}
}

export async function trackContentView(userId: string, itemId: string, itemType: 'podcast' | 'course' | 'lesson') {
  try {
    await supabase.from('content_views').insert({
      user_id: userId,
      item_id: itemId,
      item_type: itemType,
      viewed_at: new Date().toISOString(),
    })
  } catch {}
}

export async function registerPushToken(userId: string) {
  try {
    if (!Device.isDevice) return
    const { status: existing } = await Notifications.getPermissionsAsync()
    let finalStatus = existing
    if (existing !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync()
      finalStatus = status
    }
    if (finalStatus !== 'granted') return
    const projectId = Constants.expoConfig?.extra?.eas?.projectId
    if (!projectId) return
    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data
    await supabase.from('device_tokens').upsert({
      user_id: userId,
      token,
      platform: Device.osName ?? 'android',
      device_model: Device.modelName,
      app_version: Constants.expoConfig?.version ?? '1.0.0',
      active: true,
      last_seen_at: new Date().toISOString(),
      registered_at: new Date().toISOString(),
    })
  } catch {}
}

export async function updateLastSeen(userId: string) {
  try {
    await supabase.from('device_tokens')
      .update({ last_seen_at: new Date().toISOString() })
      .eq('user_id', userId)
      .eq('active', true)
  } catch {}
}

export async function markTokenInactive(token: string) {
  try {
    await supabase.from('device_tokens')
      .update({ active: false, uninstalled_at: new Date().toISOString() })
      .eq('token', token)
  } catch {}
}

export async function updateStreak(): Promise<number> {
  try {
    const today = new Date().toDateString()
    const [lastOpenRaw, streakRaw] = await Promise.all([
      SecureStore.getItemAsync('mv_last_open_date'),
      SecureStore.getItemAsync('mv_streak'),
    ])
    const streak = parseInt(streakRaw ?? '0', 10) || 0
    if (lastOpenRaw === today) return streak

    let newStreak = 1
    if (lastOpenRaw) {
      const diffMs = new Date(today).getTime() - new Date(lastOpenRaw).getTime()
      const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24))
      newStreak = diffDays === 1 ? streak + 1 : 1
    }
    await Promise.all([
      SecureStore.setItemAsync('mv_last_open_date', today),
      SecureStore.setItemAsync('mv_streak', newStreak.toString()),
    ])
    return newStreak
  } catch { return 0 }
}

export async function getStreak(): Promise<number> {
  try {
    const today = new Date().toDateString()
    const [lastOpenRaw, streakRaw] = await Promise.all([
      SecureStore.getItemAsync('mv_last_open_date'),
      SecureStore.getItemAsync('mv_streak'),
    ])
    if (!lastOpenRaw || !streakRaw) return 0
    const diffMs = new Date(today).getTime() - new Date(lastOpenRaw).getTime()
    const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24))
    return diffDays <= 1 ? parseInt(streakRaw, 10) || 0 : 0
  } catch { return 0 }
}

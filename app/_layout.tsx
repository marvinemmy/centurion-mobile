import { useEffect, useRef, useState } from 'react'
import { View, Text, StyleSheet } from 'react-native'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { colors } from '../lib/theme'

// Lazy imports to avoid module-level crashes
let supabaseModule: typeof import('../lib/supabase') | null = null
let audioModule: typeof import('../lib/audio-player') | null = null

export default function RootLayout() {
  const [ready, setReady] = useState(false)
  const [authed, setAuthed] = useState(false)
  const [AudioPlayerProvider, setAudioPlayerProvider] = useState<React.ComponentType<{ children: React.ReactNode }> | null>(null)
  const fallbackRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    // Always show content after 5s max — no matter what
    fallbackRef.current = setTimeout(() => setReady(true), 5000)

    async function init() {
      try {
        // Load audio provider
        const audioMod = await import('../lib/audio-player')
        setAudioPlayerProvider(() => audioMod.AudioPlayerProvider)
        audioModule = audioMod

        // Load supabase and check session
        const sbMod = await import('../lib/supabase')
        supabaseModule = sbMod
        const { data: { session } } = await sbMod.supabase.auth.getSession()
        setAuthed(!!session)

        // Listen for auth changes
        sbMod.supabase.auth.onAuthStateChange((_event, session) => {
          setAuthed(!!session)
        })
      } catch (e) {
        // If anything fails, still show the app (login screen)
        console.warn('Init error:', e)
      } finally {
        setReady(true)
        if (fallbackRef.current) clearTimeout(fallbackRef.current)
      }
    }

    init()

    return () => {
      if (fallbackRef.current) clearTimeout(fallbackRef.current)
    }
  }, [])

  if (!ready) {
    return (
      <View style={s.splash}>
        <StatusBar style="light" />
        <Text style={s.splashMV}>MV</Text>
        <Text style={s.splashName}>MARCUS VANCE</Text>
      </View>
    )
  }

  const Wrapper = AudioPlayerProvider ?? (({ children }: { children: React.ReactNode }) => <>{children}</>)

  return (
    <SafeAreaProvider>
      <Wrapper>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
          {authed ? (
            <Stack.Screen name="(tabs)" />
          ) : (
            <Stack.Screen name="(auth)" />
          )}
          <Stack.Screen name="podcast/[id]" options={{ presentation: 'modal' }} />
          <Stack.Screen name="course/[slug]" />
        </Stack>
      </Wrapper>
    </SafeAreaProvider>
  )
}

const s = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: '#0A0A0A',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  splashMV: {
    fontSize: 72,
    fontWeight: '900',
    color: '#E8B84B',
    letterSpacing: -2,
  },
  splashName: {
    fontSize: 11,
    letterSpacing: 5,
    color: 'rgba(245,245,240,0.4)',
  },
})

import { useEffect, useRef, useState } from 'react'
import { View, Text, StyleSheet } from 'react-native'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { colors } from '../lib/theme'
import { AudioPlayerProvider } from '../lib/audio-player'

export default function RootLayout() {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)
  const fallbackRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    // Never stay blank — force ready after 4 seconds max
    fallbackRef.current = setTimeout(() => setReady(true), 4000)

    supabase.auth.getSession()
      .then(({ data: { session } }) => {
        setSession(session)
        setReady(true)
        if (fallbackRef.current) clearTimeout(fallbackRef.current)
      })
      .catch(() => {
        setReady(true)
        if (fallbackRef.current) clearTimeout(fallbackRef.current)
      })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => {
      subscription.unsubscribe()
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

  return (
    <AudioPlayerProvider>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
        {session ? (
          <Stack.Screen name="(tabs)" />
        ) : (
          <Stack.Screen name="(auth)" />
        )}
        <Stack.Screen name="podcast/[id]" options={{ presentation: 'modal' }} />
        <Stack.Screen name="course/[slug]" />
      </Stack>
    </AudioPlayerProvider>
  )
}

const s = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  splashMV: {
    fontFamily: 'serif',
    fontSize: 64,
    fontWeight: '900',
    color: colors.gold,
    letterSpacing: -2,
  },
  splashName: {
    fontFamily: 'Courier New',
    fontSize: 11,
    letterSpacing: 5,
    color: colors.muted,
  },
})

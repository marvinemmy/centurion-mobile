import { useEffect, useState } from 'react'
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native'
import { router } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { supabase } from '../../lib/supabase'
import { colors } from '../../lib/theme'

const QUICK_LINKS = [
  { label: 'Courses', sub: '1000+ lessons', route: '/(tabs)/courses' },
  { label: 'Podcasts', sub: 'Full library', route: '/(tabs)/podcasts' },
  { label: 'AI Advisor', sub: 'Powered by Claude', route: '/(tabs)/ai' },
]

export default function HomeScreen() {
  const [name, setName] = useState('')

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user?.email) setName(user.email.split('@')[0])
    })
  }, [])

  return (
    <SafeAreaView style={s.root} edges={['top']}>
      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <View style={s.header}>
          <Text style={s.eyebrow}>MARCUS VANCE</Text>
          <Text style={s.title}>{name ? `Welcome back,\n${name}.` : 'Welcome back.'}</Text>
        </View>

        <View style={s.section}>
          <Text style={s.sectionLabel}>QUICK ACCESS</Text>
          <View style={s.grid}>
            {QUICK_LINKS.map((item) => (
              <TouchableOpacity key={item.label} style={s.card} onPress={() => router.push(item.route as any)}>
                <Text style={s.cardTitle}>{item.label}</Text>
                <Text style={s.cardSub}>{item.sub}</Text>
                <Text style={s.cardArrow}>→</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={s.section}>
          <Text style={s.sectionLabel}>WHAT'S INCLUDED</Text>
          {[
            '1000+ courses across every discipline',
            'Full podcast library — stream or download',
            'AI Advisor powered by Marcus Intelligence',
            'Offline mode — learn anywhere',
            'Progress sync across all devices',
          ].map((line) => (
            <View key={line} style={s.featureRow}>
              <Text style={s.featureDot}>—</Text>
              <Text style={s.featureText}>{line}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  scroll: { paddingHorizontal: 24, paddingBottom: 40 },
  header: { paddingTop: 40, paddingBottom: 40, borderBottomWidth: 1, borderBottomColor: colors.border, marginBottom: 40 },
  eyebrow: { fontFamily: 'Courier New', fontSize: 10, letterSpacing: 4, color: colors.gold2, marginBottom: 16 },
  title: { fontSize: 38, fontWeight: '900', color: colors.fg, letterSpacing: -1.5, lineHeight: 42 },
  section: { marginBottom: 40 },
  sectionLabel: { fontFamily: 'Courier New', fontSize: 9, letterSpacing: 3, color: colors.muted, marginBottom: 16 },
  grid: { gap: 12 },
  card: {
    backgroundColor: colors.bg1, borderWidth: 1, borderColor: colors.border,
    borderRadius: 12, padding: 24,
  },
  cardTitle: { fontSize: 22, fontWeight: '900', color: colors.fg, letterSpacing: -0.5, marginBottom: 4 },
  cardSub: { fontSize: 13, color: colors.muted, marginBottom: 16 },
  cardArrow: { fontSize: 18, color: colors.gold2 },
  featureRow: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  featureDot: { color: colors.gold2, fontSize: 13, marginTop: 1 },
  featureText: { color: colors.muted, fontSize: 14, lineHeight: 20, flex: 1 },
})

import { useEffect, useState } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, Alert, ScrollView } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { supabase } from '../../lib/supabase'
import { getDownloadedSize } from '../../lib/downloads'
import { colors } from '../../lib/theme'

export default function ProfileScreen() {
  const [email, setEmail] = useState('')
  const [plan, setPlan] = useState('Member')
  const [downloadSize, setDownloadSize] = useState('...')

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return
      setEmail(user.email ?? '')
      const { data } = await supabase
        .from('profiles')
        .select('plan')
        .eq('id', user.id)
        .single()
      if (data?.plan) setPlan(data.plan)
    })
    getDownloadedSize().then(setDownloadSize)
  }, [])

  async function handleSignOut() {
    Alert.alert('Sign out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => supabase.auth.signOut() },
    ])
  }

  const accountRows = [
    { label: 'Email', value: email },
    { label: 'Plan', value: plan.charAt(0).toUpperCase() + plan.slice(1) },
  ]

  const storageRows = [
    { label: 'Downloaded content', value: downloadSize },
    { label: 'App version', value: '1.0.0' },
  ]

  return (
    <SafeAreaView style={s.root} edges={['top']}>
      <ScrollView contentContainerStyle={s.scroll}>
        <View style={s.header}>
          <Text style={s.eyebrow}>SETTINGS</Text>
          <Text style={s.title}>Profile</Text>
        </View>

        <View style={s.group}>
          <Text style={s.groupLabel}>ACCOUNT</Text>
          <View style={s.card}>
            {accountRows.map((row, i) => (
              <View key={row.label} style={[s.row, i < accountRows.length - 1 && s.rowBorder]}>
                <Text style={s.rowLabel}>{row.label}</Text>
                <Text style={s.rowValue} numberOfLines={1}>{row.value}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={s.group}>
          <Text style={s.groupLabel}>STORAGE</Text>
          <View style={s.card}>
            {storageRows.map((row, i) => (
              <View key={row.label} style={[s.row, i < storageRows.length - 1 && s.rowBorder]}>
                <Text style={s.rowLabel}>{row.label}</Text>
                <Text style={s.rowValue}>{row.value}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={s.group}>
          <TouchableOpacity style={s.signOutBtn} onPress={handleSignOut}>
            <Text style={s.signOutText}>Sign out</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  scroll: { paddingBottom: 60 },
  header: { paddingHorizontal: 24, paddingTop: 32, paddingBottom: 24, borderBottomWidth: 1, borderBottomColor: colors.border },
  eyebrow: { fontFamily: 'Courier New', fontSize: 9, letterSpacing: 3, color: colors.muted, marginBottom: 8 },
  title: { fontSize: 32, fontWeight: '900', color: colors.fg, letterSpacing: -1 },
  group: { marginTop: 32, paddingHorizontal: 24 },
  groupLabel: { fontFamily: 'Courier New', fontSize: 9, letterSpacing: 3, color: colors.muted, marginBottom: 12 },
  card: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, backgroundColor: colors.bg1, overflow: 'hidden' },
  row: { paddingHorizontal: 18, paddingVertical: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  rowLabel: { fontSize: 14, color: colors.muted },
  rowValue: { fontSize: 14, color: colors.fg, fontWeight: '600', maxWidth: '55%', textAlign: 'right' },
  signOutBtn: {
    borderWidth: 1, borderColor: 'rgba(255,80,80,0.25)',
    borderRadius: 12, backgroundColor: 'rgba(255,80,80,0.05)',
    paddingVertical: 16, alignItems: 'center',
  },
  signOutText: { color: '#FF5050', fontSize: 15, fontWeight: '700' },
})

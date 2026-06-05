import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Linking } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import * as Haptics from 'expo-haptics'
import Constants from 'expo-constants'
import { colors } from '../lib/theme'

const LINKS = [
  { label: 'Site web', url: 'https://marcusvance.com', icon: '⬡' },
  { label: 'Conditions d\'utilisation', url: 'https://marcusvance.com/terms', icon: '§' },
  { label: 'Politique de confidentialité', url: 'https://marcusvance.com/privacy', icon: '◈' },
  { label: 'Support', url: 'mailto:support@marcusvance.com', icon: '✉' },
]

export default function AboutScreen() {
  return (
    <SafeAreaView style={s.root} edges={['top', 'bottom']}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()}><Text style={s.back}>← Retour</Text></TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={s.scroll}>
        <View style={s.hero}>
          <View style={s.logoWrap}>
            <View style={s.logoRingOuter} />
            <View style={s.logoRingInner} />
            <View style={s.logoCircle}>
              <Text style={s.logo}>MV</Text>
            </View>
          </View>
          <Text style={s.appName}>MARCUS VANCE</Text>
          <Text style={s.version}>
            Version {Constants.expoConfig?.version ?? '1.0.0'}
            {Constants.expoConfig?.ios?.buildNumber || Constants.expoConfig?.android?.versionCode
              ? ` (${Constants.expoConfig?.android?.versionCode ?? Constants.expoConfig?.ios?.buildNumber})`
              : ''
            }
          </Text>
        </View>

        <View style={s.group}>
          <Text style={s.groupLabel}>À PROPOS</Text>
          <View style={s.card}>
            <Text style={s.description}>
              Marcus Vance est une plateforme d'apprentissage premium réservée aux membres du réseau P2P. Accédez à plus de 1000 cours, podcasts et ressources exclusives.
            </Text>
          </View>
        </View>

        <View style={s.group}>
          <Text style={s.groupLabel}>LIENS</Text>
          <View style={s.card}>
            {LINKS.map((link, i) => (
              <TouchableOpacity
                key={link.label}
                style={[s.row, i < LINKS.length - 1 && s.rowBorder]}
                onPress={() => { Haptics.selectionAsync(); Linking.openURL(link.url) }}
              >
                <Text style={s.rowIcon}>{link.icon}</Text>
                <Text style={s.rowLabel}>{link.label}</Text>
                <Text style={s.rowArrow}>→</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={s.group}>
          <Text style={s.groupLabel}>TECHNIQUE</Text>
          <View style={s.card}>
            {[
              { label: 'Plateforme', value: 'Expo SDK 56' },
              { label: 'Réseau', value: 'Supabase + P2P' },
              { label: 'Build', value: 'EAS Build' },
            ].map((row, i, arr) => (
              <View key={row.label} style={[s.row, i < arr.length - 1 && s.rowBorder]}>
                <Text style={s.rowLabel}>{row.label}</Text>
                <Text style={s.rowValue}>{row.value}</Text>
              </View>
            ))}
          </View>
        </View>

        <Text style={s.footer}>© 2026 Marcus Vance. Tous droits réservés.</Text>
      </ScrollView>
    </SafeAreaView>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: colors.border },
  back: { color: colors.gold2, fontSize: 14 },
  scroll: { paddingBottom: 60 },
  hero: { alignItems: 'center', paddingVertical: 40, gap: 12 },
  logoWrap: { width: 130, height: 130, alignItems: 'center', justifyContent: 'center', position: 'relative', marginBottom: 4 },
  logoRingOuter: { position: 'absolute', width: 130, height: 130, borderRadius: 65, borderWidth: 1, borderColor: 'rgba(196,150,58,0.10)' },
  logoRingInner: { position: 'absolute', width: 96, height: 96, borderRadius: 48, borderWidth: 1, borderColor: 'rgba(196,150,58,0.18)' },
  logoCircle: { width: 72, height: 72, borderRadius: 36, backgroundColor: 'rgba(196,150,58,0.08)', borderWidth: 1, borderColor: 'rgba(196,150,58,0.3)', alignItems: 'center', justifyContent: 'center' },
  logo: { fontSize: 28, fontWeight: '900', color: colors.gold, letterSpacing: -1 },
  appName: { fontFamily: 'Courier New', fontSize: 12, letterSpacing: 5, color: colors.fg },
  version: { fontFamily: 'Courier New', fontSize: 10, letterSpacing: 2, color: colors.muted },
  group: { marginTop: 24, paddingHorizontal: 24 },
  groupLabel: { fontFamily: 'Courier New', fontSize: 9, letterSpacing: 3, color: colors.muted, marginBottom: 10 },
  card: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, backgroundColor: colors.bg1, overflow: 'hidden' },
  description: { fontSize: 14, color: colors.muted, lineHeight: 22, padding: 18 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 14, gap: 12 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  rowIcon: { fontSize: 14, color: colors.gold2, width: 20, textAlign: 'center' },
  rowLabel: { flex: 1, fontSize: 14, color: colors.fg },
  rowValue: { fontSize: 13, color: colors.muted, fontFamily: 'Courier New' },
  rowArrow: { color: colors.dim, fontSize: 13 },
  footer: { fontFamily: 'Courier New', fontSize: 10, color: colors.dim, textAlign: 'center', marginTop: 32, letterSpacing: 1 },
})

import { useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform, Alert,
} from 'react-native'
import { router } from 'expo-router'
import { supabase } from '../../lib/supabase'
import { colors } from '../../lib/theme'

export default function RegisterScreen() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleRegister() {
    setLoading(true)
    const { error } = await supabase.auth.signUp({ email, password })
    setLoading(false)
    if (error) {
      Alert.alert('Error', error.message)
    } else {
      Alert.alert('Check your email', 'We sent a confirmation link.')
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={s.root}>
      <View style={s.inner}>
        <Text style={s.logo}>MARCUS VANCE</Text>
        <Text style={s.title}>Create account</Text>

        <TextInput
          style={s.input}
          placeholder="Email"
          placeholderTextColor={colors.dim}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
        />
        <TextInput
          style={s.input}
          placeholder="Password"
          placeholderTextColor={colors.dim}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="new-password"
        />

        <TouchableOpacity style={[s.btn, loading && s.btnDisabled]} onPress={handleRegister} disabled={loading}>
          <Text style={s.btnText}>{loading ? 'Creating…' : 'Create account →'}</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.back()} style={s.link}>
          <Text style={s.linkText}>Already have an account? Sign in</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  inner: { flex: 1, paddingHorizontal: 28, justifyContent: 'center', gap: 16 },
  logo: { fontFamily: 'Courier New', fontSize: 11, letterSpacing: 4, color: colors.gold2, marginBottom: 8 },
  title: { fontSize: 36, fontWeight: '900', color: colors.fg, letterSpacing: -1, marginBottom: 24 },
  input: {
    borderWidth: 1, borderColor: colors.border, borderRadius: 8,
    paddingHorizontal: 16, paddingVertical: 14, color: colors.fg,
    fontSize: 15, backgroundColor: colors.bg1,
  },
  btn: {
    backgroundColor: colors.gold, borderRadius: 100,
    paddingVertical: 16, alignItems: 'center', marginTop: 8,
  },
  btnDisabled: { opacity: 0.5 },
  btnText: { color: '#0A0A0A', fontWeight: '800', fontSize: 15, letterSpacing: 0.5 },
  link: { alignItems: 'center', marginTop: 8 },
  linkText: { color: colors.muted, fontSize: 14 },
})

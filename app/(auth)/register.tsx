import { useState, useRef } from 'react'
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform, Alert, ScrollView, Linking,
} from 'react-native'
import { router } from 'expo-router'
import * as Haptics from 'expo-haptics'
import { supabase } from '../../lib/supabase'
import { colors } from '../../lib/theme'

const TERMS_URL = 'https://marcusvance.com/terms'

type Errors = {
  firstName?: string
  lastName?: string
  email?: string
  password?: string
  terms?: string
}

function validate(firstName: string, lastName: string, email: string, password: string, accepted: boolean): Errors {
  const e: Errors = {}
  if (!firstName.trim()) e.firstName = 'Prénom requis'
  if (!lastName.trim()) e.lastName = 'Nom requis'
  if (!email.trim()) e.email = 'Email requis'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) e.email = 'Email invalide'
  if (!password) e.password = 'Mot de passe requis'
  else if (password.length < 8) e.password = '8 caractères minimum'
  if (!accepted) e.terms = 'Acceptez les conditions pour continuer'
  return e
}

function passwordStrength(pw: string): { level: 0 | 1 | 2 | 3; label: string; color: string } {
  if (pw.length === 0) return { level: 0, label: '', color: 'transparent' }
  let score = 0
  if (pw.length >= 8) score++
  if (/[A-Z]/.test(pw)) score++
  if (/[0-9]/.test(pw)) score++
  if (/[^A-Za-z0-9]/.test(pw)) score++
  if (score <= 1) return { level: 1, label: 'Faible', color: colors.error }
  if (score === 2) return { level: 2, label: 'Moyen', color: colors.gold }
  return { level: 3, label: 'Fort', color: colors.success }
}

export default function RegisterScreen() {
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [country, setCountry] = useState('')
  const [address, setAddress] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [accepted, setAccepted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<Errors>({})

  const lastNameRef = useRef<TextInput>(null)
  const emailRef = useRef<TextInput>(null)
  const passwordRef = useRef<TextInput>(null)
  const phoneRef = useRef<TextInput>(null)
  const countryRef = useRef<TextInput>(null)
  const addressRef = useRef<TextInput>(null)

  const strength = passwordStrength(password)

  async function handleRegister() {
    const e = validate(firstName, lastName, email, password, accepted)
    setErrors(e)
    if (Object.keys(e).length > 0) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
      return
    }

    setLoading(true)
    const { data, error } = await supabase.auth.signUp({ email: email.trim(), password })
    if (error) {
      setLoading(false)
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)
      return Alert.alert('Erreur', error.message)
    }

    if (data.user) {
      try {
        await supabase.from('profiles').upsert({
          id: data.user.id,
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          phone: phone.trim() || null,
          country: country.trim() || null,
          address: address.trim() || null,
        })
      } catch {}
    }

    setLoading(false)
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    Alert.alert('Vérifiez votre email', 'Un lien de confirmation vous a été envoyé à ' + email.trim())
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={s.root}>
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        <Text style={s.logo}>MARCUS VANCE</Text>
        <Text style={s.title}>Créer un compte</Text>

        {/* Name row */}
        <View style={s.row}>
          <View style={s.half}>
            <View style={s.fieldWrap}>
              <TextInput
                style={[s.input, errors.firstName ? s.inputError : undefined]}
                placeholder="Prénom"
                placeholderTextColor={colors.dim}
                value={firstName}
                onChangeText={v => { setFirstName(v); setErrors(e => ({ ...e, firstName: undefined })) }}
                autoCapitalize="words"
                returnKeyType="next"
                onSubmitEditing={() => lastNameRef.current?.focus()}
                blurOnSubmit={false}
              />
              {errors.firstName ? <Text style={s.errorText}>{errors.firstName}</Text> : null}
            </View>
          </View>
          <View style={s.half}>
            <View style={s.fieldWrap}>
              <TextInput
                ref={lastNameRef}
                style={[s.input, errors.lastName ? s.inputError : undefined]}
                placeholder="Nom"
                placeholderTextColor={colors.dim}
                value={lastName}
                onChangeText={v => { setLastName(v); setErrors(e => ({ ...e, lastName: undefined })) }}
                autoCapitalize="words"
                returnKeyType="next"
                onSubmitEditing={() => emailRef.current?.focus()}
                blurOnSubmit={false}
              />
              {errors.lastName ? <Text style={s.errorText}>{errors.lastName}</Text> : null}
            </View>
          </View>
        </View>

        {/* Email */}
        <View style={s.fieldWrap}>
          <TextInput
            ref={emailRef}
            style={[s.input, errors.email ? s.inputError : undefined]}
            placeholder="Email"
            placeholderTextColor={colors.dim}
            value={email}
            onChangeText={v => { setEmail(v); setErrors(e => ({ ...e, email: undefined })) }}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
            blurOnSubmit={false}
          />
          {errors.email ? <Text style={s.errorText}>{errors.email}</Text> : null}
        </View>

        {/* Password with show/hide toggle */}
        <View style={s.fieldWrap}>
          <View style={s.passwordWrap}>
            <TextInput
              ref={passwordRef}
              style={[s.input, s.passwordInput, errors.password ? s.inputError : undefined]}
              placeholder="Mot de passe (8+ car.)"
              placeholderTextColor={colors.dim}
              value={password}
              onChangeText={v => { setPassword(v); setErrors(e => ({ ...e, password: undefined })) }}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoComplete="new-password"
              returnKeyType="next"
              onSubmitEditing={() => phoneRef.current?.focus()}
              blurOnSubmit={false}
            />
            <TouchableOpacity
              style={s.eyeBtn}
              onPress={() => { Haptics.selectionAsync(); setShowPassword(v => !v) }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={s.eyeIcon}>{showPassword ? '🙈' : '👁'}</Text>
            </TouchableOpacity>
          </View>
          {/* Password strength bar */}
          {password.length > 0 && (
            <View style={s.strengthWrap}>
              <View style={s.strengthBar}>
                {[1, 2, 3].map(i => (
                  <View
                    key={i}
                    style={[s.strengthSeg, { backgroundColor: i <= strength.level ? strength.color : colors.border }]}
                  />
                ))}
              </View>
              <Text style={[s.strengthLabel, { color: strength.color }]}>{strength.label}</Text>
            </View>
          )}
          {errors.password ? <Text style={s.errorText}>{errors.password}</Text> : null}
        </View>

        {/* Optional fields */}
        <View style={s.fieldWrap}>
          <TextInput
            ref={phoneRef}
            style={s.input}
            placeholder="Téléphone (optionnel)"
            placeholderTextColor={colors.dim}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            autoCapitalize="none"
            returnKeyType="next"
            onSubmitEditing={() => countryRef.current?.focus()}
            blurOnSubmit={false}
          />
        </View>
        <View style={s.fieldWrap}>
          <TextInput
            ref={countryRef}
            style={s.input}
            placeholder="Pays (optionnel)"
            placeholderTextColor={colors.dim}
            value={country}
            onChangeText={setCountry}
            autoCapitalize="words"
            returnKeyType="next"
            onSubmitEditing={() => addressRef.current?.focus()}
            blurOnSubmit={false}
          />
        </View>
        <View style={s.fieldWrap}>
          <TextInput
            ref={addressRef}
            style={[s.input, { height: 70, textAlignVertical: 'top', paddingTop: 12 }]}
            placeholder="Adresse complète (optionnel)"
            placeholderTextColor={colors.dim}
            value={address}
            onChangeText={setAddress}
            multiline
            numberOfLines={2}
          />
        </View>

        {/* Terms */}
        <TouchableOpacity
          style={s.termsRow}
          onPress={() => { Haptics.selectionAsync(); setAccepted(a => !a); setErrors(e => ({ ...e, terms: undefined })) }}
          activeOpacity={0.7}
        >
          <View style={[s.checkbox, accepted && s.checkboxOn]}>
            {accepted && <Text style={s.checkmark}>✓</Text>}
          </View>
          <Text style={s.termsText}>
            J'accepte les{' '}
            <Text style={s.termsLink} onPress={() => Linking.openURL(TERMS_URL)}>conditions d'utilisation</Text>
          </Text>
        </TouchableOpacity>
        {errors.terms ? <Text style={[s.errorText, { marginLeft: 4 }]}>{errors.terms}</Text> : null}

        <TouchableOpacity style={[s.btn, loading && s.btnOff]} onPress={handleRegister} disabled={loading}>
          <Text style={s.btnText}>{loading ? 'Création en cours…' : 'Créer mon compte →'}</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.back()} style={s.link}>
          <Text style={s.linkText}>Déjà un compte ? Se connecter</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  scroll: { paddingHorizontal: 28, paddingTop: 72, paddingBottom: 40, gap: 12 },
  logo: { fontFamily: 'Courier New', fontSize: 11, letterSpacing: 4, color: colors.gold2, marginBottom: 4 },
  title: { fontSize: 32, fontWeight: '900', color: colors.fg, letterSpacing: -1, marginBottom: 8 },
  row: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  fieldWrap: { gap: 4 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 14, color: colors.fg, fontSize: 15, backgroundColor: colors.bg1 },
  inputError: { borderColor: 'rgba(255,80,80,0.5)' },
  errorText: { fontSize: 11, color: '#FF8080', fontFamily: 'Courier New' },
  passwordWrap: { position: 'relative' },
  passwordInput: { paddingRight: 50 },
  eyeBtn: { position: 'absolute', right: 14, top: 0, bottom: 0, justifyContent: 'center' },
  eyeIcon: { fontSize: 16 },
  strengthWrap: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 },
  strengthBar: { flex: 1, flexDirection: 'row', gap: 4 },
  strengthSeg: { flex: 1, height: 3, borderRadius: 2 },
  strengthLabel: { fontFamily: 'Courier New', fontSize: 9, letterSpacing: 1, minWidth: 36, textAlign: 'right' },
  termsRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginTop: 4 },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', marginTop: 1, flexShrink: 0 },
  checkboxOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  checkmark: { color: '#0A0A0A', fontSize: 12, fontWeight: '900' },
  termsText: { flex: 1, color: colors.muted, fontSize: 13, lineHeight: 20 },
  termsLink: { color: colors.gold2, textDecorationLine: 'underline' },
  btn: { backgroundColor: colors.gold, borderRadius: 100, paddingVertical: 16, alignItems: 'center', marginTop: 4 },
  btnOff: { opacity: 0.45 },
  btnText: { color: '#0A0A0A', fontWeight: '800', fontSize: 15 },
  link: { alignItems: 'center' },
  linkText: { color: colors.muted, fontSize: 14 },
})

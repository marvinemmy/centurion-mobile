import { useState, useRef, useEffect } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, Animated, Dimensions } from 'react-native'
import { router } from 'expo-router'
import * as Haptics from 'expo-haptics'
import { colors } from '../../lib/theme'

const { width } = Dimensions.get('window')

const SLIDES = [
  {
    icon: '◉',
    accent: '#A78BFA',
    ring: 'rgba(167,139,250,0.15)',
    title: 'Podcasts & Cours',
    body: 'Accédez à plus de 1000 leçons et épisodes de podcast. Apprenez à votre rythme, où que vous soyez.',
    tag: 'CONTENU',
  },
  {
    icon: '⬡',
    accent: colors.gold,
    ring: 'rgba(196,150,58,0.15)',
    title: 'Réseau P2P',
    body: 'Plus vous contribuez au réseau, plus vous débloquez de contenu exclusif. Votre nœud amplifie la plateforme.',
    tag: 'RÉSEAU',
  },
  {
    icon: '↓',
    accent: '#4ADE80',
    ring: 'rgba(74,222,128,0.15)',
    title: 'Mode hors ligne',
    body: 'Téléchargez vos épisodes préférés et écoutez-les sans connexion. Parfait pour les voyages.',
    tag: 'OFFLINE',
  },
  {
    icon: '✦',
    accent: colors.gold2,
    ring: 'rgba(224,184,106,0.18)',
    title: 'Prêt à commencer',
    body: 'Créez votre compte ou connectez-vous pour activer votre accès à la plateforme Marcus Vance.',
    tag: 'DÉMARRER',
  },
]

export default function OnboardingScreen() {
  const [step, setStep] = useState(0)
  const fadeAnim = useRef(new Animated.Value(1)).current
  const slideAnim = useRef(new Animated.Value(0)).current
  const scaleAnim = useRef(new Animated.Value(1)).current
  const pulse = useRef(new Animated.Value(1)).current

  const slide = SLIDES[step]
  const isLast = step === SLIDES.length - 1

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.08, duration: 1600, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 1600, useNativeDriver: true }),
      ])
    )
    loop.start()
    return () => loop.stop()
  }, [step])

  function animateToStep(nextStep: number) {
    Haptics.selectionAsync()
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 0, duration: 180, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: -30, duration: 180, useNativeDriver: true }),
      Animated.timing(scaleAnim, { toValue: 0.94, duration: 180, useNativeDriver: true }),
    ]).start(() => {
      setStep(nextStep)
      slideAnim.setValue(30)
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 240, useNativeDriver: true }),
        Animated.spring(slideAnim, { toValue: 0, useNativeDriver: true, tension: 80, friction: 12 }),
        Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, tension: 80, friction: 12 }),
      ]).start()
    })
  }

  return (
    <View style={s.root}>
      {/* Background rings */}
      <View style={[s.bgRingOuter, { borderColor: slide.ring }]} />
      <View style={[s.bgRingInner, { borderColor: slide.ring }]} />

      {/* Skip */}
      <View style={s.topBar}>
        <Text style={s.brand}>MARCUS VANCE</Text>
        {!isLast && (
          <TouchableOpacity onPress={() => router.replace('/(auth)/login')} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Text style={s.skipText}>Passer</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Animated slide content */}
      <Animated.View style={[s.content, { opacity: fadeAnim, transform: [{ translateY: slideAnim }, { scale: scaleAnim }] }]}>
        {/* Tag */}
        <View style={[s.tag, { backgroundColor: slide.ring, borderColor: slide.accent + '40' }]}>
          <Text style={[s.tagText, { color: slide.accent }]}>{slide.tag}</Text>
        </View>

        {/* Icon illustration */}
        <Animated.View style={[s.iconOuter, { borderColor: slide.ring, transform: [{ scale: pulse }] }]}>
          <View style={[s.iconInner, { backgroundColor: slide.ring, borderColor: slide.accent + '30' }]}>
            <Text style={[s.icon, { color: slide.accent }]}>{slide.icon}</Text>
          </View>
        </Animated.View>

        {/* Decorative dots */}
        <View style={s.decorDots}>
          {[0, 1, 2].map(i => (
            <View key={i} style={[s.decorDot, { backgroundColor: slide.accent, opacity: 0.2 + i * 0.15 }]} />
          ))}
        </View>

        <Text style={s.title}>{slide.title}</Text>
        <Text style={s.body}>{slide.body}</Text>
      </Animated.View>

      {/* Progress dots */}
      <View style={s.dots}>
        {SLIDES.map((_, i) => (
          <View
            key={i}
            style={[s.dot, i === step && s.dotActive, i === step && { backgroundColor: slide.accent }]}
          />
        ))}
      </View>

      {/* Actions */}
      <View style={s.actions}>
        {isLast ? (
          <>
            <TouchableOpacity
              style={[s.btn, { backgroundColor: slide.accent }]}
              onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); router.replace('/(auth)/register') }}
              activeOpacity={0.85}
            >
              <Text style={s.btnText}>Créer un compte →</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.btnSecondary} onPress={() => router.replace('/(auth)/login')}>
              <Text style={s.btnSecondaryText}>J'ai déjà un compte</Text>
            </TouchableOpacity>
          </>
        ) : (
          <TouchableOpacity
            style={[s.btn, { backgroundColor: slide.accent }]}
            onPress={() => animateToStep(step + 1)}
            activeOpacity={0.85}
          >
            <Text style={s.btnText}>Suivant →</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, justifyContent: 'space-between', paddingBottom: 52 },

  bgRingOuter: { position: 'absolute', top: '20%', alignSelf: 'center', width: 320, height: 320, borderRadius: 160, borderWidth: 1 },
  bgRingInner: { position: 'absolute', top: '24%', alignSelf: 'center', width: 210, height: 210, borderRadius: 105, borderWidth: 1 },

  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 60, paddingHorizontal: 28 },
  brand: { fontFamily: 'Courier New', fontSize: 9, letterSpacing: 4, color: colors.dim },
  skipText: { fontSize: 13, color: colors.dim },

  content: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40, gap: 18 },

  tag: { borderWidth: 1, borderRadius: 100, paddingHorizontal: 14, paddingVertical: 5 },
  tagText: { fontFamily: 'Courier New', fontSize: 9, letterSpacing: 3 },

  iconOuter: { width: 130, height: 130, borderRadius: 65, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  iconInner: { width: 96, height: 96, borderRadius: 48, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  icon: { fontSize: 40 },

  decorDots: { flexDirection: 'row', gap: 6 },
  decorDot: { width: 20, height: 2, borderRadius: 1 },

  title: { fontSize: 30, fontWeight: '900', color: colors.fg, letterSpacing: -1, textAlign: 'center', lineHeight: 36 },
  body: { fontSize: 15, color: colors.muted, lineHeight: 24, textAlign: 'center' },

  dots: { flexDirection: 'row', justifyContent: 'center', gap: 7, marginBottom: 28 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.border },
  dotActive: { width: 22, height: 6 },

  actions: { paddingHorizontal: 28, gap: 12 },
  btn: { borderRadius: 100, paddingVertical: 17, alignItems: 'center' },
  btnText: { color: '#0A0A0A', fontWeight: '800', fontSize: 16, letterSpacing: -0.3 },
  btnSecondary: { paddingVertical: 14, alignItems: 'center' },
  btnSecondaryText: { color: colors.muted, fontSize: 14 },
})

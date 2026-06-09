import { useState, useRef, useEffect, useCallback } from 'react'
import {
  View, Text, TextInput, TouchableOpacity,
  FlatList, ScrollView, StyleSheet,
  KeyboardAvoidingView, Platform, ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import * as Haptics from 'expo-haptics'
import { supabase } from '../../lib/supabase'
import { colors } from '../../lib/theme'

const APP_URL = process.env.EXPO_PUBLIC_APP_URL ?? 'https://marcusvance.com'

const QUICK_PROMPTS = [
  'Quels cours me recommandes-tu pour débuter ?',
  'Comment progresser dans le réseau P2P ?',
  'Comment télécharger des podcasts hors ligne ?',
  'Donne-moi une stratégie marketing en 3 étapes.',
]

type Message = {
  id:   string
  role: 'user' | 'assistant'
  text: string
  ts:   number
}

const INITIAL_MESSAGE: Message = {
  id:   '0',
  role: 'assistant',
  text: "MARCUS en ligne. Posez vos questions sur les cours, le réseau P2P, les podcasts, ou vos défis business.",
  ts:   Date.now(),
}

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
}

export default function AIScreen() {
  const [messages,          setMessages]          = useState<Message[]>([INITIAL_MESSAGE])
  const [input,             setInput]             = useState('')
  const [loading,           setLoading]           = useState(false)
  const [suggestions,       setSuggestions]       = useState<{ slug: string; title: string; reason: string }[]>([])
  const [loadingSuggestions, setLoadingSuggestions] = useState(true)
  const listRef = useRef<FlatList>(null)

  useEffect(() => { fetchSuggestions() }, [])

  async function fetchSuggestions() {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) return
      const res = await fetch(`${APP_URL}/api/ai/learning-path`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      })
      const data = await res.json()
      if (data.next_courses?.length) setSuggestions(data.next_courses)
    } catch {
      // optional
    } finally {
      setLoadingSuggestions(false)
    }
  }

  const clearChat = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
    setMessages([{ ...INITIAL_MESSAGE, ts: Date.now() }])
  }, [])

  const sendWithContent = useCallback(async (content: string) => {
    if (!content.trim() || loading) return

    const userMsg: Message = {
      id:   Date.now().toString(),
      role: 'user',
      text: content.trim(),
      ts:   Date.now(),
    }

    const currentMessages = [...messages, userMsg]
    setMessages(currentMessages)
    setInput('')
    setLoading(true)

    // Build history for API (exclude initial welcome)
    const history = currentMessages
      .filter(m => m.id !== '0')
      .slice(-10)
      .map(m => ({ role: m.role, content: m.text }))

    try {
      const { data: { session } } = await supabase.auth.getSession()

      const res = await fetch(`${APP_URL}/api/ai/chat`, {
        method: 'POST',
        signal: AbortSignal.timeout(20000),
        headers: {
          'Content-Type': 'application/json',
          ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}),
        },
        body: JSON.stringify({ message: content.trim(), history }),
      })

      if (!res.ok) throw new Error(`HTTP ${res.status}`)

      const data = await res.json()
      const reply: string = data.reply ?? data.error ?? 'Erreur de réponse.'

      setMessages(prev => [
        ...prev,
        { id: Date.now().toString() + 'a', role: 'assistant', text: reply, ts: Date.now() },
      ])
    } catch (e: unknown) {
      const isTimeout = (e as Error)?.name === 'TimeoutError' || (e as Error)?.name === 'AbortError'
      setMessages(prev => [
        ...prev,
        {
          id:   Date.now().toString() + 'e',
          role: 'assistant',
          text: isTimeout
            ? "La réponse a pris trop de temps. Réessayez."
            : "Connexion impossible. Vérifiez votre réseau.",
          ts: Date.now(),
        },
      ])
    } finally {
      setLoading(false)
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100)
    }
  }, [loading, messages])

  const renderMessage = useCallback(({ item }: { item: Message }) => (
    <View style={[s.msgWrap, item.role === 'user' ? s.msgWrapUser : s.msgWrapAI]}>
      {item.role === 'assistant' && <View style={s.avatarDot} />}
      <View style={s.msgCol}>
        <View style={[s.bubble, item.role === 'user' ? s.bubbleUser : s.bubbleAI]}>
          <Text style={[s.bubbleText, item.role === 'user' ? s.textUser : s.textAI]}>
            {item.text}
          </Text>
        </View>
        <Text style={[s.ts, item.role === 'user' ? s.tsRight : s.tsLeft]}>
          {formatTime(item.ts)}
        </Text>
      </View>
    </View>
  ), [])

  return (
    <SafeAreaView style={s.root} edges={['top']}>
      {/* ── Header ── */}
      <View style={s.header}>
        <View>
          <Text style={s.eyebrow}>CENTURION · AI ASSISTANT</Text>
          <Text style={s.title}>M A R C U S</Text>
        </View>
        <TouchableOpacity
          style={s.clearBtn}
          onPress={clearChat}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={s.clearIcon}>⌫</Text>
        </TouchableOpacity>
      </View>

      {/* ── Recommended courses strip ── */}
      {!loadingSuggestions && suggestions.length > 0 && (
        <View style={s.suggestionsBar}>
          <Text style={s.suggestionsLabel}>RECOMMANDÉ POUR VOUS</Text>
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={suggestions}
            keyExtractor={item => item.slug}
            contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}
            renderItem={({ item, index }) => (
              <View style={sc.chip}>
                <Text style={sc.chipNum}>{String(index + 1).padStart(2, '0')}</Text>
                <Text style={sc.chipTitle} numberOfLines={2}>{item.title}</Text>
                {item.reason ? (
                  <Text style={sc.chipReason} numberOfLines={2}>{item.reason}</Text>
                ) : null}
              </View>
            )}
          />
        </View>
      )}

      {/* ── Quick prompts — only on fresh chat ── */}
      {messages.length === 1 && !loading && (
        <View style={s.quickPromptsWrap}>
          <Text style={s.quickPromptsLabel}>QUESTIONS RAPIDES</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={s.quickPromptsScroll}
          >
            {QUICK_PROMPTS.map(prompt => (
              <TouchableOpacity
                key={prompt}
                style={s.quickPrompt}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
                  sendWithContent(prompt)
                }}
                activeOpacity={0.8}
              >
                <Text style={s.quickPromptText}>{prompt}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      <KeyboardAvoidingView
        style={s.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={m => m.id}
          contentContainerStyle={s.list}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          renderItem={renderMessage}
          ListFooterComponent={loading ? (
            <View style={[s.msgWrap, s.msgWrapAI]}>
              <View style={s.avatarDot} />
              <View style={[s.bubble, s.bubbleAI, s.typingBubble]}>
                <ActivityIndicator size="small" color={colors.gold2} />
                <Text style={s.typingText}>MARCUS réfléchit…</Text>
              </View>
            </View>
          ) : null}
        />

        {/* ── Input ── */}
        <View style={s.inputRow}>
          <TextInput
            style={s.input}
            placeholder="Posez votre question…"
            placeholderTextColor={colors.dim}
            value={input}
            onChangeText={setInput}
            multiline
            returnKeyType="send"
            blurOnSubmit
            onSubmitEditing={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
              sendWithContent(input)
            }}
          />
          <TouchableOpacity
            style={[s.sendBtn, (!input.trim() || loading) && s.sendDisabled]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
              sendWithContent(input)
            }}
            disabled={!input.trim() || loading}
            activeOpacity={0.8}
          >
            {loading
              ? <ActivityIndicator size="small" color="#0A0A0A" />
              : <Text style={s.sendIcon}>↑</Text>
            }
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const s = StyleSheet.create({
  root:  { flex: 1, backgroundColor: colors.bg },
  flex:  { flex: 1 },

  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 24, paddingTop: 28, paddingBottom: 16,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  eyebrow: {
    fontFamily: 'Courier New', fontSize: 8, letterSpacing: 3,
    color: colors.gold, marginBottom: 4, opacity: 0.8,
  },
  title: {
    fontSize: 26, fontWeight: '900', color: colors.gold2,
    letterSpacing: 6,
  },
  clearBtn: {
    borderWidth: 1, borderColor: colors.border, borderRadius: 8,
    width: 36, height: 36, alignItems: 'center', justifyContent: 'center',
  },
  clearIcon: { fontSize: 16, color: colors.dim },

  suggestionsBar: { borderBottomWidth: 1, borderBottomColor: colors.border, paddingVertical: 12 },
  suggestionsLabel: {
    fontFamily: 'Courier New', fontSize: 8, letterSpacing: 3,
    color: colors.muted, paddingHorizontal: 20, marginBottom: 10,
  },

  quickPromptsWrap: {
    borderBottomWidth: 1, borderBottomColor: colors.border,
    paddingTop: 12, paddingBottom: 8,
  },
  quickPromptsLabel: {
    fontFamily: 'Courier New', fontSize: 8, letterSpacing: 3,
    color: colors.muted, paddingHorizontal: 20, marginBottom: 10,
  },
  quickPromptsScroll: { paddingHorizontal: 16, gap: 8 },
  quickPrompt: {
    backgroundColor: colors.bg1,
    borderWidth: 1, borderColor: 'rgba(196,150,58,0.2)',
    borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, maxWidth: 220,
  },
  quickPromptText: { fontSize: 12, color: colors.fg2, lineHeight: 17 },

  list: { padding: 16, gap: 4, paddingBottom: 24 },

  msgWrap:     { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginBottom: 8 },
  msgWrapUser: { justifyContent: 'flex-end' },
  msgWrapAI:   { justifyContent: 'flex-start' },

  avatarDot: {
    width: 8, height: 8, borderRadius: 4,
    backgroundColor: colors.gold, marginBottom: 16, flexShrink: 0,
  },

  msgCol: { maxWidth: '80%', gap: 3 },

  bubble:     { borderRadius: 16, padding: 14 },
  bubbleUser: { backgroundColor: colors.gold, borderBottomRightRadius: 4 },
  bubbleAI:   {
    backgroundColor: colors.bg1,
    borderWidth: 1, borderColor: colors.border,
    borderBottomLeftRadius: 4,
  },

  bubbleText: { fontSize: 15, lineHeight: 22 },
  textUser:   { color: '#0A0A0A', fontWeight: '600' },
  textAI:     { color: colors.fg },

  ts:      { fontFamily: 'Courier New', fontSize: 9, color: colors.dim, letterSpacing: 0.5 },
  tsLeft:  { textAlign: 'left', marginLeft: 4 },
  tsRight: { textAlign: 'right', marginRight: 4 },

  typingBubble: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 },
  typingText:   { fontFamily: 'Courier New', fontSize: 10, color: colors.gold, letterSpacing: 0.5 },

  inputRow: {
    flexDirection: 'row', alignItems: 'flex-end', gap: 10,
    padding: 16, borderTopWidth: 1, borderTopColor: colors.border,
    backgroundColor: colors.bg,
  },
  input: {
    flex: 1, backgroundColor: colors.bg1,
    borderWidth: 1, borderColor: colors.border,
    borderRadius: 20, paddingHorizontal: 16, paddingVertical: 12,
    color: colors.fg, fontSize: 15, maxHeight: 120,
  },
  sendBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: colors.gold,
    alignItems: 'center', justifyContent: 'center',
  },
  sendDisabled: { opacity: 0.35 },
  sendIcon: { color: '#0A0A0A', fontSize: 20, fontWeight: '900' },
})

const sc = StyleSheet.create({
  chip: {
    width: 160, backgroundColor: colors.bg1,
    borderWidth: 1, borderColor: 'rgba(196,150,58,0.2)',
    borderRadius: 10, padding: 12, gap: 4,
  },
  chipNum:    { fontFamily: 'Courier New', fontSize: 10, color: colors.gold2, letterSpacing: 1 },
  chipTitle:  { fontSize: 13, fontWeight: '700', color: colors.fg, lineHeight: 17 },
  chipReason: { fontSize: 11, color: colors.dim, lineHeight: 15 },
})

import { useState, useRef, useEffect } from 'react'
import {
  View, Text, TextInput, TouchableOpacity,
  FlatList, StyleSheet, KeyboardAvoidingView, Platform, ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { supabase } from '../../lib/supabase'
import { colors } from '../../lib/theme'

const APP_URL = process.env.EXPO_PUBLIC_APP_URL ?? 'https://marcusvance.com'

type Message = { id: string; role: 'user' | 'assistant'; content: string }

const INITIAL_MESSAGE: Message = {
  id: '0',
  role: 'assistant',
  content: "Hello. I'm the Marcus Intelligence system. Ask me about courses, your progress, or any business challenge you're working through.",
}

export default function AIScreen() {
  const [messages, setMessages] = useState<Message[]>([INITIAL_MESSAGE])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [suggestions, setSuggestions] = useState<{ slug: string; title: string; reason: string }[]>([])
  const [loadingSuggestions, setLoadingSuggestions] = useState(true)
  const listRef = useRef<FlatList>(null)

  useEffect(() => {
    fetchSuggestions()
  }, [])

  async function fetchSuggestions() {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) return
      const res = await fetch(`${APP_URL}/api/ai/learning-path`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      })
      const data = await res.json()
      if (data.next_courses) setSuggestions(data.next_courses)
    } catch {
      // silent — suggestions are optional
    } finally {
      setLoadingSuggestions(false)
    }
  }

  async function sendMessage() {
    if (!input.trim() || loading) return
    const userMsg: Message = { id: Date.now().toString(), role: 'user', content: input.trim() }
    const updatedMessages = [...messages, userMsg]
    setMessages(updatedMessages)
    setInput('')
    setLoading(true)

    try {
      const { data: { session } } = await supabase.auth.getSession()
      const res = await fetch(`${APP_URL}/api/ai/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}),
        },
        body: JSON.stringify({
          message: userMsg.content,
          history: updatedMessages.slice(-6).map(m => ({ role: m.role, content: m.content })),
        }),
      })
      const data = await res.json()
      const reply = data.reply ?? data.message ?? "I couldn't process that. Try again."
      setMessages(prev => [...prev, { id: Date.now().toString() + 'a', role: 'assistant', content: reply }])
    } catch {
      setMessages(prev => [...prev, {
        id: Date.now().toString() + 'e',
        role: 'assistant',
        content: 'Connection error. Make sure you have internet access.',
      }])
    } finally {
      setLoading(false)
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100)
    }
  }

  return (
    <SafeAreaView style={s.root} edges={['top']}>
      <View style={s.header}>
        <Text style={s.eyebrow}>AI</Text>
        <Text style={s.title}>Marcus Intelligence</Text>
      </View>

      {/* Recommended courses strip */}
      {loadingSuggestions ? null : suggestions.length > 0 ? (
        <View style={s.suggestionsBar}>
          <Text style={s.suggestionsLabel}>RECOMMENDED FOR YOU</Text>
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={suggestions}
            keyExtractor={s => s.slug}
            contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}
            renderItem={({ item, index }) => (
              <View style={sc.chip}>
                <Text style={sc.chipNum}>{String(index + 1).padStart(2, '0')}</Text>
                <Text style={sc.chipTitle} numberOfLines={2}>{item.title}</Text>
              </View>
            )}
          />
        </View>
      ) : null}

      <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={0}>
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={m => m.id}
          contentContainerStyle={s.list}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          renderItem={({ item }) => (
            <View style={[s.bubble, item.role === 'user' ? s.bubbleUser : s.bubbleAI]}>
              <Text style={[s.bubbleText, item.role === 'user' ? s.textUser : s.textAI]}>
                {item.content}
              </Text>
            </View>
          )}
          ListFooterComponent={loading ? (
            <View style={[s.bubble, s.bubbleAI]}>
              <ActivityIndicator size="small" color={colors.gold2} />
            </View>
          ) : null}
        />

        <View style={s.inputRow}>
          <TextInput
            style={s.input}
            placeholder="Ask anything…"
            placeholderTextColor={colors.dim}
            value={input}
            onChangeText={setInput}
            multiline
            returnKeyType="send"
            blurOnSubmit
            onSubmitEditing={sendMessage}
          />
          <TouchableOpacity style={[s.sendBtn, (!input.trim() || loading) && s.sendDisabled]} onPress={sendMessage} disabled={!input.trim() || loading}>
            <Text style={s.sendIcon}>↑</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  header: { paddingHorizontal: 24, paddingTop: 32, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  eyebrow: { fontFamily: 'Courier New', fontSize: 9, letterSpacing: 3, color: colors.muted, marginBottom: 8 },
  title: { fontSize: 32, fontWeight: '900', color: colors.fg, letterSpacing: -1 },
  suggestionsBar: { borderBottomWidth: 1, borderBottomColor: colors.border, paddingVertical: 12 },
  suggestionsLabel: { fontFamily: 'Courier New', fontSize: 8, letterSpacing: 3, color: colors.muted, paddingHorizontal: 20, marginBottom: 10 },
  list: { padding: 16, gap: 10 },
  bubble: { maxWidth: '84%', borderRadius: 16, padding: 14 },
  bubbleUser: { alignSelf: 'flex-end', backgroundColor: colors.gold },
  bubbleAI: { alignSelf: 'flex-start', backgroundColor: colors.bg1, borderWidth: 1, borderColor: colors.border },
  bubbleText: { fontSize: 15, lineHeight: 22 },
  textUser: { color: '#0A0A0A', fontWeight: '600' },
  textAI: { color: colors.fg },
  inputRow: {
    flexDirection: 'row', alignItems: 'flex-end', gap: 10,
    padding: 16, borderTopWidth: 1, borderTopColor: colors.border,
    backgroundColor: colors.bg,
  },
  input: {
    flex: 1, backgroundColor: colors.bg1, borderWidth: 1, borderColor: colors.border,
    borderRadius: 20, paddingHorizontal: 16, paddingVertical: 12,
    color: colors.fg, fontSize: 15, maxHeight: 120,
  },
  sendBtn: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: colors.gold,
    alignItems: 'center', justifyContent: 'center',
  },
  sendDisabled: { opacity: 0.35 },
  sendIcon: { color: '#0A0A0A', fontSize: 20, fontWeight: '900' },
})

const sc = StyleSheet.create({
  chip: {
    width: 160, backgroundColor: colors.bg1, borderWidth: 1, borderColor: colors.border,
    borderRadius: 10, padding: 12, gap: 6,
  },
  chipNum: { fontFamily: 'Courier New', fontSize: 10, color: colors.gold2, letterSpacing: 1 },
  chipTitle: { fontSize: 13, fontWeight: '700', color: colors.fg, lineHeight: 17 },
})

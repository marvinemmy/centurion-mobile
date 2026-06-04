import { useEffect, useState } from 'react'
import { View, Text, FlatList, TouchableOpacity, TextInput, StyleSheet, ActivityIndicator } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { supabase } from '../../lib/supabase'
import { colors } from '../../lib/theme'

type Course = {
  id: string
  slug: string
  title: string
  excerpt: string | null
  category: string
}

const CATS = ['All', 'Marketing', 'Funnels', 'Business', 'Content', 'Mindset']

const CAT_COLORS: Record<string, string> = {
  marketing: '#3B82F6', funnels: '#8B5CF6', business: '#10B981',
  content: '#F59E0B', mindset: '#EC4899',
}

export default function CoursesScreen() {
  const [courses, setCourses] = useState<Course[]>([])
  const [query, setQuery] = useState('')
  const [activeCat, setActiveCat] = useState('All')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase
      .from('courses')
      .select('id, slug, title, excerpt, category')
      .order('title')
      .then(({ data }) => {
        setCourses(data ?? [])
        setLoading(false)
      })
  }, [])

  const filtered = courses.filter(c => {
    const matchCat = activeCat === 'All' || c.category?.toLowerCase() === activeCat.toLowerCase()
    const matchQ = !query.trim() || c.title.toLowerCase().includes(query.toLowerCase())
    return matchCat && matchQ
  })

  return (
    <SafeAreaView style={s.root} edges={['top']}>
      <View style={s.header}>
        <Text style={s.eyebrow}>LIBRARY</Text>
        <Text style={s.title}>Courses</Text>
        <TextInput
          style={s.search}
          placeholder="Search courses…"
          placeholderTextColor={colors.dim}
          value={query}
          onChangeText={setQuery}
        />
      </View>

      <View style={s.cats}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={CATS}
          keyExtractor={c => c}
          contentContainerStyle={{ paddingHorizontal: 24, gap: 8 }}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[s.catBtn, activeCat === item && s.catBtnActive]}
              onPress={() => setActiveCat(item)}
            >
              <Text style={[s.catText, activeCat === item && s.catTextActive]}>{item}</Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {loading ? (
        <ActivityIndicator color={colors.gold2} style={{ marginTop: 60 }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => item.id}
          contentContainerStyle={s.list}
          ItemSeparatorComponent={() => <View style={s.sep} />}
          renderItem={({ item }) => {
            const accent = CAT_COLORS[item.category] ?? colors.gold2
            return (
              <TouchableOpacity
                style={s.item}
                onPress={() => router.push({ pathname: '/course/[slug]', params: { slug: item.slug } })}
              >
                <View style={[s.dot, { backgroundColor: accent }]} />
                <View style={s.itemBody}>
                  <Text style={s.cat}>{item.category?.toUpperCase()}</Text>
                  <Text style={s.itemTitle}>{item.title}</Text>
                  {item.excerpt ? <Text style={s.excerpt} numberOfLines={2}>{item.excerpt}</Text> : null}
                </View>
                <Text style={s.arrow}>→</Text>
              </TouchableOpacity>
            )
          }}
          ListEmptyComponent={<Text style={s.empty}>No courses found.</Text>}
        />
      )}
    </SafeAreaView>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: {
    paddingHorizontal: 24, paddingTop: 32, paddingBottom: 16,
    borderBottomWidth: 1, borderBottomColor: colors.border, gap: 16,
  },
  eyebrow: { fontFamily: 'Courier New', fontSize: 9, letterSpacing: 3, color: colors.muted },
  title: { fontSize: 32, fontWeight: '900', color: colors.fg, letterSpacing: -1 },
  search: {
    backgroundColor: colors.bg1, borderWidth: 1, borderColor: colors.border,
    borderRadius: 8, paddingHorizontal: 14, paddingVertical: 12,
    color: colors.fg, fontSize: 14,
  },
  cats: { paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  catBtn: { paddingHorizontal: 16, paddingVertical: 7, borderRadius: 100, borderWidth: 1, borderColor: colors.border },
  catBtnActive: { borderColor: colors.gold, backgroundColor: 'rgba(196,150,58,0.08)' },
  catText: { fontFamily: 'Courier New', fontSize: 10, letterSpacing: 2, color: colors.muted },
  catTextActive: { color: colors.gold2 },
  list: { paddingHorizontal: 24 },
  sep: { height: 1, backgroundColor: colors.border },
  item: { paddingVertical: 18, flexDirection: 'row', alignItems: 'center', gap: 14 },
  dot: { width: 6, height: 6, borderRadius: 3, flexShrink: 0, marginTop: 2 },
  itemBody: { flex: 1, gap: 3 },
  cat: { fontFamily: 'Courier New', fontSize: 8, letterSpacing: 2, color: colors.muted },
  itemTitle: { fontSize: 15, fontWeight: '700', color: colors.fg, letterSpacing: -0.2 },
  excerpt: { fontSize: 12, color: colors.dim, lineHeight: 17 },
  arrow: { color: colors.dim, fontSize: 14 },
  empty: { color: colors.muted, textAlign: 'center', marginTop: 60, fontSize: 14 },
})

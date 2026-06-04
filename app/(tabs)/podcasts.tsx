import { useEffect, useState } from 'react'
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { supabase } from '../../lib/supabase'
import { colors } from '../../lib/theme'

type Episode = {
  id: string
  title: string
  series_title: string
  audio_url: string
  duration_sec: number | null
  episode_number: number
}

const CATS = ['All', 'Marketing', 'Funnels', 'Mindset', 'Content', 'Business']

export default function PodcastsScreen() {
  const [episodes, setEpisodes] = useState<Episode[]>([])
  const [loading, setLoading] = useState(true)
  const [activecat, setActiveCat] = useState('All')

  useEffect(() => {
    supabase
      .from('podcast_episodes')
      .select('id, title, series_title, audio_url, duration_sec, episode_number, category')
      .order('series_title')
      .order('episode_number')
      .then(({ data }) => {
        setEpisodes(data ?? [])
        setLoading(false)
      })
  }, [])

  const filtered = activecat === 'All'
    ? episodes
    : episodes.filter((e: any) => e.category?.toLowerCase() === activecat.toLowerCase())

  function fmtDuration(sec: number | null) {
    if (!sec) return ''
    const m = Math.floor(sec / 60)
    return `${m} min`
  }

  return (
    <SafeAreaView style={s.root} edges={['top']}>
      <View style={s.header}>
        <Text style={s.eyebrow}>AUDIO</Text>
        <Text style={s.title}>Podcasts</Text>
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
              style={[s.catBtn, activecat === item && s.catBtnActive]}
              onPress={() => setActiveCat(item)}
            >
              <Text style={[s.catText, activecat === item && s.catTextActive]}>{item}</Text>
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
          renderItem={({ item }) => (
            <TouchableOpacity
              style={s.item}
              onPress={() => router.push({ pathname: '/podcast/[id]', params: { id: item.id } })}
            >
              <View style={s.playCircle}>
                <Text style={s.playIcon}>▶</Text>
              </View>
              <View style={s.itemBody}>
                <Text style={s.series}>{item.series_title?.toUpperCase()}</Text>
                <Text style={s.itemTitle}>{item.title}</Text>
                {item.duration_sec ? <Text style={s.meta}>Ep. {item.episode_number} · {fmtDuration(item.duration_sec)}</Text> : null}
              </View>
              <Text style={s.arrow}>→</Text>
            </TouchableOpacity>
          )}
          ListEmptyComponent={<Text style={s.empty}>No episodes yet.</Text>}
        />
      )}
    </SafeAreaView>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: 24, paddingTop: 32, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  eyebrow: { fontFamily: 'Courier New', fontSize: 9, letterSpacing: 3, color: colors.muted, marginBottom: 8 },
  title: { fontSize: 32, fontWeight: '900', color: colors.fg, letterSpacing: -1 },
  cats: { paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  catBtn: {
    paddingHorizontal: 16, paddingVertical: 7, borderRadius: 100,
    borderWidth: 1, borderColor: colors.border,
  },
  catBtnActive: { borderColor: colors.gold, backgroundColor: 'rgba(196,150,58,0.08)' },
  catText: { fontFamily: 'Courier New', fontSize: 10, letterSpacing: 2, color: colors.muted },
  catTextActive: { color: colors.gold2 },
  list: { paddingHorizontal: 24 },
  sep: { height: 1, backgroundColor: colors.border },
  item: { paddingVertical: 18, flexDirection: 'row', alignItems: 'center', gap: 14 },
  playCircle: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.bg2, borderWidth: 1, borderColor: colors.border,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  playIcon: { color: colors.gold2, fontSize: 12 },
  itemBody: { flex: 1 },
  series: { fontFamily: 'Courier New', fontSize: 8, letterSpacing: 2, color: colors.gold2, marginBottom: 4 },
  itemTitle: { fontSize: 15, fontWeight: '700', color: colors.fg, letterSpacing: -0.2, marginBottom: 2 },
  meta: { fontSize: 12, color: colors.dim },
  arrow: { color: colors.dim, fontSize: 14 },
  empty: { color: colors.muted, textAlign: 'center', marginTop: 60, fontSize: 14 },
})

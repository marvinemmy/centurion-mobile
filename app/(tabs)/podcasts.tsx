import { useEffect, useState, useCallback, useRef, useMemo } from 'react'
import {
  View, Text, SectionList, FlatList, TouchableOpacity,
  TextInput, StyleSheet, RefreshControl, SectionListRenderItemInfo,
} from 'react-native'
import * as Haptics from 'expo-haptics'
import { useDebounce } from '../../lib/useDebounce'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { supabase } from '../../lib/supabase'
import { colors } from '../../lib/theme'
import { getBulkDownloadedIds } from '../../lib/downloads'
import { useFavorites } from '../../lib/useFavorites'
import OfflineBanner from '../../components/OfflineBanner'
import EmptyState from '../../components/EmptyState'
import { SkeletonPodcast } from '../../components/SkeletonLoader'
import { getCached, setCached } from '../../lib/cache'

type Episode = {
  id: string
  episode_title: string
  series_title: string
  audio_url: string
  duration_sec: number | null
  episode_number: number
  category: string | null
  min_contribution: number | null
}

type Section = { title: string; category: string | null; data: Episode[] }

const CATS = ['Tous', 'Marketing', 'Funnels', 'Mindset', 'Content', 'Business']

const CAT_CHIP: Record<string, { border: string; bg: string; text: string }> = {
  Tous:      { border: 'rgba(255,255,255,0.12)', bg: 'transparent',              text: 'rgba(245,245,240,0.5)' },
  Marketing: { border: 'rgba(59,130,246,0.4)',   bg: 'rgba(59,130,246,0.08)',    text: '#60A5FA' },
  Funnels:   { border: 'rgba(139,92,246,0.4)',   bg: 'rgba(139,92,246,0.08)',    text: '#A78BFA' },
  Business:  { border: 'rgba(16,185,129,0.4)',   bg: 'rgba(16,185,129,0.08)',    text: '#34D399' },
  Content:   { border: 'rgba(245,158,11,0.4)',   bg: 'rgba(245,158,11,0.08)',    text: '#FCD34D' },
  Mindset:   { border: 'rgba(236,72,153,0.4)',   bg: 'rgba(236,72,153,0.08)',    text: '#F472B6' },
}

const CAT_COLORS: Record<string, string> = {
  marketing: '#60A5FA', funnels: '#A78BFA', business: '#34D399',
  content: '#FCD34D',   mindset: '#F472B6',
}
const CAT_BG: Record<string, string> = {
  marketing: 'rgba(59,130,246,0.15)', funnels: 'rgba(139,92,246,0.15)',
  business:  'rgba(16,185,129,0.15)', content: 'rgba(245,158,11,0.15)',
  mindset:   'rgba(236,72,153,0.15)',
}

const fmt = (sec: number | null) => sec ? `${Math.floor(sec / 60)} min` : ''

type SortMode = 'series' | 'az'

export default function PodcastsScreen() {
  const sectionListRef = useRef<SectionList<Episode, Section>>(null)
  const flatListRef    = useRef<FlatList<Episode>>(null)

  const [episodes,           setEpisodes]           = useState<Episode[]>([])
  const [loading,            setLoading]            = useState(true)
  const [refreshing,         setRefreshing]         = useState(false)
  const [fetchError,         setFetchError]         = useState(false)
  const [activeCat,          setActiveCat]          = useState('Tous')
  const [sortMode,           setSortMode]           = useState<SortMode>('series')
  const [contribution,       setContribution]       = useState(0)
  const [downloadedIds,      setDownloadedIds]      = useState<Set<string>>(new Set())
  const [query,              setQuery]              = useState('')
  const [showFavOnly,        setShowFavOnly]        = useState(false)
  const debouncedQuery = useDebounce(query, 250)
  const { isFavorite, toggle: toggleFav } = useFavorites('podcast')

  const loadData = useCallback(async (skipCache = false) => {
    try {
      setFetchError(false)
      let hadCache = false
      if (!skipCache) {
        const cached = await getCached<Episode[]>('podcasts_list')
        if (cached) { setEpisodes(cached); setLoading(false); hadCache = true }
      }

      const [epRes, profileRes] = await Promise.all([
        supabase.from('podcasts')
          .select('id, episode_title, series_title, audio_url, duration_sec, episode_number, category, min_contribution')
          .order('series_title').order('episode_number'),
        supabase.auth.getUser().then(({ data: { user } }) =>
          user ? supabase.from('profiles').select('contribution_score').eq('id', user.id).single() : null
        ),
      ])

      if (epRes.error) { if (!hadCache) setFetchError(true); return }

      const eps = epRes.data ?? []
      setEpisodes(eps)
      await setCached('podcasts_list', eps)
      if (profileRes?.data?.contribution_score != null)
        setContribution(Math.min(100, Math.max(0, profileRes.data.contribution_score)))
      if (eps.length > 0)
        setDownloadedIds(await getBulkDownloadedIds(eps.map(e => e.id)))
    } catch {
      setFetchError(true)
    }
  }, [])

  useEffect(() => { loadData().finally(() => setLoading(false)) }, [loadData])

  const onRefresh = useCallback(async () => {
    setRefreshing(true)
    await loadData(true)
    setRefreshing(false)
  }, [loadData])

  // ── Filtered flat list ────────────────────────────────────────────────────

  const filtered = useMemo(() => episodes.filter(e => {
    const matchCat = activeCat === 'Tous' || e.category?.toLowerCase() === activeCat.toLowerCase()
    const matchQ   = !debouncedQuery.trim()
      || e.episode_title.toLowerCase().includes(debouncedQuery.toLowerCase())
      || e.series_title.toLowerCase().includes(debouncedQuery.toLowerCase())
    const matchFav = !showFavOnly || isFavorite(e.id)
    return matchCat && matchQ && matchFav
  }), [episodes, activeCat, debouncedQuery, showFavOnly, isFavorite])

  // ── Grouped sections (Série mode) ────────────────────────────────────────

  const sections = useMemo<Section[]>(() => {
    const map = new Map<string, Episode[]>()
    for (const ep of filtered) {
      const key = ep.series_title ?? 'Sans titre'
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(ep)
    }
    return Array.from(map.entries()).map(([title, data]) => ({
      title,
      category: data[0]?.category ?? null,
      data,
    }))
  }, [filtered])

  // ── A-Z flat list ─────────────────────────────────────────────────────────

  const sortedAZ = useMemo(() =>
    [...filtered].sort((a, b) => a.episode_title.localeCompare(b.episode_title, 'fr')),
  [filtered])

  const totalEpisodes = filtered.length
  const isEmpty = totalEpisodes === 0

  // ── Render helpers ────────────────────────────────────────────────────────

  const renderEpisode = useCallback((item: Episode, inSection?: boolean) => {
    const locked    = (item.min_contribution ?? 0) > contribution
    const dl        = downloadedIds.has(item.id)
    const catKey    = item.category?.toLowerCase() ?? ''
    const catColor  = CAT_COLORS[catKey] ?? colors.gold2
    const catBg     = CAT_BG[catKey]    ?? 'rgba(196,150,58,0.15)'
    const initials  = (item.series_title ?? 'MV')
      .split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase()
    const fav = isFavorite(item.id)

    return (
      <TouchableOpacity
        style={[s.item, locked && s.itemLocked, inSection && s.itemIndented]}
        onPress={() => locked ? null : router.push({ pathname: '/podcast/[id]', params: { id: item.id } })}
        activeOpacity={locked ? 1 : 0.8}
        onPressIn={() => !locked && Haptics.selectionAsync()}
      >
        {/* Artwork */}
        <View style={[s.artwork, { backgroundColor: catBg }]}>
          {locked
            ? <Text style={s.lockIcon}>🔒</Text>
            : <>
                <Text style={[s.artworkText, { color: catColor }]}>{initials}</Text>
                <View style={[s.artworkPlay, { backgroundColor: catColor }]}>
                  <Text style={s.artworkPlayIcon}>▶</Text>
                </View>
              </>
          }
        </View>

        {/* Info */}
        <View style={s.itemBody}>
          {/* Show series only in A-Z mode (not in section view — header already shows it) */}
          {!inSection && (
            <Text style={[s.series, { color: locked ? colors.dim : catColor }]} numberOfLines={1}>
              {item.series_title?.toUpperCase()}
              {locked ? ` · ${item.min_contribution}%` : ''}
            </Text>
          )}
          <Text style={[s.itemTitle, locked && s.dimText]} numberOfLines={2}>
            {item.episode_title}
          </Text>
          <View style={s.metaRow}>
            {item.episode_number > 0 && (
              <Text style={s.meta}>Ép. {item.episode_number}</Text>
            )}
            {item.duration_sec ? (
              <Text style={s.meta}>{fmt(item.duration_sec)}</Text>
            ) : null}
            {locked && (
              <View style={s.lockPill}>
                <Text style={s.lockPillText}>P2P {item.min_contribution}%</Text>
              </View>
            )}
            {dl && !locked && (
              <View style={s.dlChip}>
                <Text style={s.dlChipText}>↓ Offline</Text>
              </View>
            )}
          </View>
        </View>

        {/* Favorite */}
        {!locked && (
          <TouchableOpacity
            onPress={() => { Haptics.selectionAsync(); toggleFav(item.id) }}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Text style={[s.favIcon, fav && s.favIconActive]}>{fav ? '♥' : '♡'}</Text>
          </TouchableOpacity>
        )}
      </TouchableOpacity>
    )
  }, [contribution, downloadedIds, isFavorite, toggleFav])

  const renderSectionItem = useCallback(({ item }: SectionListRenderItemInfo<Episode, Section>) =>
    renderEpisode(item, true),
  [renderEpisode])

  const renderAZItem = useCallback(({ item }: { item: Episode }) =>
    renderEpisode(item, false),
  [renderEpisode])

  const renderSectionHeader = useCallback(({ section }: { section: Section }) => {
    const catKey   = section.category?.toLowerCase() ?? ''
    const catColor = CAT_COLORS[catKey] ?? colors.gold2
    const catBg    = CAT_BG[catKey]    ?? 'rgba(196,150,58,0.15)'
    const count    = section.data.length
    const lockedCount = section.data.filter(e => (e.min_contribution ?? 0) > contribution).length

    return (
      <View style={[s.sectionHeader, { borderLeftColor: catColor }]}>
        <View style={[s.sectionArtwork, { backgroundColor: catBg }]}>
          <Text style={[s.sectionArtworkText, { color: catColor }]}>
            {section.title.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()}
          </Text>
        </View>
        <View style={s.sectionHeaderBody}>
          <Text style={s.sectionTitle} numberOfLines={1}>{section.title}</Text>
          <View style={s.sectionMeta}>
            <Text style={[s.sectionCat, { color: catColor }]}>
              {(section.category ?? 'AUTRE').toUpperCase()}
            </Text>
            <Text style={s.sectionDot}>·</Text>
            <Text style={s.sectionCount}>
              {count} ép.{lockedCount > 0 ? ` · ${lockedCount} verrouillé${lockedCount > 1 ? 's' : ''}` : ''}
            </Text>
          </View>
        </View>
      </View>
    )
  }, [contribution])

  const scrollToTop = useCallback(() => {
    setTimeout(() => {
      sectionListRef.current?.scrollToLocation({ sectionIndex: 0, itemIndex: 0, animated: true, viewOffset: 0 })
      flatListRef.current?.scrollToOffset({ offset: 0, animated: true })
    }, 50)
  }, [])

  // ── Empty state ───────────────────────────────────────────────────────────

  const emptyComp = (
    <EmptyState
      icon={showFavOnly ? '♥' : query ? '🔍' : '◉'}
      title={showFavOnly ? 'Aucun favori' : query ? 'Aucun résultat' : 'Aucun épisode'}
      subtitle={
        showFavOnly  ? 'Marquez des épisodes comme favoris avec ♡'
        : query      ? `Aucun résultat pour "${query}"`
        : activeCat !== 'Tous' ? `Aucun épisode dans "${activeCat}" pour l'instant.`
        : 'Les podcasts seront disponibles prochainement.'
      }
      variant={showFavOnly ? 'favorites' : query ? 'search' : 'empty'}
      actionLabel={showFavOnly ? 'Voir tous' : query ? 'Effacer' : activeCat !== 'Tous' ? 'Voir tous' : undefined}
      onAction={
        showFavOnly      ? () => setShowFavOnly(false)
        : query          ? () => setQuery('')
        : activeCat !== 'Tous' ? () => setActiveCat('Tous')
        : undefined
      }
    />
  )

  // ── Header component (shared) ─────────────────────────────────────────────

  const ListHeader = (
    <>
      <View style={s.header}>
        <View style={s.headerTop}>
          <Text style={s.eyebrow}>AUDIO</Text>
          <View style={s.headerActions}>
            <TouchableOpacity
              style={[s.sortBtn, sortMode === 'series' && s.sortBtnActive]}
              onPress={() => {
                Haptics.selectionAsync()
                setSortMode(m => m === 'series' ? 'az' : 'series')
                scrollToTop()
              }}
            >
              <Text style={[s.sortBtnText, sortMode === 'series' && s.sortBtnTextActive]}>
                {sortMode === 'series' ? '≡ Séries' : 'A–Z'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.favFilter, showFavOnly && s.favFilterActive]}
              onPress={() => { Haptics.selectionAsync(); setShowFavOnly(v => !v); scrollToTop() }}
            >
              <Text style={[s.favFilterText, showFavOnly && s.favFilterTextActive]}>♥ Favoris</Text>
            </TouchableOpacity>
          </View>
        </View>

        <Text style={s.title}>Podcasts</Text>

        <TextInput
          style={s.search}
          placeholder="Rechercher épisodes ou séries…"
          placeholderTextColor={colors.dim}
          value={query}
          onChangeText={t => { setQuery(t); scrollToTop() }}
        />
      </View>

      {/* Category filter */}
      <View style={s.cats}>
        <FlatList
          horizontal showsHorizontalScrollIndicator={false}
          data={CATS} keyExtractor={c => c}
          contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
          renderItem={({ item }) => {
            const chip     = CAT_CHIP[item] ?? CAT_CHIP.Tous
            const isActive = activeCat === item
            return (
              <TouchableOpacity
                style={[s.catBtn, isActive && { borderColor: chip.border, backgroundColor: chip.bg }]}
                onPress={() => { Haptics.selectionAsync(); setActiveCat(item); scrollToTop() }}
              >
                <Text style={[s.catText, isActive && { color: chip.text }]}>{item}</Text>
              </TouchableOpacity>
            )
          }}
        />
      </View>

      {/* P2P contribution bar */}
      <View style={s.contrib}>
        <Text style={s.contribLabel}>CONTRIBUTION P2P</Text>
        <View style={s.contribBar}>
          <View style={[s.contribFill, { width: `${contribution}%` as any }]} />
        </View>
        <Text style={s.contribValue}>{contribution}%</Text>
        {!loading && (activeCat !== 'Tous' || query || showFavOnly) && (
          <Text style={s.resultCount}>{totalEpisodes} ép.</Text>
        )}
      </View>

      {/* Series count badge in series mode */}
      {!loading && !isEmpty && sortMode === 'series' && (
        <View style={s.seriesMeta}>
          <Text style={s.seriesMetaText}>
            {sections.length} SÉRIE{sections.length > 1 ? 'S' : ''} · {totalEpisodes} ÉPISODE{totalEpisodes > 1 ? 'S' : ''}
          </Text>
        </View>
      )}
    </>
  )

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <SafeAreaView style={s.root} edges={['top']}>
      <OfflineBanner />

      {loading ? (
        <>
          {ListHeader}
          <View style={{ paddingTop: 8 }}>
            {[1,2,3,4,5].map(i => <SkeletonPodcast key={i} />)}
          </View>
        </>
      ) : fetchError ? (
        <>
          {ListHeader}
          <EmptyState
            icon="⚠"
            title="Erreur de chargement"
            subtitle="Impossible de récupérer les podcasts. Vérifiez votre connexion."
            variant="empty"
            actionLabel="↻ Réessayer"
            onAction={() => { setLoading(true); loadData().finally(() => setLoading(false)) }}
          />
        </>
      ) : sortMode === 'series' ? (
        /* ── GROUPED BY SERIES ── */
        <SectionList
          ref={sectionListRef}
          sections={sections}
          keyExtractor={item => item.id}
          renderItem={renderSectionItem}
          renderSectionHeader={renderSectionHeader}
          SectionSeparatorComponent={() => <View style={s.sectionSep} />}
          ItemSeparatorComponent={() => <View style={s.sep} />}
          ListHeaderComponent={ListHeader}
          ListEmptyComponent={emptyComp}
          contentContainerStyle={isEmpty ? s.emptyContainer : s.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.gold} />
          }
          stickySectionHeadersEnabled={false}
        />
      ) : (
        /* ── A-Z FLAT LIST ── */
        <FlatList
          ref={flatListRef}
          data={sortedAZ}
          keyExtractor={item => item.id}
          renderItem={renderAZItem}
          ItemSeparatorComponent={() => <View style={s.sep} />}
          ListHeaderComponent={ListHeader}
          ListEmptyComponent={emptyComp}
          contentContainerStyle={isEmpty ? s.emptyContainer : s.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.gold} />
          }
        />
      )}
    </SafeAreaView>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },

  /* Header */
  header:        { paddingHorizontal: 24, paddingTop: 28, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: colors.border, gap: 12 },
  headerTop:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  eyebrow:       { fontFamily: 'Courier New', fontSize: 9, letterSpacing: 3, color: colors.muted },
  title:         { fontSize: 32, fontWeight: '900', color: colors.fg, letterSpacing: -1 },
  search: {
    backgroundColor: colors.bg1, borderWidth: 1, borderColor: colors.border,
    borderRadius: 8, paddingHorizontal: 14, paddingVertical: 11,
    color: colors.fg, fontSize: 14,
  },

  /* Sort / filter buttons */
  sortBtn: {
    borderWidth: 1, borderColor: colors.border, borderRadius: 100,
    paddingHorizontal: 12, paddingVertical: 5,
  },
  sortBtnActive:     { borderColor: colors.gold, backgroundColor: 'rgba(196,150,58,0.08)' },
  sortBtnText:       { fontFamily: 'Courier New', fontSize: 9, letterSpacing: 1, color: colors.dim },
  sortBtnTextActive: { color: colors.gold2 },
  favFilter:          { borderWidth: 1, borderColor: colors.border, borderRadius: 100, paddingHorizontal: 12, paddingVertical: 5 },
  favFilterActive:    { borderColor: '#FF6B8A', backgroundColor: 'rgba(255,107,138,0.08)' },
  favFilterText:      { fontFamily: 'Courier New', fontSize: 9, letterSpacing: 1, color: colors.dim },
  favFilterTextActive:{ color: '#FF6B8A' },

  /* Category chips */
  cats:   { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.border },
  catBtn: { paddingHorizontal: 16, paddingVertical: 7, borderRadius: 100, borderWidth: 1, borderColor: colors.border },
  catText:{ fontFamily: 'Courier New', fontSize: 10, letterSpacing: 2, color: colors.muted },

  /* Contribution bar */
  contrib:      { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 24, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border },
  contribLabel: { fontFamily: 'Courier New', fontSize: 8, letterSpacing: 2, color: colors.muted },
  contribBar:   { flex: 1, height: 3, backgroundColor: colors.border, borderRadius: 2, overflow: 'hidden' },
  contribFill:  { height: '100%', backgroundColor: colors.gold, borderRadius: 2 },
  contribValue: { fontFamily: 'Courier New', fontSize: 10, color: colors.gold2 },
  resultCount:  { fontFamily: 'Courier New', fontSize: 10, color: colors.muted, marginLeft: 6 },

  /* Series meta bar */
  seriesMeta:     { paddingHorizontal: 24, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border },
  seriesMetaText: { fontFamily: 'Courier New', fontSize: 8, letterSpacing: 2, color: colors.dim },

  /* Section header */
  sectionHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    paddingHorizontal: 20, paddingTop: 20, paddingBottom: 12,
    borderLeftWidth: 3, marginLeft: 0,
    backgroundColor: colors.bg,
  },
  sectionArtwork: {
    width: 48, height: 48, borderRadius: 12, flexShrink: 0,
    alignItems: 'center', justifyContent: 'center',
  },
  sectionArtworkText: { fontSize: 16, fontWeight: '900', letterSpacing: -0.5 },
  sectionHeaderBody:  { flex: 1, gap: 4 },
  sectionTitle:       { fontSize: 16, fontWeight: '800', color: colors.fg, letterSpacing: -0.3 },
  sectionMeta:        { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sectionCat:         { fontFamily: 'Courier New', fontSize: 9, letterSpacing: 1.5 },
  sectionDot:         { fontSize: 10, color: colors.dim },
  sectionCount:       { fontFamily: 'Courier New', fontSize: 9, color: colors.dim, letterSpacing: 0.5 },

  /* Section / item separators */
  sectionSep: { height: 1, backgroundColor: colors.border, marginHorizontal: 20, marginTop: 4 },
  sep:        { height: 1, backgroundColor: colors.border, marginLeft: 94 },

  /* Lists */
  list:           { paddingBottom: 24 },
  emptyContainer: { flex: 1 },

  /* Episode row */
  item:        { paddingVertical: 14, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20 },
  itemIndented:{ paddingLeft: 24 },
  itemLocked:  { opacity: 0.5 },

  artwork: {
    width: 62, height: 62, borderRadius: 14, flexShrink: 0,
    alignItems: 'center', justifyContent: 'center', position: 'relative',
  },
  artworkText: { fontSize: 20, fontWeight: '900', letterSpacing: -0.5 },
  artworkPlay: {
    position: 'absolute', bottom: -4, right: -4,
    width: 22, height: 22, borderRadius: 11,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2.5, borderColor: colors.bg,
  },
  artworkPlayIcon: { fontSize: 8, color: '#fff', fontWeight: '900' },
  lockIcon:    { fontSize: 20 },

  itemBody:  { flex: 1, gap: 3 },
  series:    { fontFamily: 'Courier New', fontSize: 8, letterSpacing: 2 },
  itemTitle: { fontSize: 14, fontWeight: '700', color: colors.fg, letterSpacing: -0.2, lineHeight: 19 },
  dimText:   { color: colors.dim },
  metaRow:   { flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap' },
  meta:      { fontSize: 11, color: colors.dim },

  lockPill:     { backgroundColor: 'rgba(196,150,58,0.12)', borderWidth: 1, borderColor: 'rgba(196,150,58,0.25)', borderRadius: 100, paddingHorizontal: 7, paddingVertical: 2 },
  lockPillText: { fontFamily: 'Courier New', fontSize: 8, color: colors.gold2, letterSpacing: 0.5 },
  dlChip:       { backgroundColor: 'rgba(74,222,128,0.12)', borderRadius: 100, paddingHorizontal: 7, paddingVertical: 2 },
  dlChipText:   { fontFamily: 'Courier New', fontSize: 8, color: '#4ADE80', letterSpacing: 1 },

  favIcon:       { fontSize: 20, color: colors.dim },
  favIconActive: { color: '#FF6B8A' },
})

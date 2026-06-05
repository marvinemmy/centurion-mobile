import { useEffect, useState, useCallback } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, Alert } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, router } from 'expo-router'
import { supabase } from '../../lib/supabase'
import { useAudioPlayer, formatTime } from '../../lib/audio-player'
import { trackContentView, trackDownloadEvent } from '../../lib/analytics'
import { useFavorites } from '../../lib/useFavorites'
import { isDownloaded, downloadAudio, deleteDownload, getLocalUri } from '../../lib/downloads'
import { colors } from '../../lib/theme'

type Episode = {
  id: string
  episode_title: string
  series_title: string
  audio_url: string
  duration_sec: number | null
  episode_number: number
  description: string | null
}

const RATES = [0.75, 1, 1.25, 1.5, 2]

export default function PodcastDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const [episode, setEpisode] = useState<Episode | null>(null)
  const [loading, setLoading] = useState(true)
  const [downloaded, setDownloaded] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [dlProgress, setDlProgress] = useState(0)
  const [showRates, setShowRates] = useState(false)
  const player = useAudioPlayer()
  const { isFavorite, toggle: toggleFav } = useFavorites('podcast')

  const isCurrentTrack = player.track?.id === id
  const isPlaying = isCurrentTrack && player.playing

  useEffect(() => {
    supabase.from('podcasts')
      .select('id, episode_title, series_title, audio_url, duration_sec, episode_number, description')
      .eq('id', id).single()
      .then(async ({ data }) => {
        setEpisode(data)
        if (data) {
          setDownloaded(await isDownloaded(data.id))
          const { data: { user } } = await supabase.auth.getUser()
          if (user) trackContentView(user.id, data.id, 'podcast')
        }
        setLoading(false)
      })
  }, [id])

  const handlePlayPause = useCallback(async () => {
    if (!episode) return
    if (isCurrentTrack) {
      isPlaying ? await player.pause() : await player.resume()
    } else {
      const localUri = downloaded ? await getLocalUri(episode.id) : null
      await player.play({
        id: episode.id,
        title: episode.episode_title,
        series: episode.series_title,
        uri: localUri ?? episode.audio_url,
        durationSec: episode.duration_sec ?? undefined,
      })
    }
  }, [episode, isCurrentTrack, isPlaying, downloaded, player])

  async function handleDownload() {
    if (!episode) return
    if (downloaded) {
      Alert.alert('Supprimer', 'Retirer cet épisode de votre appareil ?', [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Supprimer', style: 'destructive', onPress: async () => { await deleteDownload(episode.id); setDownloaded(false) } },
      ])
      return
    }
    setDownloading(true)
    try {
      await downloadAudio(episode.id, episode.audio_url, setDlProgress)
      setDownloaded(true)
      const { data: { user } } = await supabase.auth.getUser()
      if (user) trackDownloadEvent(user.id, episode.id, 'podcast')
    } catch {
      Alert.alert('Échec', 'Vérifiez votre connexion et réessayez.')
    } finally { setDownloading(false); setDlProgress(0) }
  }

  if (loading) {
    return (
      <SafeAreaView style={s.root} edges={['top', 'bottom']}>
        <View style={s.header}><TouchableOpacity onPress={() => router.back()}><Text style={s.back}>← Retour</Text></TouchableOpacity></View>
        <ActivityIndicator color={colors.gold2} style={{ marginTop: 60 }} />
      </SafeAreaView>
    )
  }

  if (!episode) {
    return (
      <SafeAreaView style={s.root} edges={['top', 'bottom']}>
        <View style={s.header}><TouchableOpacity onPress={() => router.back()}><Text style={s.back}>← Retour</Text></TouchableOpacity></View>
        <Text style={s.notFound}>Épisode introuvable.</Text>
      </SafeAreaView>
    )
  }

  const progress = isCurrentTrack && player.durationSec > 0 ? player.positionSec / player.durationSec : 0

  return (
    <SafeAreaView style={s.root} edges={['top', 'bottom']}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()}><Text style={s.back}>← Retour</Text></TouchableOpacity>
        <View style={s.headerRight}>
          {downloaded && <Text style={s.offlineBadge}>↓ Offline</Text>}
          {episode && (
            <TouchableOpacity onPress={() => toggleFav(episode.id)} style={s.favBtn}>
              <Text style={[s.favIcon, isFavorite(episode.id) && s.favIconActive]}>
                {isFavorite(episode.id) ? '♥' : '♡'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Artwork */}
        <View style={s.artworkWrap}>
          <View style={s.artwork}>
            <View style={s.artworkRing1} />
            <View style={s.artworkRing2} />
            <View style={s.artworkCore}>
              <Text style={s.artworkIcon}>◉</Text>
            </View>
          </View>
        </View>

        <Text style={s.series}>{episode.series_title?.toUpperCase()}</Text>
        <Text style={s.title}>{episode.episode_title}</Text>
        <Text style={s.meta}>Épisode {episode.episode_number}{episode.duration_sec ? ` · ${Math.floor(episode.duration_sec / 60)} min` : ''}</Text>

        {/* Progress bar */}
        {isCurrentTrack && (
          <View style={s.progressContainer}>
            <View style={s.progressTrack}>
              <View style={[s.progressFill, { width: `${progress * 100}%` as any }]} />
            </View>
            <View style={s.progressTimes}>
              <Text style={s.timeText}>{formatTime(player.positionSec)}</Text>
              <Text style={s.timeText}>{player.durationSec > 0 ? formatTime(player.durationSec) : (episode.duration_sec ? formatTime(episode.duration_sec) : '--:--')}</Text>
            </View>
          </View>
        )}

        {/* Audio stub notice */}
        <View style={s.audioNotice}>
          <Text style={s.audioNoticeIcon}>◉</Text>
          <Text style={s.audioNoticeText}>Lecteur audio bientôt disponible</Text>
        </View>

        {/* Controls (disabled in stub mode) */}
        <View style={s.controls}>
          <View style={[s.skipBtn, s.disabled]}>
            <Text style={[s.skipIcon, s.disabled]}>⟵</Text>
            <Text style={[s.skipLabel, s.disabled]}>15s</Text>
          </View>

          <TouchableOpacity style={[s.playBtn, s.playBtnDisabled]} onPress={handlePlayPause} activeOpacity={0.7}>
            <Text style={[s.playIcon, s.playIconDisabled]}>▶</Text>
          </TouchableOpacity>

          <View style={[s.skipBtn, s.disabled]}>
            <Text style={[s.skipIcon, s.disabled]}>⟶</Text>
            <Text style={[s.skipLabel, s.disabled]}>30s</Text>
          </View>
        </View>

        {/* Download */}
        <TouchableOpacity
          style={[s.downloadBtn, downloaded && s.downloadBtnDone, downloading && s.downloadBtnActive]}
          onPress={handleDownload}
          disabled={downloading}
          activeOpacity={0.8}
        >
          {downloading ? (
            <View style={s.downloadProgress}>
              <View style={s.downloadProgressTrack}>
                <View style={[s.downloadProgressFill, { width: `${Math.round(dlProgress * 100)}%` as any }]} />
              </View>
              <Text style={s.downloadText}>{Math.round(dlProgress * 100)}%</Text>
            </View>
          ) : (
            <Text style={[s.downloadText, downloaded && s.downloadTextDone]}>
              {downloaded ? '✓ Téléchargé — appuyer pour supprimer' : '↓ Télécharger pour écouter hors ligne'}
            </Text>
          )}
        </TouchableOpacity>

        {/* Description */}
        {episode.description ? (
          <View style={s.desc}>
            <Text style={s.descLabel}>À PROPOS</Text>
            <Text style={s.descText}>{episode.description}</Text>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 },
  back: { color: colors.gold2, fontSize: 14 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  offlineBadge: { fontFamily: 'Courier New', fontSize: 9, letterSpacing: 1, color: '#4ADE80' },
  favBtn: { padding: 4 },
  favIcon: { fontSize: 22, color: colors.dim },
  favIconActive: { color: '#FF6B8A' },
  scroll: { paddingHorizontal: 28, paddingBottom: 60, alignItems: 'center' },
  artworkWrap: { marginVertical: 28, width: 220, height: 220, alignItems: 'center', justifyContent: 'center' },
  artwork: { width: 200, height: 200, borderRadius: 100, backgroundColor: colors.bg2, borderWidth: 1, borderColor: 'rgba(196,150,58,0.2)', alignItems: 'center', justifyContent: 'center', position: 'relative' },
  artworkRing1: { position: 'absolute', width: 160, height: 160, borderRadius: 80, borderWidth: 1, borderColor: 'rgba(196,150,58,0.12)' },
  artworkRing2: { position: 'absolute', width: 110, height: 110, borderRadius: 55, borderWidth: 1, borderColor: 'rgba(196,150,58,0.18)' },
  artworkCore: { width: 68, height: 68, borderRadius: 34, backgroundColor: 'rgba(196,150,58,0.12)', borderWidth: 1, borderColor: 'rgba(196,150,58,0.3)', alignItems: 'center', justifyContent: 'center' },
  artworkIcon: { fontSize: 28, color: colors.gold },
  series: { fontFamily: 'Courier New', fontSize: 9, letterSpacing: 3, color: colors.gold2, marginBottom: 10, textAlign: 'center' },
  title: { fontSize: 22, fontWeight: '900', color: colors.fg, letterSpacing: -0.5, textAlign: 'center', marginBottom: 6, lineHeight: 28 },
  meta: { fontSize: 12, color: colors.dim, marginBottom: 28, textAlign: 'center' },
  notFound: { color: colors.muted, textAlign: 'center', marginTop: 60, fontSize: 14 },
  progressContainer: { width: '100%', marginBottom: 20 },
  progressTrack: { height: 3, backgroundColor: colors.border, borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: colors.gold, borderRadius: 2 },
  progressTimes: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  timeText: { fontSize: 11, color: colors.dim, fontFamily: 'Courier New' },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 36, marginBottom: 20 },
  skipBtn: { alignItems: 'center', gap: 3, paddingHorizontal: 8 },
  skipIcon: { fontSize: 20, color: colors.muted },
  skipLabel: { fontFamily: 'Courier New', fontSize: 9, letterSpacing: 1, color: colors.muted },
  disabled: { opacity: 0.3 },
  audioNotice: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 16, paddingVertical: 10, marginBottom: 20, backgroundColor: colors.bg1 },
  audioNoticeIcon: { fontSize: 14, color: colors.muted },
  audioNoticeText: { fontFamily: 'Courier New', fontSize: 10, letterSpacing: 1, color: colors.muted },
  playBtn: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.gold, alignItems: 'center', justifyContent: 'center' },
  playBtnDisabled: { backgroundColor: colors.bg2, borderWidth: 1, borderColor: colors.border },
  playIcon: { color: '#0A0A0A', fontSize: 22, fontWeight: '900' },
  playIconDisabled: { color: colors.dim },
  downloadBtn: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 20, paddingVertical: 14, marginBottom: 28, width: '100%', alignItems: 'center' },
  downloadBtnDone: { borderColor: 'rgba(74,222,128,0.3)', backgroundColor: 'rgba(74,222,128,0.06)' },
  downloadBtnActive: { borderColor: 'rgba(196,150,58,0.3)', backgroundColor: 'rgba(196,150,58,0.06)' },
  downloadProgress: { width: '100%', gap: 8 },
  downloadProgressTrack: { height: 3, backgroundColor: colors.border, borderRadius: 2, overflow: 'hidden', width: '100%' },
  downloadProgressFill: { height: '100%', backgroundColor: colors.gold, borderRadius: 2 },
  downloadText: { fontFamily: 'Courier New', fontSize: 10, letterSpacing: 1, color: colors.muted, textAlign: 'center' as const },
  downloadTextDone: { color: '#4ADE80' },
  desc: { width: '100%' },
  descLabel: { fontFamily: 'Courier New', fontSize: 9, letterSpacing: 3, color: colors.muted, marginBottom: 12 },
  descText: { fontSize: 14, color: colors.muted, lineHeight: 22 },
})

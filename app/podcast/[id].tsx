import { useEffect, useState } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, Alert } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, router } from 'expo-router'
import { supabase } from '../../lib/supabase'
import { useAudioPlayer, formatTime } from '../../lib/audio-player'
import { isDownloaded, downloadAudio, deleteDownload, getLocalUri } from '../../lib/downloads'
import { colors } from '../../lib/theme'

type Episode = {
  id: string
  title: string
  series_title: string
  audio_url: string
  duration_sec: number | null
  episode_number: number
  description?: string
}

export default function PodcastDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const [episode, setEpisode] = useState<Episode | null>(null)
  const [loading, setLoading] = useState(true)
  const [downloaded, setDownloaded] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [dlProgress, setDlProgress] = useState(0)
  const player = useAudioPlayer()

  const isCurrentTrack = player.track?.id === id
  const isPlaying = isCurrentTrack && player.playing

  useEffect(() => {
    supabase
      .from('podcast_episodes')
      .select('id, title, series_title, audio_url, duration_sec, episode_number, description')
      .eq('id', id)
      .single()
      .then(async ({ data }) => {
        setEpisode(data)
        if (data) setDownloaded(await isDownloaded(data.id))
        setLoading(false)
      })
  }, [id])

  async function handlePlayPause() {
    if (!episode) return
    if (isCurrentTrack) {
      isPlaying ? await player.pause() : await player.resume()
    } else {
      const localUri = await getLocalUri(episode.id)
      await player.play({
        id: episode.id,
        title: episode.title,
        series: episode.series_title,
        uri: localUri ?? episode.audio_url,
        durationSec: episode.duration_sec ?? undefined,
      })
    }
  }

  async function handleDownload() {
    if (!episode) return
    if (downloaded) {
      Alert.alert('Remove download', 'Delete this episode from your device?', [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete', style: 'destructive',
          onPress: async () => {
            await deleteDownload(episode.id)
            setDownloaded(false)
          },
        },
      ])
      return
    }
    setDownloading(true)
    try {
      await downloadAudio(episode.id, episode.audio_url, setDlProgress)
      setDownloaded(true)
    } catch {
      Alert.alert('Download failed', 'Check your connection and try again.')
    } finally {
      setDownloading(false)
      setDlProgress(0)
    }
  }

  if (loading) {
    return (
      <SafeAreaView style={s.root} edges={['top']}>
        <ActivityIndicator color={colors.gold2} style={{ marginTop: 60 }} />
      </SafeAreaView>
    )
  }

  if (!episode) {
    return (
      <SafeAreaView style={s.root} edges={['top']}>
        <Text style={{ color: colors.muted, textAlign: 'center', marginTop: 60 }}>Episode not found.</Text>
      </SafeAreaView>
    )
  }

  const progress = isCurrentTrack && player.durationSec > 0
    ? player.positionSec / player.durationSec
    : 0

  return (
    <SafeAreaView style={s.root} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
          <Text style={s.backText}>← Back</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={s.scroll}>
        {/* Artwork placeholder */}
        <View style={s.artwork}>
          <Text style={s.artworkIcon}>◉</Text>
        </View>

        <Text style={s.series}>{episode.series_title?.toUpperCase()}</Text>
        <Text style={s.title}>{episode.title}</Text>
        <Text style={s.meta}>Episode {episode.episode_number}</Text>

        {/* Progress bar */}
        {isCurrentTrack && player.durationSec > 0 && (
          <View style={s.progressContainer}>
            <View style={s.progressTrack}>
              <View style={[s.progressFill, { width: `${progress * 100}%` as any }]} />
            </View>
            <View style={s.progressTimes}>
              <Text style={s.timeText}>{formatTime(player.positionSec)}</Text>
              <Text style={s.timeText}>{formatTime(player.durationSec)}</Text>
            </View>
          </View>
        )}

        {/* Controls */}
        <View style={s.controls}>
          <TouchableOpacity style={s.skipBtn} onPress={player.skipBack} disabled={!isCurrentTrack}>
            <Text style={[s.skipText, !isCurrentTrack && s.disabled]}>−15s</Text>
          </TouchableOpacity>

          <TouchableOpacity style={s.playBtn} onPress={handlePlayPause} disabled={player.loading && isCurrentTrack}>
            {player.loading && isCurrentTrack ? (
              <ActivityIndicator color="#0A0A0A" />
            ) : (
              <Text style={s.playIcon}>{isPlaying ? '❙❙' : '▶'}</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity style={s.skipBtn} onPress={player.skipForward} disabled={!isCurrentTrack}>
            <Text style={[s.skipText, !isCurrentTrack && s.disabled]}>+30s</Text>
          </TouchableOpacity>
        </View>

        {/* Download button */}
        <TouchableOpacity style={s.downloadBtn} onPress={handleDownload} disabled={downloading}>
          {downloading ? (
            <Text style={s.downloadText}>
              Downloading {Math.round(dlProgress * 100)}%…
            </Text>
          ) : (
            <Text style={s.downloadText}>
              {downloaded ? '✓ Downloaded — tap to remove' : '↓ Download for offline'}
            </Text>
          )}
        </TouchableOpacity>

        {/* Description */}
        {episode.description ? (
          <View style={s.desc}>
            <Text style={s.descLabel}>ABOUT</Text>
            <Text style={s.descText}>{episode.description}</Text>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 },
  backBtn: { alignSelf: 'flex-start' },
  backText: { color: colors.gold2, fontSize: 14 },
  scroll: { paddingHorizontal: 28, paddingBottom: 60, alignItems: 'center' },
  artwork: {
    width: 200, height: 200, borderRadius: 16,
    backgroundColor: colors.bg2, borderWidth: 1, borderColor: colors.border,
    alignItems: 'center', justifyContent: 'center', marginVertical: 32,
  },
  artworkIcon: { fontSize: 64, color: colors.gold },
  series: { fontFamily: 'Courier New', fontSize: 9, letterSpacing: 3, color: colors.gold2, marginBottom: 10, textAlign: 'center' },
  title: { fontSize: 22, fontWeight: '900', color: colors.fg, letterSpacing: -0.5, textAlign: 'center', marginBottom: 8 },
  meta: { fontSize: 12, color: colors.dim, marginBottom: 32, textAlign: 'center' },
  progressContainer: { width: '100%', marginBottom: 24 },
  progressTrack: { height: 3, backgroundColor: colors.border, borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: colors.gold, borderRadius: 2 },
  progressTimes: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  timeText: { fontSize: 11, color: colors.dim, fontFamily: 'Courier New' },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 32, marginBottom: 32 },
  skipBtn: { padding: 8 },
  skipText: { fontFamily: 'Courier New', fontSize: 11, color: colors.muted, letterSpacing: 1 },
  disabled: { opacity: 0.3 },
  playBtn: {
    width: 72, height: 72, borderRadius: 36, backgroundColor: colors.gold,
    alignItems: 'center', justifyContent: 'center',
  },
  playIcon: { color: '#0A0A0A', fontSize: 24, fontWeight: '900' },
  downloadBtn: {
    borderWidth: 1, borderColor: colors.border, borderRadius: 100,
    paddingHorizontal: 24, paddingVertical: 12, marginBottom: 32,
  },
  downloadText: { fontFamily: 'Courier New', fontSize: 10, letterSpacing: 1, color: colors.muted },
  desc: { width: '100%' },
  descLabel: { fontFamily: 'Courier New', fontSize: 9, letterSpacing: 3, color: colors.muted, marginBottom: 12 },
  descText: { fontSize: 14, color: colors.muted, lineHeight: 22 },
})

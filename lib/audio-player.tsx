import { createContext, useContext, useEffect, useRef, useState, ReactNode } from 'react'
import { Audio, AVPlaybackStatus } from 'expo-av'

type Track = {
  id: string
  title: string
  series: string
  uri: string
  durationSec?: number
}

type PlayerState = {
  track: Track | null
  playing: boolean
  positionSec: number
  durationSec: number
  loading: boolean
}

type PlayerContextType = PlayerState & {
  play: (track: Track) => Promise<void>
  pause: () => Promise<void>
  resume: () => Promise<void>
  seekTo: (sec: number) => Promise<void>
  skipBack: () => Promise<void>
  skipForward: () => Promise<void>
}

const PlayerContext = createContext<PlayerContextType | null>(null)

export function AudioPlayerProvider({ children }: { children: ReactNode }) {
  const soundRef = useRef<Audio.Sound | null>(null)
  const [state, setState] = useState<PlayerState>({
    track: null, playing: false, positionSec: 0, durationSec: 0, loading: false,
  })

  useEffect(() => {
    Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      staysActiveInBackground: true,
      playsInSilentModeIOS: true,
    })
    return () => {
      soundRef.current?.unloadAsync()
    }
  }, [])

  function onPlaybackStatus(status: AVPlaybackStatus) {
    if (!status.isLoaded) return
    setState(prev => ({
      ...prev,
      playing: status.isPlaying,
      positionSec: (status.positionMillis ?? 0) / 1000,
      durationSec: (status.durationMillis ?? 0) / 1000,
      loading: status.isBuffering,
    }))
  }

  async function play(track: Track) {
    setState(prev => ({ ...prev, track, loading: true, positionSec: 0 }))
    if (soundRef.current) {
      await soundRef.current.unloadAsync()
      soundRef.current = null
    }
    const { sound } = await Audio.Sound.createAsync(
      { uri: track.uri },
      { shouldPlay: true },
      onPlaybackStatus
    )
    soundRef.current = sound
  }

  async function pause() {
    await soundRef.current?.pauseAsync()
  }

  async function resume() {
    await soundRef.current?.playAsync()
  }

  async function seekTo(sec: number) {
    await soundRef.current?.setPositionAsync(sec * 1000)
  }

  async function skipBack() {
    const pos = Math.max(0, state.positionSec - 15)
    await seekTo(pos)
  }

  async function skipForward() {
    const pos = Math.min(state.durationSec, state.positionSec + 30)
    await seekTo(pos)
  }

  return (
    <PlayerContext.Provider value={{ ...state, play, pause, resume, seekTo, skipBack, skipForward }}>
      {children}
    </PlayerContext.Provider>
  )
}

export function useAudioPlayer() {
  const ctx = useContext(PlayerContext)
  if (!ctx) throw new Error('useAudioPlayer must be inside AudioPlayerProvider')
  return ctx
}

export function formatTime(sec: number): string {
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

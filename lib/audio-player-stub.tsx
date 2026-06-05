// STUB — fallback si expo-av incompatible
import { createContext, useContext, useState, ReactNode } from 'react'

export type Track = {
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
  error: string | null
  playbackRate: number
}

type PlayerContextType = PlayerState & {
  play: (track: Track) => Promise<void>
  pause: () => Promise<void>
  resume: () => Promise<void>
  seekTo: (sec: number) => Promise<void>
  skipBack: () => Promise<void>
  skipForward: () => Promise<void>
  setRate: (rate: number) => Promise<void>
}

const PlayerContext = createContext<PlayerContextType | null>(null)
const noop = async () => {}

export function AudioPlayerProvider({ children }: { children: ReactNode }) {
  const [state] = useState<PlayerState>({
    track: null, playing: false, positionSec: 0, durationSec: 0,
    loading: false, error: null, playbackRate: 1,
  })
  return (
    <PlayerContext.Provider value={{ ...state, play: noop, pause: noop, resume: noop, seekTo: noop, skipBack: noop, skipForward: noop, setRate: noop }}>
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

import { useEffect, useRef } from 'react'
import { View, Animated, StyleSheet, ViewStyle } from 'react-native'
import { colors } from '../lib/theme'

type Props = { width?: number | string; height?: number; borderRadius?: number; style?: ViewStyle }

export default function Skeleton({ width = '100%', height = 16, borderRadius = 6, style }: Props) {
  const opacity = useRef(new Animated.Value(0.3)).current

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.7, duration: 800, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.3, duration: 800, useNativeDriver: true }),
      ])
    )
    anim.start()
    return () => anim.stop()
  }, [opacity])

  return (
    <Animated.View
      style={[s.base, { width: width as any, height, borderRadius, opacity }, style]}
    />
  )
}

export function SkeletonCourse() {
  return (
    <View style={s.courseRow}>
      <Skeleton width={6} height={6} borderRadius={3} style={s.dot} />
      <View style={s.courseBody}>
        <Skeleton width={60} height={8} borderRadius={4} style={s.mb4} />
        <Skeleton width="90%" height={14} borderRadius={6} style={s.mb4} />
        <Skeleton width="70%" height={11} borderRadius={4} />
      </View>
    </View>
  )
}

export function SkeletonPodcast() {
  return (
    <View style={s.podRow}>
      <Skeleton width={40} height={40} borderRadius={20} />
      <View style={s.podBody}>
        <Skeleton width={80} height={8} borderRadius={4} style={s.mb4} />
        <Skeleton width="85%" height={14} borderRadius={6} style={s.mb4} />
        <Skeleton width={60} height={10} borderRadius={4} />
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  base: { backgroundColor: colors.bg2 },
  courseRow: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 18, paddingHorizontal: 24, gap: 14 },
  dot: { marginTop: 6 },
  courseBody: { flex: 1, gap: 4 },
  podRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 18, paddingHorizontal: 24, gap: 14 },
  podBody: { flex: 1, gap: 4 },
  mb4: { marginBottom: 4 },
})

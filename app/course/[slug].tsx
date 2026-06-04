import { useEffect, useState } from 'react'
import {
  View, Text, ScrollView, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, router } from 'expo-router'
import { supabase } from '../../lib/supabase'
import { colors } from '../../lib/theme'

type Lesson = {
  id: string
  title: string
  sort_order: number
  video_url: string | null
  content: string | null
  duration_min: number | null
}

type Section = {
  id: string
  title: string
  sort_order: number
  lessons: Lesson[]
}

type Course = {
  id: string
  slug: string
  title: string
  excerpt: string | null
  category: string
  course_sections: Section[]
}

type Progress = Record<string, boolean>

export default function CourseDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>()
  const [course, setCourse] = useState<Course | null>(null)
  const [progress, setProgress] = useState<Progress>({})
  const [loading, setLoading] = useState(true)
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set())

  useEffect(() => {
    async function load() {
      const { data: courseData } = await supabase
        .from('courses')
        .select('id, slug, title, excerpt, category, course_sections(id, title, sort_order, lessons(id, title, sort_order, video_url, content, duration_min))')
        .eq('slug', slug)
        .single()

      if (courseData) {
        const sorted = { ...courseData } as Course
        sorted.course_sections = (sorted.course_sections ?? []).sort((a, b) => a.sort_order - b.sort_order)
        sorted.course_sections.forEach(sec => {
          sec.lessons = (sec.lessons ?? []).sort((a, b) => a.sort_order - b.sort_order)
        })
        setCourse(sorted)

        if (sorted.course_sections.length > 0) {
          setExpandedSections(new Set([sorted.course_sections[0].id]))
        }

        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          const allLessonIds = sorted.course_sections.flatMap(s => s.lessons.map(l => l.id))
          const { data: prog } = await supabase
            .from('lesson_progress')
            .select('lesson_id')
            .eq('user_id', user.id)
            .in('lesson_id', allLessonIds)
          const progMap: Progress = {}
          prog?.forEach(p => { progMap[p.lesson_id] = true })
          setProgress(progMap)
        }
      }
      setLoading(false)
    }
    load()
  }, [slug])

  async function toggleLessonDone(lessonId: string) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    if (progress[lessonId]) {
      await supabase.from('lesson_progress').delete().eq('user_id', user.id).eq('lesson_id', lessonId)
      setProgress(prev => { const n = { ...prev }; delete n[lessonId]; return n })
    } else {
      await supabase.from('lesson_progress').upsert({ user_id: user.id, lesson_id: lessonId, completed_at: new Date().toISOString() })
      setProgress(prev => ({ ...prev, [lessonId]: true }))
    }
  }

  function toggleSection(id: string) {
    setExpandedSections(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  if (loading) {
    return (
      <SafeAreaView style={s.root} edges={['top']}>
        <ActivityIndicator color={colors.gold2} style={{ marginTop: 60 }} />
      </SafeAreaView>
    )
  }

  if (!course) {
    return (
      <SafeAreaView style={s.root} edges={['top']}>
        <Text style={{ color: colors.muted, textAlign: 'center', marginTop: 60 }}>Course not found.</Text>
      </SafeAreaView>
    )
  }

  const totalLessons = course.course_sections.reduce((n, s) => n + s.lessons.length, 0)
  const completedLessons = Object.keys(progress).length
  const progressPct = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0

  return (
    <SafeAreaView style={s.root} edges={['top']}>
      <View style={s.topBar}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={s.backText}>← Back</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <View style={s.hero}>
          <Text style={s.eyebrow}>{course.category.toUpperCase()}</Text>
          <Text style={s.title}>{course.title}</Text>
          {course.excerpt ? <Text style={s.excerpt}>{course.excerpt}</Text> : null}

          {/* Progress */}
          <View style={s.progressRow}>
            <View style={s.progressTrack}>
              <View style={[s.progressFill, { width: `${progressPct}%` as any }]} />
            </View>
            <Text style={s.progressLabel}>{progressPct}% complete</Text>
          </View>

          <View style={s.statsRow}>
            <Text style={s.stat}>{totalLessons} lessons</Text>
            <Text style={s.statDot}>·</Text>
            <Text style={s.stat}>{completedLessons} done</Text>
            <Text style={s.statDot}>·</Text>
            <Text style={s.stat}>{course.course_sections.length} sections</Text>
          </View>
        </View>

        {/* Sections & Lessons */}
        {course.course_sections.map(section => {
          const isOpen = expandedSections.has(section.id)
          const sectionDone = section.lessons.filter(l => progress[l.id]).length
          return (
            <View key={section.id} style={s.section}>
              <TouchableOpacity style={s.sectionHeader} onPress={() => toggleSection(section.id)}>
                <View style={s.sectionLeft}>
                  <Text style={s.sectionTitle}>{section.title}</Text>
                  <Text style={s.sectionMeta}>{sectionDone}/{section.lessons.length} done</Text>
                </View>
                <Text style={s.sectionChevron}>{isOpen ? '▲' : '▼'}</Text>
              </TouchableOpacity>

              {isOpen && section.lessons.map(lesson => {
                const done = !!progress[lesson.id]
                return (
                  <TouchableOpacity
                    key={lesson.id}
                    style={s.lesson}
                    onPress={() => toggleLessonDone(lesson.id)}
                  >
                    <View style={[s.lessonCheck, done && s.lessonCheckDone]}>
                      {done && <Text style={s.checkMark}>✓</Text>}
                    </View>
                    <View style={s.lessonBody}>
                      <Text style={[s.lessonTitle, done && s.lessonTitleDone]}>
                        {lesson.title}
                      </Text>
                      {lesson.duration_min ? (
                        <Text style={s.lessonMeta}>{lesson.duration_min} min</Text>
                      ) : null}
                    </View>
                    {lesson.video_url ? (
                      <Text style={s.watchText}>▶</Text>
                    ) : null}
                  </TouchableOpacity>
                )
              })}
            </View>
          )
        })}
      </ScrollView>
    </SafeAreaView>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  topBar: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 4 },
  backText: { color: colors.gold2, fontSize: 14 },
  scroll: { paddingBottom: 60 },

  hero: { padding: 24, borderBottomWidth: 1, borderBottomColor: colors.border, gap: 12 },
  eyebrow: { fontFamily: 'Courier New', fontSize: 9, letterSpacing: 3, color: colors.muted },
  title: { fontSize: 28, fontWeight: '900', color: colors.fg, letterSpacing: -0.8, lineHeight: 32 },
  excerpt: { fontSize: 14, color: colors.muted, lineHeight: 20 },
  progressRow: { gap: 8 },
  progressTrack: { height: 3, backgroundColor: colors.border, borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: colors.gold, borderRadius: 2 },
  progressLabel: { fontSize: 12, color: colors.gold2, fontFamily: 'Courier New' },
  statsRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stat: { fontSize: 12, color: colors.muted },
  statDot: { color: colors.border, fontSize: 12 },

  section: { borderBottomWidth: 1, borderBottomColor: colors.border },
  sectionHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 24, paddingVertical: 18, backgroundColor: colors.bg1,
  },
  sectionLeft: { flex: 1, gap: 2 },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: colors.fg, letterSpacing: -0.2 },
  sectionMeta: { fontSize: 11, color: colors.dim, fontFamily: 'Courier New' },
  sectionChevron: { fontSize: 10, color: colors.dim },

  lesson: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    paddingHorizontal: 24, paddingVertical: 14,
    borderTopWidth: 1, borderTopColor: colors.border,
    backgroundColor: colors.bg,
  },
  lessonCheck: {
    width: 22, height: 22, borderRadius: 11,
    borderWidth: 1.5, borderColor: colors.border,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  lessonCheckDone: { backgroundColor: colors.gold, borderColor: colors.gold },
  checkMark: { fontSize: 11, color: '#0A0A0A', fontWeight: '900' },
  lessonBody: { flex: 1 },
  lessonTitle: { fontSize: 14, fontWeight: '600', color: colors.fg },
  lessonTitleDone: { color: colors.dim, textDecorationLine: 'line-through' },
  lessonMeta: { fontSize: 11, color: colors.dim, marginTop: 2 },
  watchText: { color: colors.gold2, fontSize: 14 },
})

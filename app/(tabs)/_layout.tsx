import { View, Text, StyleSheet } from 'react-native'
import { Tabs } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { colors } from '../../lib/theme'
import MiniPlayer from '../../components/MiniPlayer'

function TabIcon({ name, focused }: { name: string; focused: boolean }) {
  const icons: Record<string, string> = {
    index: '⌂',
    courses: '▶',
    podcasts: '◉',
    ai: '✦',
    profile: '◯',
  }
  return (
    <View style={[s.icon, focused && s.iconActive]}>
      <Text style={[s.iconText, focused && s.iconTextActive]}>{icons[name]}</Text>
    </View>
  )
}

function TabBar({ state, descriptors, navigation }: any) {
  return (
    <SafeAreaView edges={['bottom']} style={s.safeArea}>
      <MiniPlayer />
      <View style={s.bar}>
        {state.routes.map((route: any, index: number) => {
          const { options } = descriptors[route.key]
          const focused = state.index === index
          return (
            <View key={route.key} style={s.tabItem}>
              {options.tabBarIcon?.({ focused, color: focused ? colors.gold2 : colors.dim, size: 24 })}
            </View>
          )
        })}
      </View>
    </SafeAreaView>
  )
}

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index" options={{ tabBarIcon: ({ focused }: { focused: boolean }) => <TabIcon name="index" focused={focused} /> }} />
      <Tabs.Screen name="courses" options={{ tabBarIcon: ({ focused }: { focused: boolean }) => <TabIcon name="courses" focused={focused} /> }} />
      <Tabs.Screen name="podcasts" options={{ tabBarIcon: ({ focused }: { focused: boolean }) => <TabIcon name="podcasts" focused={focused} /> }} />
      <Tabs.Screen name="ai" options={{ tabBarIcon: ({ focused }: { focused: boolean }) => <TabIcon name="ai" focused={focused} /> }} />
      <Tabs.Screen name="profile" options={{ tabBarIcon: ({ focused }: { focused: boolean }) => <TabIcon name="profile" focused={focused} /> }} />
    </Tabs>
  )
}

const s = StyleSheet.create({
  safeArea: { backgroundColor: colors.bg1, borderTopWidth: 1, borderTopColor: colors.border },
  bar: { flexDirection: 'row', height: 56 },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  icon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  iconActive: {},
  iconText: { fontSize: 18, color: colors.dim },
  iconTextActive: { color: colors.gold2 },
})

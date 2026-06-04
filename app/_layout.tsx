import { View, Text, StyleSheet } from 'react-native'
import { Slot } from 'expo-router'

export default function RootLayout() {
  return (
    <View style={s.root}>
      <Slot />
    </View>
  )
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0A0A0A' },
})

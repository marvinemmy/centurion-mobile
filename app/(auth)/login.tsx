import { View, Text, StyleSheet } from 'react-native'

export default function LoginScreen() {
  return (
    <View style={s.root}>
      <Text style={s.text}>✓ APP FONCTIONNE</Text>
      <Text style={s.sub}>L'écran de connexion sera ici</Text>
    </View>
  )
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0A0A0A',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  text: {
    fontSize: 28,
    fontWeight: '900',
    color: '#E8B84B',
  },
  sub: {
    fontSize: 14,
    color: 'rgba(245,245,240,0.5)',
  },
})

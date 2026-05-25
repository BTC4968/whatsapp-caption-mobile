/**
 * WaCap — Android (React Native)
 * Mobile counterpart to the Windows desktop app (see README.md).
 */

import {useState} from 'react';
import {StatusBar, StyleSheet, useColorScheme, View} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';

import {HomeScreen} from './src/screens/HomeScreen';
import {SettingsScreen} from './src/screens/SettingsScreen';

function App() {
  const isDarkMode = useColorScheme() === 'dark';
  const [screen, setScreen] = useState<'home' | 'settings'>('home');

  return (
    <SafeAreaProvider>
      <StatusBar
        barStyle={isDarkMode ? 'light-content' : 'light-content'}
        backgroundColor="#010409"
      />
      <View style={styles.root}>
        {screen === 'home' ? (
          <HomeScreen onOpenSettings={() => setScreen('settings')} />
        ) : (
          <SettingsScreen onBack={() => setScreen('home')} />
        )}
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#010409',
  },
});

export default App;

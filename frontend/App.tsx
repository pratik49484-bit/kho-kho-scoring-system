// import './global.css';
// import { View } from 'react-native';
// import { SafeAreaView } from 'react-native-safe-area-context';
// import { NavigationContainer } from '@react-navigation/native';
// import { DefenderProvider } from 'pages/Scoreboard/contexts/DefenderContext';
// import Scorer from 'pages/Scoreboard/Scorer';
// import { PlayerQueueProvider } from './pages/Scoreboard/contexts/PlayerQueueContext';

// export default function App() {
//   return (
//     <NavigationContainer>
//       <SafeAreaView style={{ flex: 1 }}>
//         <DefenderProvider>
//           <PlayerQueueProvider>
//             <View className="h-full w-full flex-1">
//               <Scorer />
//             </View>
//           </PlayerQueueProvider>
//         </DefenderProvider>
//       </SafeAreaView>
//     </NavigationContainer>
//   );
// }

// ─── App.tsx ──────────────────────────────────────────────────────────────────
// Root entry point.
// 1. Imports global.css  → activates NativeWind/Tailwind
// 2. Wraps app in NavigationContainer
// 3. Mounts AppNavigator (all 5 screens)
// ─────────────────────────────────────────────────────────────────────────────

import { GestureHandlerRootView } from 'react-native-gesture-handler';
import './global.css'; // ← NativeWind v4 REQUIRES this import

import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import AppNavigator from './src/navigation/AppNavigator';

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <NavigationContainer>
          <StatusBar style="dark" backgroundColor="#ffffff" />
          <AppNavigator />
        </NavigationContainer>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

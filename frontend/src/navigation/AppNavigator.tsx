// ─── src/navigation/AppNavigator.tsx ─────────────────────────────────────────
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation.types';
import { getLoggedInUmpire } from '../services/api';
import { ensureOfflineSession, isOfflineMode } from '../services/offline';

import LoginScreen from '../screens/LoginScreen';
import SignupScreen from '../screens/SignupScreen';
import DrawerNavigator from './DrawerNavigator';

const Stack = createNativeStackNavigator<RootStackParamList>();

const AppNavigator: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [initialRoute, setInitialRoute] = useState<'Login' | 'AppDrawer'>('Login');

  useEffect(() => {
    (async () => {
      try {
        const offline = await isOfflineMode();
        if (offline) {
          await ensureOfflineSession();
          setInitialRoute('AppDrawer');
          return;
        }
        const session = await getLoggedInUmpire();
        setInitialRoute(session?.id ? 'AppDrawer' : 'Login');
      } catch {
        setInitialRoute('Login');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-50">
        <ActivityIndicator size="large" color="#0ea5e9" />
      </View>
    );
  }

  return (
    <Stack.Navigator
      initialRouteName={initialRoute}
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: '#f8fafc' },
      }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Signup" component={SignupScreen} />
      <Stack.Screen name="AppDrawer" component={DrawerNavigator as any} />
    </Stack.Navigator>
  );
};

export default AppNavigator;

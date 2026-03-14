import React, { useEffect, useState } from 'react';
import { createDrawerNavigator, DrawerContentScrollView } from '@react-navigation/drawer';
import { Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import MainStackNavigator from './MainStackNavigator';
import { getStoredUmpire, isOfflineModeEnabled } from '../utils/authStorage';
import { logoutUmpire } from '../services/api';

const Drawer = createDrawerNavigator();

function DrawerItem({ label, onPress, danger = false }) {
  return (
    <TouchableOpacity
      className={`w-full flex-row items-center justify-between rounded-xl px-4 py-3 ${
        danger ? 'bg-red-50' : 'bg-white'
      }`}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <Text className={`text-sm font-bold ${danger ? 'text-red-600' : 'text-slate-800'}`}>
        {label}
      </Text>
      <Text className="text-slate-300">›</Text>
    </TouchableOpacity>
  );
}

function CustomDrawerContent(props) {
  const insets = useSafeAreaInsets();
  const [user, setUser] = useState(null);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      const u = await getStoredUmpire();
      const o = await isOfflineModeEnabled();
      if (!active) return;
      setUser(u);
      setOffline(o);
    })().catch(() => { });
    return () => {
      active = false;
    };
  }, []);

  const name = (user?.name ?? '').trim() || 'Umpire';
  const role = user?.role ?? 'Umpire';

  const initials = (() => {
    const parts = name.split(' ').filter(Boolean);
    const a = parts[0]?.[0] ?? 'U';
    const b = parts.length > 1 ? parts[parts.length - 1]?.[0] : '';
    return `${a}${b}`.toUpperCase();
  })();

  const goToProfile = () => {
    props.navigation.closeDrawer();
    props.navigation.navigate('Main', { screen: 'Profile' });
  };

  const doLogout = async () => {
    try {
      await logoutUmpire();
    } finally {
      props.navigation.closeDrawer();
      const parent = props.navigation.getParent?.();
      if (parent?.reset) {
        parent.reset({ index: 0, routes: [{ name: 'Login' }] });
      }
    }
  };

  return (
    <DrawerContentScrollView
      {...props}
      contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 12 }}
    >
      <View className="px-5">
        <View className="rounded-2xl border border-sky-100 bg-white p-4 shadow-sm">
          <Text className="text-[10px] font-bold uppercase tracking-[2px] text-slate-400">
            Umpire Profile
          </Text>
          <View className="mt-3 flex-row items-center gap-3">
            <View className="h-12 w-12 items-center justify-center rounded-full bg-sky-100">
              <Text className="text-sm font-extrabold text-sky-700">{initials}</Text>
            </View>
            <View className="flex-1">
              <Text className="text-base font-black text-slate-900" numberOfLines={1}>
                {name}
              </Text>
              <Text className="text-sm text-slate-500">{role}</Text>
            </View>
            {offline ? (
              <View className="rounded-full bg-orange-50 px-3 py-1">
                <Text className="text-[10px] font-bold uppercase tracking-[2px] text-orange-700">
                  Offline
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        <View className="mt-5 gap-2">
          <DrawerItem label="Profile Info" onPress={goToProfile} />
          <DrawerItem label="Logout" onPress={doLogout} danger />
        </View>
      </View>
    </DrawerContentScrollView>
  );
}

export default function DrawerNavigator() {
  return (
    <Drawer.Navigator
      screenOptions={{
        headerShown: false,
        drawerPosition: 'left',
        drawerType: 'front',
        drawerStyle: { width: 290 },
      }}
      drawerContent={(props) => <CustomDrawerContent {...props} />}
    >
      <Drawer.Screen name="Main" component={MainStackNavigator} />
    </Drawer.Navigator>
  );
}

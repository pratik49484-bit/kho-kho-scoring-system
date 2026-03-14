import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { ScreenHeader } from '../components/ScreenHeader';
import { getStoredUmpire } from '../utils/authStorage';

export default function ProfileScreen() {
  const navigation = useNavigation();
  const [user, setUser] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const u = await getStoredUmpire();
      if (!active) return;
      setUser(u);
      if (!u?.id) {
        navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
      }
    })().catch(() => { });
    return () => { active = false; };
  }, [navigation]);

  const name = (user?.name ?? '').trim() || 'Umpire';
  const role = user?.role ?? 'Umpire';
  const id = user?.id ?? '—';
  const email = user?.email ?? null;

  return (
    <View className="flex-1 bg-slate-50">
      <ScreenHeader
        title="Profile"
        subtitle="Umpire"
        onBack={() => navigation.goBack()}
      />

      <View className="px-5 py-5">
        <View className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
          <Text className="text-[10px] font-bold uppercase tracking-[2px] text-sky-500">
            Umpire Details
          </Text>

          <Text className="mt-2 text-2xl font-black text-slate-900">{name}</Text>

          <View className="mt-4 gap-3">
            <View className="flex-row justify-between">
              <Text className="text-sm font-semibold text-slate-500">Role</Text>
              <Text className="text-sm font-bold text-slate-800">{role}</Text>
            </View>
            <View className="h-px bg-slate-100" />
            <View className="flex-row justify-between">
              <Text className="text-sm font-semibold text-slate-500">ID</Text>
              <Text className="text-sm font-bold text-slate-800">{String(id)}</Text>
            </View>
            <View className="h-px bg-slate-100" />
            <View className="flex-row justify-between">
              <Text className="text-sm font-semibold text-slate-500">Email</Text>
              <Text className="text-sm font-bold text-slate-800">
                {email ? String(email) : '—'}
              </Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}


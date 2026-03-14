import React, { useMemo, useState } from 'react';
import { Modal, Pressable, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function Header({ user, offline = false, onPressProfile, onPressLogout }) {
  const insets = useSafeAreaInsets();
  const [menuOpen, setMenuOpen] = useState(false);

  const name = (user?.name ?? '').trim() || 'Umpire';
  const email = user?.email ?? null;
  const role = user?.role ?? 'Umpire';

  const initials = useMemo(() => {
    const parts = name.split(' ').filter(Boolean);
    const a = parts[0]?.[0] ?? 'U';
    const b = parts.length > 1 ? parts[parts.length - 1]?.[0] : '';
    return `${a}${b}`.toUpperCase();
  }, [name]);

  return (
    <>
      <View
        className="bg-white px-5 pb-5 shadow-sm"
        style={{ paddingTop: insets.top + 16 }}
      >
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-3">
            <View className="h-11 w-11 items-center justify-center rounded-2xl bg-sky-500">
              <Text className="text-xl">🏃</Text>
            </View>
            <View>
              <Text className="text-[10px] font-bold uppercase tracking-[2px] text-sky-500">
                Sports Management
              </Text>
              <Text className="text-[22px] font-black leading-tight text-slate-900">
                Kho-Kho Scorer
              </Text>
            </View>
          </View>

          <View className="items-end gap-2">
            <TouchableOpacity
              className="flex-row items-center gap-2"
              activeOpacity={0.75}
              onPress={() => setMenuOpen(true)}
            >
              <View className="h-9 w-9 items-center justify-center rounded-full bg-sky-100">
                <Text className="text-xs font-extrabold text-sky-700">{initials}</Text>
              </View>
              <View className="max-w-[140px]">
                <Text className="text-[10px] font-bold uppercase tracking-[2px] text-slate-400">
                  Umpire:
                </Text>
                <Text className="text-sm font-bold text-slate-800" numberOfLines={1}>
                  {name}
                </Text>
              </View>
              <Text className="text-slate-400">▾</Text>
            </TouchableOpacity>

            <View className="flex-row items-center gap-2">
              {offline ? (
                <View className="rounded-full bg-orange-50 px-3 py-1">
                  <Text className="text-[10px] font-bold uppercase tracking-[2px] text-orange-700">
                    Offline
                  </Text>
                </View>
              ) : null}

              <TouchableOpacity
                className="rounded-lg border border-slate-200 px-3 py-1"
                onPress={onPressProfile}
                activeOpacity={0.8}
              >
                <Text className="text-xs font-semibold text-slate-600">Profile</Text>
              </TouchableOpacity>

              <TouchableOpacity
                className="rounded-lg border border-slate-200 px-3 py-1"
                onPress={onPressLogout}
                activeOpacity={0.8}
              >
                <Text className="text-xs font-semibold text-slate-600">Logout</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>

      <Modal
        transparent
        visible={menuOpen}
        animationType="fade"
        onRequestClose={() => setMenuOpen(false)}
      >
        <Pressable className="flex-1 bg-black/30" onPress={() => setMenuOpen(false)}>
          <Pressable
            className="mx-5 mt-24 rounded-2xl bg-white p-4"
            onPress={(e) => e.stopPropagation()}
          >
            <Text className="text-[10px] font-bold uppercase tracking-[2px] text-slate-400">
              Logged in as
            </Text>
            <Text className="mt-1 text-lg font-black text-slate-900">{name}</Text>
            <Text className="mt-1 text-sm text-slate-500">{role}</Text>
            {email ? <Text className="mt-1 text-sm text-slate-500">{email}</Text> : null}

            <View className="mt-4 gap-2">
              <TouchableOpacity
                className="w-full items-center rounded-xl bg-sky-500 py-3"
                onPress={() => {
                  setMenuOpen(false);
                  onPressProfile?.();
                }}
                activeOpacity={0.85}
              >
                <Text className="text-sm font-bold text-white">Open Profile</Text>
              </TouchableOpacity>

              <TouchableOpacity
                className="w-full items-center rounded-xl border border-slate-200 bg-white py-3"
                onPress={() => {
                  setMenuOpen(false);
                  onPressLogout?.();
                }}
                activeOpacity={0.85}
              >
                <Text className="text-sm font-bold text-slate-700">Logout</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

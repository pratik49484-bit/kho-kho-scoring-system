import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function AppHeader({ title = 'Kho-Kho Scorer', subtitle = 'Sports Management', rightSlot = null }) {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();

  const openDrawer = () => {
    const parent = navigation.getParent?.();
    if (parent?.openDrawer) return parent.openDrawer();
    if (navigation?.openDrawer) return navigation.openDrawer();
  };

  return (
    <View className="bg-white px-5 pb-4 shadow-sm" style={{ paddingTop: insets.top + 16 }}>
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-3">
          <TouchableOpacity
            className="h-11 w-11 items-center justify-center rounded-2xl bg-sky-500"
            onPress={openDrawer}
            activeOpacity={0.8}
          >
            <Text className="text-xl">🏃</Text>
          </TouchableOpacity>
          <View>
            <Text className="text-[10px] font-bold uppercase tracking-[2px] text-sky-500">
              {subtitle}
            </Text>
            <Text className="text-[22px] font-black leading-tight text-slate-900">
              {title}
            </Text>
          </View>
        </View>

        {rightSlot ? <View className="items-end">{rightSlot}</View> : null}
      </View>
    </View>
  );
}


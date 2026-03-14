// ─── src/components/ScreenHeader.tsx ─────────────────────────────────────────
// Sticky screen header: back button + title + step progress dots.
// ─────────────────────────────────────────────────────────────────────────────

import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  currentStep?: number;   // 1-based index
  totalSteps?: number;
}

export const ScreenHeader: React.FC<ScreenHeaderProps> = ({
  title,
  subtitle,
  onBack,
  currentStep,
  totalSteps = 5,
}) => {
  const insets = useSafeAreaInsets();

  return (
    <View
      className="border-b border-sky-100 bg-white px-5 pb-4 shadow-sm"
      style={{ paddingTop: insets.top + 12 }}>
      <View className="flex-row items-center gap-3">
        {/* Back button */}
        {onBack ? (
          <TouchableOpacity
            className="h-9 w-9 items-center justify-center rounded-xl border border-sky-200 bg-sky-50"
            onPress={onBack}
            activeOpacity={0.7}>
            <Text className="text-xl font-bold text-sky-600">‹</Text>
          </TouchableOpacity>
        ) : null}

        {/* Title block */}
        <View className="flex-1">
          {subtitle ? (
            <Text className="text-[10px] font-bold uppercase tracking-widest text-sky-500">
              {subtitle}
            </Text>
          ) : null}
          <Text className="text-xl font-black text-slate-800">{title}</Text>
        </View>

        {/* Step dots */}
        {currentStep !== undefined ? (
          <View className="flex-row gap-1.5">
            {Array.from({ length: totalSteps }).map((_, i) => (
              <View
                key={i}
                className={`h-2 w-2 rounded-full ${
                  i < currentStep ? 'bg-sky-500' : 'bg-sky-100'
                }`}
              />
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
};

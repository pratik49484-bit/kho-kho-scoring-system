// ─── src/components/ChipSelector.tsx ─────────────────────────────────────────
// Horizontal scrollable chip picker — Age Group, Timing, Gender, etc.
// ─────────────────────────────────────────────────────────────────────────────

import React from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';

interface ChipSelectorProps {
  label: string;
  options: string[];
  selected: string;
  onSelect: (value: string) => void;
  error?: string;
}

export const ChipSelector: React.FC<ChipSelectorProps> = ({
  label, options, selected, onSelect, error,
}) => (
  <View className="mb-1 w-full">
    <Text className="mb-1.5 text-[10px] font-bold uppercase tracking-[1.5px] text-sky-600">
      {label}
    </Text>
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View className="flex-row gap-2 pb-1">
        {options.map((opt) => {
          const isSelected = selected === opt;
          return (
            <TouchableOpacity
              key={opt}
              className={`rounded-xl border px-5 py-2.5 ${
                isSelected
                  ? 'border-sky-500 bg-sky-500'
                  : 'border-sky-200 bg-white'
              }`}
              onPress={() => onSelect(opt)}
              activeOpacity={0.75}>
              <Text
                className={`text-sm font-bold ${
                  isSelected ? 'text-white' : 'text-sky-600'
                }`}>
                {opt}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </ScrollView>
    {error ? <Text className="mt-1 text-xs text-red-500">{error}</Text> : null}
  </View>
);

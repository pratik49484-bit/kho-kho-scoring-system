// ─── src/components/AppInput.tsx ─────────────────────────────────────────────
// Labelled text input — white & sky-blue theme, shows error below.
// ─────────────────────────────────────────────────────────────────────────────

import React from 'react';
import { View, Text, TextInput, TextInputProps } from 'react-native';

interface AppInputProps extends TextInputProps {
  label: string;
  error?: string;
  hint?: string;
}

export const AppInput: React.FC<AppInputProps> = ({
  label,
  error,
  hint,
  value,
  ...rest
}) => {
  const borderClass = error
    ? 'border-red-400 bg-red-50'
    : value
      ? 'border-sky-400 bg-white'
      : 'border-slate-200 bg-white';

  return (
    <View className="mb-1 w-full">
      {/* Label */}
      <Text className="mb-1.5 text-[10px] font-bold uppercase tracking-[1.5px] text-sky-600">
        {label}
      </Text>

      {/* Input field */}
      <TextInput
        className={`
          w-full rounded-xl border px-4 py-3.5
          text-[15px] text-slate-800
          ${borderClass}
        `}
        value={value}
        placeholderTextColor="#94a3b8"
        autoCapitalize="words"
        returnKeyType="next"
        {...rest}
      />

      {/* Error or hint */}
      {error
        ? <Text className="mt-1 text-xs text-red-500">{error}</Text>
        : hint
          ? <Text className="mt-1 text-xs text-slate-400">{hint}</Text>
          : null
      }
    </View>
  );
};

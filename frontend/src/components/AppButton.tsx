// ─── src/components/AppButton.tsx ────────────────────────────────────────────
// Reusable button — white & light blue theme, 4 variants.
// ─────────────────────────────────────────────────────────────────────────────

import React from 'react';
import { TouchableOpacity, Text, ActivityIndicator, View } from 'react-native';

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost';

interface AppButtonProps {
  title: string;
  onPress: () => void;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
  icon?: string;
}

export const AppButton: React.FC<AppButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  loading  = false,
  disabled = false,
  icon,
}) => {
  const isDisabled = disabled || loading;

  const containerClass: Record<Variant, string> = {
    primary:   'bg-sky-500 border-sky-500',
    secondary: 'bg-sky-100 border-sky-200',
    outline:   'bg-white border-sky-300',
    ghost:     'bg-transparent border-transparent',
  };

  const textClass: Record<Variant, string> = {
    primary:   'text-white font-bold',
    secondary: 'text-sky-700 font-semibold',
    outline:   'text-sky-600 font-semibold',
    ghost:     'text-sky-500 font-medium',
  };

  const spinnerColor: Record<Variant, string> = {
    primary:   '#ffffff',
    secondary: '#0369a1',
    outline:   '#0369a1',
    ghost:     '#0ea5e9',
  };

  return (
    <TouchableOpacity
      className={`
        w-full flex-row items-center justify-center gap-2
        rounded-2xl border px-5 py-4
        ${containerClass[variant]}
        ${isDisabled ? 'opacity-50' : ''}
      `}
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.8}>

      {loading
        ? <ActivityIndicator size="small" color={spinnerColor[variant]} />
        : icon
          ? <Text className="text-base">{icon}</Text>
          : null
      }

      <Text className={`text-[15px] ${textClass[variant]}`}>
        {title}
      </Text>
    </TouchableOpacity>
  );
};

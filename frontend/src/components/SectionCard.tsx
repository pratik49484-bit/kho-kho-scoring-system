// ─── src/components/SectionCard.tsx ──────────────────────────────────────────
// White card section with optional Edit button — used on ConfirmationScreen.
// Also exports DataRow for label-value display.
// ─────────────────────────────────────────────────────────────────────────────

import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';

// ── SectionCard ───────────────────────────────────────────────────────────────
interface SectionCardProps {
  title: string;
  children: React.ReactNode;
  onEdit?: () => void;
}

export const SectionCard: React.FC<SectionCardProps> = ({
  title, children, onEdit,
}) => (
  <View className="mb-4 overflow-hidden rounded-2xl border border-sky-100 bg-white shadow-sm">
    {/* Card header */}
    <View className="flex-row items-center justify-between border-b border-sky-50 bg-sky-50 px-4 py-3">
      <Text className="text-[10px] font-bold uppercase tracking-widest text-sky-600">
        {title}
      </Text>
      {onEdit ? (
        <TouchableOpacity
          className="flex-row items-center gap-1 rounded-lg border border-sky-200 bg-white px-3 py-1"
          onPress={onEdit}
          activeOpacity={0.75}>
          <Text className="text-[11px] font-semibold text-sky-600">✏️ Edit</Text>
        </TouchableOpacity>
      ) : null}
    </View>

    {/* Card body */}
    <View className="px-4 py-1">{children}</View>
  </View>
);

// ── DataRow ───────────────────────────────────────────────────────────────────
interface DataRowProps {
  label: string;
  value: string;
  highlight?: boolean;
}

export const DataRow: React.FC<DataRowProps> = ({ label, value, highlight }) => (
  <View className="flex-row items-start justify-between border-b border-slate-50 py-2.5">
    <Text className="flex-1 text-sm text-slate-400">{label}</Text>
    <Text
      className={`max-w-[55%] text-right text-sm font-semibold ${
        highlight ? 'text-sky-600' : 'text-slate-700'
      }`}>
      {value || '—'}
    </Text>
  </View>
);

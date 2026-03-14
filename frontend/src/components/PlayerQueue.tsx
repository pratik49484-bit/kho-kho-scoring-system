// src/components/PlayerQueue.tsx
// EXACT UI from screenshot — unique keys fixed using item.id (not array index)

import React from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';

interface QueueItem {
  id: string;   // ← stable unique ID from useScorerState
  jersey: string;
  outTime: number;
  batchIdx: number;
  cycleNum: number;
  wicket: { type: string; attackerJersey: string } | null;
}

interface QueueRowData {
  rowKey: string;   // ← unique key for React .map() on rows
  batchIdx: number;
  cycleNum: number;
  items: QueueItem[];
  allFilled: boolean;
}

interface PlayerQueueProps {
  rows: QueueRowData[];
  fmt: (s: number) => string;
  onPlayerPress: (id: string) => void;    // pass item.id — not array index
  onSubmitRow: (rowKey: string) => void;
}

function PlayerBox({
  item, fmt, onPress,
}: {
  item: QueueItem | null;
  fmt: (s: number) => string;
  onPress: () => void;
}) {
  const hasWicket = !!item?.wicket;
  return (
    <TouchableOpacity
      onPress={onPress}
      className={`flex h-20 w-20 items-center justify-center rounded border-2 ${hasWicket ? 'border-red-500 bg-red-50' : 'border-gray-500 bg-white'
        }`}
    >
      <Text className="text-lg font-bold text-black">
        {item ? item.jersey : '00'}
      </Text>
      <View className="h-4">
        <Text className="font-mono" style={{ fontSize: 10 }}>
          {item ? fmt(item.outTime) : '00:00'}
        </Text>
      </View>
      {hasWicket && (
        <Text style={{ fontSize: 8 }} className="font-bold text-red-500">
          {item!.wicket!.type}
        </Text>
      )}
    </TouchableOpacity>
  );
}

function QueueRow({
  row, fmt, onPlayerPress, onSubmit,
}: {
  row: QueueRowData;
  fmt: (s: number) => string;
  onPlayerPress: (id: string) => void;
  onSubmit: () => void;
}) {
  // Pad to 3 slots — use null for empty slots
  const slots: (QueueItem | null)[] = [
    row.items[0] ?? null,
    row.items[1] ?? null,
    row.items[2] ?? null,
  ];

  return (
    <View className="my-2 flex w-full flex-row items-center justify-center gap-2 rounded-xl bg-[#D9D9D9] px-2 py-4">
      {slots.map((item, i) => (
        // ✅ Fix: use item.id for filled slots, fallback to slot index for empty
        <PlayerBox
          key={item ? item.id : `empty_${row.rowKey}_${i}`}
          item={item}
          fmt={fmt}
          onPress={() => item && onPlayerPress(item.id)}
        />
      ))}

    </View>
  );
}

function PlayerQueue({ rows, fmt, onPlayerPress, onSubmitRow }: PlayerQueueProps) {
  return (
    <View className="h-1/6 w-full px-10">
      <Text className="mb-2 text-base font-semibold">Player Queue</Text>
      <ScrollView showsVerticalScrollIndicator={false}>
        {rows.length === 0 ? (
          // Empty placeholder — exact original screenshot look
          <View className="my-2 flex w-full flex-row items-center justify-center gap-2 rounded-xl bg-[#D9D9D9] px-2 py-4">
            {[0, 1, 2].map(i => (
              <View key={`placeholder_${i}`} className="flex h-20 w-20 items-center justify-center rounded border-2 border-gray-500">
                <Text className="text-lg font-bold">00</Text>
                <Text className="font-mono" style={{ fontSize: 10 }}>00:00</Text>
              </View>
            ))}
            <View className="w-15 flex h-20 items-center justify-center">
              <TouchableOpacity disabled className="rounded-sm bg-gray-300 px-1 py-1">
                <Text className="text-xs font-medium text-white">SUBMIT</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          rows.map(row => (
            // ✅ Fix: use row.rowKey — unique per batch+cycle combination
            <QueueRow
              key={row.rowKey}
              row={row}
              fmt={fmt}
              onPlayerPress={onPlayerPress}
              onSubmit={() => onSubmitRow(row.rowKey)}
            />
          ))
        )}
      </ScrollView>
    </View>
  );
}

export default PlayerQueue;

// src/components/ActiveDefenser.tsx
// ✅ Warning badge (⚠️) shown on players who received a warning this turn
// ✅ Green = active chase target, Red = out, Gray = idle
// ✅ Improved alignment and tap targets

import React from 'react';
import { View, Text, Pressable } from 'react-native';

interface Player {
  jersey:   string;
  isOut:    boolean;
  outTime:  number | null;
  elapsed:  number;
  isActive: boolean;
}

interface ActiveDefenserProps {
  players:         (Player | null)[];   // always length 3
  activeSlotIdx:   number;
  isRunning:       boolean;
  fmt:             (secs: number) => string;
  onTap:           (slotIdx: number) => void;
  warningsByJersey?: Set<string>;       // jerseys with warnings this turn
}

function ActiveDefenser({
  players, activeSlotIdx, isRunning, fmt, onTap,
  warningsByJersey = new Set(),
}: ActiveDefenserProps) {

  const getCardStyle = (player: Player | null) => {
    if (!player)         return 'border-gray-300 bg-gray-50';
    if (player.isOut)    return 'border-red-400 bg-red-50 opacity-70';
    if (player.isActive) return 'border-green-500 bg-green-50';
    return 'border-gray-300 bg-white';
  };

  const getJerseyText = (player: Player | null) => {
    if (!player) return '—';
    return player.isOut ? `-${player.jersey}` : player.jersey;
  };

  const getTimeText = (player: Player | null) => {
    if (!player) return '00:00';
    if (player.isOut && player.outTime !== null) return fmt(player.outTime);
    return fmt(player.elapsed);
  };

  return (
    <View className="w-full py-2">
      <Text className="mb-2 text-xs font-semibold uppercase tracking-widest text-gray-400">
        Active Defense
      </Text>
      <View className="flex-row items-center justify-evenly">
        {[0, 1, 2].map(index => {
          const player = players?.[index] ?? null;
          const hasWarning = player ? warningsByJersey.has(player.jersey) : false;

          return (
            <Pressable
              key={index}
              onPress={() => onTap(index)}
              className={`relative flex h-20 w-20 flex-col items-center justify-center rounded-full border-2 ${getCardStyle(player)}`}
            >
              {/* Warning badge — top-right corner */}
              {hasWarning && (
                <View
                  className="absolute -right-1 -top-1 h-5 w-5 items-center justify-center rounded-full bg-amber-400"
                  style={{ elevation: 2 }}
                >
                  <Text style={{ fontSize: 10 }}>⚠️</Text>
                </View>
              )}

              <Text className="text-base font-black text-gray-900">
                {getJerseyText(player)}
              </Text>
              <Text style={{ fontSize: 10 }} className="mt-0.5 font-mono text-gray-500">
                {getTimeText(player)}
              </Text>

              {/* OUT label */}
              {player?.isOut && (
                <View className="mt-0.5 rounded-sm bg-red-400 px-1.5">
                  <Text style={{ fontSize: 7 }} className="font-black text-white">OUT</Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default ActiveDefenser;

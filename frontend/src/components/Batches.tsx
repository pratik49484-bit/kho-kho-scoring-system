// src/components/Batches.tsx
// EXACT UI from screenshot — only logic wired in, no design changes

import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';

interface Player {
  jersey:  string;
  isOut:   boolean;
  outTime: number | null;
  elapsed: number;
}

interface BatchesProps {
  value:        number;                    // 1, 2, 3
  players:      (Player | null)[];         // length 3
  isActive:     boolean;                   // this batch is the current active batch
  onAddDef:     () => void;               // open Add Defender modal for this batch
}

function Batches({ value, players, isActive, onAddDef }: BatchesProps) {

  const getSlotStyle = (player: Player | null) => {
    if (!player) return 'bg-[#E1E1E1]';
    if (player.isOut) return 'bg-red-200';
    return 'bg-green-100';
  };

  const getSlotText = (player: Player | null) => {
    if (!player) return 'NULL';
    return player.jersey;
  };

  return (
    <View className={`flex h-[14vh] w-full flex-col justify-evenly p-1 ${isActive ? 'border-l-4 border-sky-500' : ''}`}>
      {/* Header */}
      <View className="flex h-6 w-full flex-row items-center justify-between px-2">
        <Text style={{ fontSize: 12 }}>
          Batch {value} {isActive ? '▶' : ''}
        </Text>
        <TouchableOpacity onPress={onAddDef}>
          <Text className="text-[#425AE4]" style={{ fontSize: 12 }}>(ADD DEF)</Text>
        </TouchableOpacity>
      </View>

      {/* Player slots */}
      <View className="flex h-4/6 w-full flex-row justify-evenly gap-3 px-7 py-1">
        {[0, 1, 2].map((index) => {
          const player = players?.[index] ?? null;
          return (
            <View
              key={`batch-${value}-${index}`}
              className={`flex flex-1 items-center justify-center rounded-2xl ${getSlotStyle(player)}`}
            >
              <Text style={{ fontSize: 12 }} className={player?.isOut ? 'text-red-600 font-bold' : ''}>
                {getSlotText(player)}
              </Text>
              {player?.isOut && player.outTime !== null && (
                <Text style={{ fontSize: 9 }} className="text-red-500">OUT</Text>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
}

export default Batches;

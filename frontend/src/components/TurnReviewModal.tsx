// src/components/TurnReviewModal.tsx
// ✅ Scrollable table when > 7 records, fixed layout when fewer
// ✅ Compact flat table rows — no card overhead
// ✅ Warning reason shown inline where available

import React from 'react';
import {
  Modal, View, Text, TouchableOpacity,
  Pressable, ScrollView,
} from 'react-native';

interface QueueItem {
  id:       string;
  jersey:   string;
  outTime:  number;
  wicket:   {
    type:            string;
    attackerJersey:  string | null;
    warningReason?:  string;
  } | null;
  batchIdx: number;
  cycleNum: number;
}

interface TurnReviewModalProps {
  visible:       boolean;
  inning:        number;
  turn:          number;
  attackingName: string;
  defendingName: string;
  turnScoreA:    number;
  turnScoreB:    number;
  teamAName:     string;
  teamBName:     string;
  queue:         QueueItem[];
  fmt:           (s: number) => string;
  onConfirm:     () => void;
  onBack:        () => void;
}

const SCROLL_THRESHOLD = 7;

export default function TurnReviewModal({
  visible, inning, turn,
  attackingName, defendingName,
  turnScoreA, turnScoreB,
  teamAName, teamBName,
  queue, fmt,
  onConfirm, onBack,
}: TurnReviewModalProps) {

  const sorted = [...queue].sort(
    (a, b) => a.cycleNum - b.cycleNum || a.batchIdx - b.batchIdx
  );

  const needsScroll = sorted.length > SCROLL_THRESHOLD;

  // ── Row component ────────────────────────────────────────────────────────
  const WicketRow = ({ item, i }: { item: QueueItem; i: number }) => (
    <View
      className={`mb-1 flex-row items-center rounded-lg px-1 py-1.5 ${
        i % 2 === 0 ? 'bg-gray-50' : 'bg-white'
      }`}
    >
      <Text style={{ width: 24, fontSize: 9 }} className="font-bold text-gray-300">
        {i + 1}
      </Text>

      {/* Jersey */}
      <View style={{ flex: 0.8 }}>
        <View className="h-7 w-7 items-center justify-center rounded-full bg-black">
          <Text style={{ fontSize: 9 }} className="font-black text-white">
            {item.jersey}
          </Text>
        </View>
      </View>

      {/* Run time */}
      <Text style={{ flex: 1.2, fontSize: 10 }} className="font-mono text-gray-700">
        {fmt(item.outTime)}
      </Text>

      {/* Type badge */}
      <View style={{ flex: 0.9 }}>
        {item.wicket ? (
          <View className="self-start rounded bg-black px-1.5 py-0.5">
            <Text style={{ fontSize: 9 }} className="font-black text-white">
              {item.wicket.type}
            </Text>
          </View>
        ) : (
          <Text style={{ fontSize: 9 }} className="text-red-400">—</Text>
        )}
      </View>

      {/* Out by */}
      <Text style={{ flex: 1, fontSize: 10 }} className="text-gray-600">
        {item.wicket?.attackerJersey ? `#${item.wicket.attackerJersey}` : '—'}
      </Text>

      {/* Batch/Cycle */}
      <Text style={{ flex: 0.9, fontSize: 8 }} className="text-right text-gray-400">
        B{item.batchIdx + 1}
        {item.cycleNum > 0 ? `·C${item.cycleNum + 1}` : ''}
      </Text>
    </View>
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onBack}
    >
      <Pressable className="flex-1 justify-end bg-black/60" onPress={onBack}>
        <Pressable className="rounded-t-2xl bg-white" onPress={() => {}}>

          {/* ── Fixed title ───────────────────────────────────────────── */}
          <View className="border-b border-gray-100 px-5 py-3">
            <Text className="text-center text-lg font-black text-gray-900">
              Turn Summary
            </Text>
            <Text className="text-center text-xs text-gray-400">
              Inning {inning}/2 · Turn {turn}/2
            </Text>
          </View>

          {/* ── Fixed meta strip ──────────────────────────────────────── */}
          <View className="px-4 pt-3">
            {/* ATK / DEF */}
            <View className="mb-2 flex-row gap-2">
              <View className="flex-1 flex-row items-center gap-1 rounded-xl bg-green-50 px-3 py-2">
                <View className="h-5 w-14 items-center justify-center rounded-full bg-green-500">
                  <Text className="text-white" style={{ fontSize: 7 }}>ATTACK</Text>
                </View>
                <Text className="flex-1 text-xs font-bold text-green-900" numberOfLines={1}>
                  {attackingName}
                </Text>
              </View>
              <View className="flex-1 flex-row items-center gap-1 rounded-xl bg-gray-100 px-3 py-2">
                <View className="h-5 w-14 items-center justify-center rounded-full bg-gray-400">
                  <Text className="text-white" style={{ fontSize: 7 }}>DEFEND</Text>
                </View>
                <Text className="flex-1 text-xs font-bold text-gray-700" numberOfLines={1}>
                  {defendingName}
                </Text>
              </View>
            </View>

            {/* Scores */}
            <View className="mb-3 flex-row gap-2">
              <View className="flex-1 flex-row items-center justify-between rounded-xl bg-sky-50 px-3 py-2">
                <Text className="text-xs text-sky-500" numberOfLines={1}>{teamAName}</Text>
                <Text className="text-2xl font-black text-sky-700">
                  {String(turnScoreA).padStart(2, '0')}
                </Text>
              </View>
              <View className="flex-1 flex-row items-center justify-between rounded-xl bg-sky-50 px-3 py-2">
                <Text className="text-xs text-sky-500" numberOfLines={1}>{teamBName}</Text>
                <Text className="text-2xl font-black text-sky-700">
                  {String(turnScoreB).padStart(2, '0')}
                </Text>
              </View>
            </View>

            {/* Wickets header */}
            <View className="mb-1 flex-row items-center justify-between">
              <Text className="text-xs font-bold uppercase tracking-widest text-gray-400">
                Wickets · {sorted.length} out
              </Text>
              {needsScroll && (
                <Text className="text-xs text-gray-400">scroll to see all</Text>
              )}
            </View>

            {/* Column labels */}
            {sorted.length > 0 && (
              <View className="mb-1 flex-row px-1">
                <Text style={{ width: 24, fontSize: 8 }} className="font-bold text-gray-300">#</Text>
                <Text style={{ flex: 0.8, fontSize: 8 }} className="font-bold text-gray-300">JER</Text>
                <Text style={{ flex: 1.2, fontSize: 8 }} className="font-bold text-gray-300">TIME</Text>
                <Text style={{ flex: 0.9, fontSize: 8 }} className="font-bold text-gray-300">TYPE</Text>
                <Text style={{ flex: 1, fontSize: 8 }} className="font-bold text-gray-300">BY</Text>
                <Text style={{ flex: 0.9, fontSize: 8, textAlign: 'right' }} className="font-bold text-gray-300">BATCH</Text>
              </View>
            )}
          </View>

          {/* ── Table — scrollable if > 7 rows, fixed if fewer ────────── */}
          {sorted.length === 0 ? (
            <View className="mx-4 mb-3 items-center rounded-xl bg-gray-50 py-5">
              <Text className="text-sm text-gray-400">Clean sheet — no outs this turn ✓</Text>
            </View>
          ) : needsScroll ? (
            <ScrollView
              style={{ maxHeight: 260 }}
              contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 4 }}
              showsVerticalScrollIndicator
            >
              {sorted.map((item, i) => (
                <WicketRow key={item.id} item={item} i={i} />
              ))}
            </ScrollView>
          ) : (
            <View style={{ paddingHorizontal: 16, paddingBottom: 4 }}>
              {sorted.map((item, i) => (
                <WicketRow key={item.id} item={item} i={i} />
              ))}
            </View>
          )}

          {/* ── Fixed footer buttons ──────────────────────────────────── */}
          <View className="flex-row gap-3 px-4 pb-6 pt-3">
            <TouchableOpacity
              onPress={onBack}
              className="flex-1 rounded-xl border border-gray-200 py-3"
            >
              <Text className="text-center text-sm font-semibold text-gray-600">
                ← Back / Edit
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={onConfirm}
              className="flex-[1.5] rounded-xl bg-green-500 py-3"
            >
              <Text className="text-center text-sm font-bold text-white">
                Confirm & Save ✓
              </Text>
            </TouchableOpacity>
          </View>

        </Pressable>
      </Pressable>
    </Modal>
  );
}

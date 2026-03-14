// src/components/AddDefenserModal.tsx
// Fix #2: viewOnly mode when batch already locked during a running match.
//   • viewOnly=true  → players shown but not selectable, X close button, no Confirm
//   • viewOnly=false → normal pick-3 flow

import React from 'react';
import {
  View, Text, Pressable, ScrollView, Modal,
  TouchableOpacity,
} from 'react-native';

interface Player {
  id:          number;
  name:        string;
  isSubstitute:boolean;
}

interface AddDefenserModalProps {
  visible:       boolean;
  batchIdx:      number | null;
  players:       Player[];
  pickedJerseys: string[];
  usedJerseys:   string[];
  viewOnly?:     boolean;   // true = batch locked, show-only
  onToggle:      (jersey: string) => void;
  onConfirm:     () => void;
  onClose:       () => void;
}

function AddDefenserModal({
  visible, batchIdx, players, pickedJerseys,
  usedJerseys, viewOnly = false, onToggle, onConfirm, onClose,
}: AddDefenserModalProps) {

  const mainPlayers = players.filter(p => !p.isSubstitute);
  const subPlayers  = players.filter(p =>  p.isSubstitute);
  const jersey      = (p: Player) => String(p.id).padStart(2, '0');
  const isSelected  = (p: Player) => pickedJerseys.includes(jersey(p));
  const isUsed      = (p: Player) => !isSelected(p) && usedJerseys.includes(jersey(p));
  const isDisabled  = (p: Player) =>
    viewOnly || isUsed(p) || (!isSelected(p) && pickedJerseys.length >= 3);

  const PlayerTile = ({ p }: { p: Player }) => {
    const sel      = isSelected(p);
    const disabled = isDisabled(p);
    return (
      <Pressable
        onPress={() => !disabled && onToggle(jersey(p))}
        className={`m-1 h-16 w-16 items-center justify-center rounded-2xl ${
          sel
            ? viewOnly ? 'bg-sky-200' : 'bg-[#b0c4d8]'
            : disabled ? 'bg-[#E1E1E1] opacity-40' : 'bg-white'
        }`}
        style={{ elevation: sel && !viewOnly ? 0 : 2 }}
      >
        <Text className={`text-xl font-bold ${sel ? 'text-gray-700' : 'text-black'}`}>
          {p.id}
        </Text>
        {sel && viewOnly && (
          <Text style={{ fontSize: 7 }} className="font-bold text-sky-600">LOCKED</Text>
        )}
      </Pressable>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-white">

        {/* ── Header ──────────────────────────────────────────────────────── */}
        <View className="items-center border-b border-gray-200 py-5">
          <Text className="text-2xl font-black text-gray-900">
            {viewOnly ? 'Batch Details' : 'Add Defenser'}
          </Text>
          {viewOnly && (
            <Text className="mt-1 text-xs font-semibold text-orange-500">
              🔒 Batch locked — match in progress
            </Text>
          )}
          {/* X button — always shown */}
          <TouchableOpacity
            onPress={onClose}
            className="absolute right-4 top-4 h-9 w-9 items-center justify-center rounded-full bg-gray-100"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text className="text-lg font-bold text-gray-600">✕</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: 20, paddingBottom: 120 }}
          showsVerticalScrollIndicator={false}
        >
          <Text className="mb-4 text-center text-base font-bold text-gray-800">
            Batch {(batchIdx ?? 0) + 1}
            {viewOnly
              ? ` — ${pickedJerseys.length} players (locked)`
              : ' — Select 3 Players only'}
          </Text>

          {/* MAIN SQUAD */}
          <View className="mb-6 rounded-2xl bg-[#EBEBEB] p-4">
            <Text className="mb-2 text-xs font-bold uppercase tracking-widest text-gray-400">
              Main Squad
            </Text>
            <View className="flex-row flex-wrap">
              {mainPlayers.map(p => <PlayerTile key={p.id} p={p} />)}
            </View>
          </View>

          {/* SUBSTITUTE PLAYERS */}
          <Text className="mb-3 text-base font-bold text-gray-800">Substitute Players</Text>
          <View className="rounded-2xl bg-[#EBEBEB] p-4">
            <View className="flex-row flex-wrap">
              {subPlayers.map(p => <PlayerTile key={p.id} p={p} />)}
            </View>
          </View>
        </ScrollView>

        {/* ── Bottom buttons ───────────────────────────────────────────────── */}
        <View className="absolute bottom-0 left-0 right-0 flex-row gap-3 border-t border-gray-200 bg-white px-5 pb-8 pt-3">
          <TouchableOpacity
            onPress={onClose}
            className="flex-1 rounded-xl border border-gray-300 py-3"
          >
            <Text className="text-center font-semibold text-gray-600">
              {viewOnly ? '✕  Close' : 'Cancel'}
            </Text>
          </TouchableOpacity>

          {/* Confirm hidden in viewOnly */}
          {!viewOnly && (
            <TouchableOpacity
              onPress={onConfirm}
              disabled={pickedJerseys.length !== 3}
              className={`flex-1 rounded-xl py-3 ${
                pickedJerseys.length === 3 ? 'bg-sky-500' : 'bg-gray-200'
              }`}
            >
              <Text className={`text-center font-bold ${
                pickedJerseys.length === 3 ? 'text-white' : 'text-gray-400'
              }`}>
                Add Batch ({pickedJerseys.length}/3)
              </Text>
            </TouchableOpacity>
          )}
        </View>

      </View>
    </Modal>
  );
}

export default AddDefenserModal;

// src/components/WicketDetailModal.tsx
// ✅ Split Wicket / Warning sections
// ✅ Warning reason optional text input
// ✅ Attacker only shown for wicket types (not warnings)
// ✅ "Out By" shows attacking team players only (passed via attackerNumbers)
// ✅ ScrollView for tall modal content
// ✅ No duplicate scroll — body scrolls, header/save stay fixed

import React, { useState, useEffect } from 'react';
import {
  Modal, Pressable, Text, View, TouchableOpacity,
  ScrollView, TextInput, KeyboardAvoidingView, Platform,
} from 'react-native';
import { WICKET_TYPES } from '../hooks/useScorerState';

interface WicketModalState {
  open: boolean;
  qId: string | null;
  type: string | null;
  attacker: string | null;
  frozen: boolean;   // true = out details already saved (legacy field kept for compat)
  outFrozen: boolean;   // true = wicket/attacker fields locked; warning section still editable
}

interface WicketDetailModalProps {
  modal: WicketModalState;
  outPlayer: { jersey: string; outTime: number } | null;
  turnElapsed: number;
  attackerNumbers: string[];   // jerseys of attacking team players only
  fmt: (s: number) => string;
  onClose: () => void;
  onSave: (warningReason?: string) => void;
  onSetType: (t: string) => void;
  onSetAttacker: (a: string) => void;
  onEdit: () => void;
}

// Warning/card codes — no attacker needed, but optional reason field shown
const WARNING_SET = new Set(['W', 'Y', 'F']);

const WICKET_CODES = WICKET_TYPES.filter(w => !WARNING_SET.has(w.code));
const WARNING_CODES = WICKET_TYPES.filter(w => WARNING_SET.has(w.code));

// ── Reusable tiles ───────────────────────────────────────────────────────────
function TypeTile({
  code, label, selected, disabled, onPress,
}: {
  code: string; label: string;
  selected: boolean; disabled: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      style={{ width: '23%', marginBottom: 6 }}
      className={`items-center justify-center rounded-xl py-2 ${selected ? 'bg-black' : 'bg-gray-100'
        } ${disabled ? 'opacity-40' : ''}`}
      activeOpacity={0.75}
    >
      <Text
        className={`text-sm font-black ${selected ? 'text-white' : 'text-gray-800'}`}
        numberOfLines={1}
      >
        {code}
      </Text>
      <Text
        style={{ fontSize: 7 }}
        className={`text-center ${selected ? 'text-white/70' : 'text-gray-400'}`}
        numberOfLines={2}
      >
        {label.replace('\n', ' ')}
      </Text>
    </TouchableOpacity>
  );
}

function AttackerBubble({
  jersey, selected, disabled, onPress,
}: {
  jersey: string; selected: boolean; disabled: boolean; onPress: () => void;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      className={`m-1 h-11 w-11 items-center justify-center rounded-full ${selected ? 'bg-black' : 'bg-gray-100'
        } ${disabled ? 'opacity-40' : ''}`}
      activeOpacity={0.75}
    >
      <Text className={`text-xs font-bold ${selected ? 'text-white' : 'text-gray-700'}`}>
        {jersey}
      </Text>
    </TouchableOpacity>
  );
}

// ── Main modal ───────────────────────────────────────────────────────────────
export default function WicketDetailsModal({
  modal, outPlayer, turnElapsed, attackerNumbers,
  fmt, onClose, onSave, onSetType, onSetAttacker, onEdit,
}: WicketDetailModalProps) {

  // ✅ FIX: Split frozen into two layers:
  //   outFrozen   → wicket type + attacker are locked (out already saved)
  //   warningEditable → warning section stays editable even after out is frozen
  //   If outFrozen is not set, fall back to legacy `frozen` for backward-compat.
  const outFrozen = modal.outFrozen ?? modal.frozen;
  const isWarning = modal.type ? WARNING_SET.has(modal.type) : false;
  const needsAtk = !!modal.type && !isWarning;
  const canSave = !!modal.type && (isWarning || !!modal.attacker);

  // When out is frozen and it's a warning type → warning reason is always editable.
  // When out is NOT frozen → everything is editable.
  const warningEditable = isWarning && !outFrozen ? true   // fresh warning entry
    : isWarning && outFrozen ? true   // adding warning after out saved
      : false;

  // Wicket tiles are locked only when outFrozen AND it's a wicket (not a warning)
  const wicketTilesLocked = outFrozen && !isWarning ? true : outFrozen && isWarning ? true : false;
  // Simpler: wicket tiles lock whenever outFrozen
  const tilesDisabled = outFrozen;

  // Local warning reason — reset when modal opens for a fresh entry,
  // but pre-fill if we're re-opening a frozen wicket that already has a warning.
  const [warningReason, setWarningReason] = useState('');
  useEffect(() => {
    if (modal.open) {
      // Pre-fill warning reason from the queue item if already saved
      // outPlayer prop doesn't carry wicket data, so we leave blank for fresh modal.
      setWarningReason('');
    }
  }, [modal.open, modal.qId]);

  const handleTypePress = (code: string) => {
    onSetType(code);
    onSetAttacker('');          // clear stale attacker
    setWarningReason('');       // clear stale reason
  };

  const handleSave = () => onSave(isWarning ? warningReason : undefined);

  return (
    <Modal
      visible={modal.open}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Pressable className="flex-1 justify-end bg-black/50" onPress={onClose}>
          <Pressable
            className="max-h-[88%] rounded-t-2xl bg-white"
            onPress={() => { }}
          >

            {/* ── Fixed header ──────────────────────────────────────────── */}
            <View className="flex-row items-center justify-between border-b border-gray-100 px-4 py-3">
              {/* Out player badge */}
              <View className="flex-row items-center gap-2">
                <View className="h-11 w-11 items-center justify-center rounded-full bg-black">
                  <Text className="text-sm font-black text-white">
                    {outPlayer?.jersey ?? '??'}
                  </Text>
                </View>
                <View>
                  <Text className="text-xs font-bold text-gray-800">Out Player</Text>
                  <Text className="text-xs text-gray-400">
                    Run: {outPlayer ? fmt(outPlayer.outTime) : '00:00'}
                    {'   '}Turn: {fmt(turnElapsed)}
                  </Text>
                </View>
              </View>

              {/* Edit / Close */}
              <View className="flex-row items-center gap-2">
                {outFrozen && (
                  <TouchableOpacity
                    onPress={onEdit}
                    className="rounded-lg border border-sky-400 px-3 py-1.5"
                  >
                    <Text className="text-xs font-semibold text-sky-600">Edit</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  onPress={onClose}
                  className="rounded-lg bg-gray-100 px-3 py-1.5"
                >
                  <Text className="text-xs font-semibold text-gray-600">✕ Close</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* ── Scrollable body ───────────────────────────────────────── */}
            <ScrollView
              contentContainerStyle={{ padding: 16, paddingBottom: 8 }}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >

              {/* WICKET section ────────────────────────────────────────── */}
              <Text className="mb-2 text-xs font-bold uppercase tracking-widest text-gray-400">
                Wicket
              </Text>
              <View className="mb-4 flex-row flex-wrap justify-between">
                {WICKET_CODES.map(w => (
                  <TypeTile
                    key={w.code}
                    code={w.code}
                    label={w.label}
                    selected={modal.type === w.code}
                    disabled={tilesDisabled}
                    onPress={() => handleTypePress(w.code)}
                  />
                ))}
              </View>

              {/* Divider */}
              <View className="mb-3 border-t border-dashed border-gray-200" />

              {/* WARNING section ───────────────────────────────────────── */}
              <Text className="mb-2 text-xs font-bold uppercase tracking-widest text-gray-400">
                Warning / Card
              </Text>
              <View className="mb-3 flex-row flex-wrap gap-2">
                {WARNING_CODES.map(w => (
                  <TypeTile
                    key={w.code}
                    code={w.code}
                    label={w.label}
                    selected={modal.type === w.code}
                    disabled={tilesDisabled}
                    onPress={() => handleTypePress(w.code)}
                  />
                ))}
              </View>

              {/* Warning reason — shown for W/Y/F; editable even when out is frozen */}
              {isWarning && warningEditable && (
                <View className="mb-3">
                  <Text className="mb-1 text-xs font-semibold text-amber-600">
                    Warning Reason (optional)
                  </Text>
                  <TextInput
                    value={warningReason}
                    onChangeText={setWarningReason}
                    placeholder="e.g. Improper entry, Foul play..."
                    placeholderTextColor="#94a3b8"
                    className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-gray-800"
                    maxLength={120}
                  />
                </View>
              )}
              {isWarning && !warningEditable && (
                <View className="mb-3 rounded-lg bg-amber-50 px-3 py-2">
                  <Text className="text-xs text-amber-700">
                    ℹ️  Warning/Card recorded — no attacker required
                  </Text>
                </View>
              )}

              {/* Divider before attacker */}
              {needsAtk && (
                <View className="mb-3 border-t border-dashed border-gray-200" />
              )}

              {/* OUT BY (ATTACKER) — hidden for warnings ───────────────── */}
              {needsAtk && (
                <>
                  <Text className="mb-2 text-xs font-bold uppercase tracking-widest text-gray-400">
                    Out By — Attacker
                  </Text>
                  {attackerNumbers.length === 0 ? (
                    <Text className="mb-3 text-xs text-gray-400">
                      No attacker data available
                    </Text>
                  ) : (
                    <View className="mb-3 flex-row flex-wrap">
                      {attackerNumbers.map(a => (
                        <AttackerBubble
                          key={a}
                          jersey={a}
                          selected={modal.attacker === a}
                          disabled={outFrozen}
                          onPress={() => onSetAttacker(a)}
                        />
                      ))}
                    </View>
                  )}
                </>
              )}

            </ScrollView>

            {/* ── Fixed save button ─────────────────────────────────────── */}
            {/* Show save button when:
                  • Out details not yet frozen (fresh entry)
                  • Out is frozen but user selected a warning type (adding warning after out)
                Note: Edit button in header handles unfreezing for full re-edit.
            */}
            {(!outFrozen || (outFrozen && isWarning)) && (
              <View className="border-t border-gray-100 px-4 pb-6 pt-3">
                <TouchableOpacity
                  onPress={handleSave}
                  disabled={!canSave}
                  className={`w-full rounded-xl py-3.5 ${canSave ? 'bg-green-500' : 'bg-gray-200'}`}
                  activeOpacity={0.85}
                >
                  <Text className={`text-center font-bold ${canSave ? 'text-white' : 'text-gray-400'}`}>
                    {outFrozen && isWarning ? 'Save Warning' : 'Save Wicket Details'}
                  </Text>
                </TouchableOpacity>
              </View>
            )}

          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

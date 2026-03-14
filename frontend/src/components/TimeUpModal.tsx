// src/components/TimeUpModal.tsx
// Gate shown on turn end. Blocks advance until all wicket details filled.
// "Fill Wicket Details" DISMISSES this modal so user can tap PlayerQueue.
// Modal reappears when user taps "Continue" from main screen (or auto-recheck).

import React from 'react';
import { Modal, View, Text, TouchableOpacity, Pressable } from 'react-native';

interface TimeUpModalProps {
  visible:            boolean;
  missingWicketCount: number;
  onDismissToFill:    () => void;  // dismiss TimeUp so user can fill wickets below
  onContinue:         () => void;  // attempt to open review — hook blocks if missing
}

export default function TimeUpModal({
  visible,
  missingWicketCount,
  onDismissToFill,
  onContinue,
}: TimeUpModalProps) {
  const isBlocked = missingWicketCount > 0;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={isBlocked ? onDismissToFill : onContinue}
    >
      <Pressable className="flex-1 items-center justify-center bg-black/60">
        <Pressable className="mx-6 w-full max-w-sm rounded-2xl bg-white p-6">

          <Text className="mb-4 text-center text-2xl font-black text-gray-900">
            ⏰ Time Up!
          </Text>

          {isBlocked ? (
            <>
              <View className="mb-4 rounded-xl bg-red-50 p-4">
                <Text className="text-center text-base font-semibold text-red-700">
                  Please fill all remaining wicket details before continuing.
                </Text>
                <Text className="mt-2 text-center text-sm text-red-500">
                  {missingWicketCount} player
                  {missingWicketCount > 1 ? 's' : ''} still need
                  {missingWicketCount === 1 ? 's' : ''} wicket details.
                </Text>
              </View>
              {/* Dismisses THIS modal so the PlayerQueue is tappable behind */}
              <TouchableOpacity
                onPress={onDismissToFill}
                className="rounded-xl bg-sky-500 py-3"
              >
                <Text className="text-center text-base font-bold text-white">
                  Fill Wicket Details
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <View className="mb-4 rounded-xl bg-green-50 p-4">
                <Text className="text-center text-base font-semibold text-green-700">
                  All wicket details are filled! ✓
                </Text>
                <Text className="mt-1 text-center text-sm text-green-600">
                  Review the turn data before moving on.
                </Text>
              </View>
              <TouchableOpacity
                onPress={onContinue}
                className="rounded-xl bg-green-500 py-3"
              >
                <Text className="text-center text-base font-bold text-white">
                  Review & Continue →
                </Text>
              </TouchableOpacity>
            </>
          )}

        </Pressable>
      </Pressable>
    </Modal>
  );
}

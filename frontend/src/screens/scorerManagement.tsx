// ─── src/screens/scorerManagement.tsx ────────────────────────────────────────
// Scorer screen — live match scoring + MatchResultModal.
//
// viewMode param behaviour:
//   'result'  → MatchResultModal opens immediately; all scoring controls are
//               hidden behind the modal so completed matches cannot be edited.
//   undefined → Normal scoring mode (new / resumed match).
// ─────────────────────────────────────────────────────────────────────────────

import React, { useCallback, useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, Pressable,
  Modal, TextInput, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RootStackParamList } from '../types/navigation.types';

import { useScorerState } from '../hooks/useScorerState';
import { useBackConfirmation } from '../hooks/useBackConfirmation';
import ActiveDefenser from '../components/ActiveDefenser';
import Batches from '../components/Batches';
import PlayerQueue from '../components/PlayerQueue';
import AddDefenserModal from '../components/AddDefenserModal';
import WicketDetailsModal from '../components/WicketDetailModal';
import TimeUpModal from '../components/TimeUpModal';
import TurnReviewModal from '../components/TurnReviewModal';
import MatchResultModal from '../components/MatchResultModal';

type Nav   = NativeStackNavigationProp<RootStackParamList, 'Scorer'>;
type Route = RouteProp<RootStackParamList, 'Scorer'>;

function ScorerManagement() {
  const navigation = useNavigation<Nav>();
  const { params } = useRoute<Route>();

  const match    = params?.match;
  const matchId  = match?.id;

  // viewMode is 'result' when navigating from a completed match card.
  // Read it once here so the rest of the component can reference `isResultView`.
  const isResultView = params?.viewMode === 'result';

  const s      = useScorerState(match, matchId);
  const insets = useSafeAreaInsets();

  // Show the result modal immediately if viewMode === 'result', or when the
  // scorer's own state reaches 'matchOver'.
  const [showResult, setShowResult] = useState(isResultView);

  // Navigate home safely (reset stack so back button doesn't return to scorer)
  const goHome = useCallback(() => {
    navigation.reset({
      index: 0,
      routes: [{ name: 'Home' }],
    });
  }, [navigation]);

  // Back confirmation — disabled in result view (nothing to save / mark incomplete)
  const {
    backModalVisible, backReason, backSaving,
    openBackModal, closeBackModal, setBackReason, confirmLeave,
  } = useBackConfirmation({
    matchId,
    onLeave: goHome,
    enabled: !isResultView && s.phase !== 'matchOver',
  });

  // ── Derived display values ────────────────────────────────────────────────
  const attackerJerseys: string[] = s.attackingPlayers
    .map((p: any) => String(p.id).padStart(2, '0'));

  const defendingPlayers = s.defendingPlayers ?? [];

  const wicketQueueItem: any = s.wicketModal.qId
    ? s.queue.find((q: any) => q.id === s.wicketModal.qId)
    : null;

  const atkScore = s.attackingTeam === 'A' ? s.scoreA : s.scoreB;
  const defScore = s.attackingTeam === 'A' ? s.scoreB : s.scoreA;
  const atkShort = s.attackingName?.slice(0, 3).toUpperCase() ?? 'ATK';
  const defShort = s.defendingName?.slice(0, 3).toUpperCase() ?? 'DEF';

  return (
    <View
      style={{ flex: 1, paddingTop: insets.top }}
      className="w-full flex-col items-center bg-white"
    >
      {/* ══════════════════════════════════════════════════════════════════
          HEADER
         ══════════════════════════════════════════════════════════════════ */}
      <View className="flex h-24 w-full flex-row">

        {/* ATTACK Team */}
        <View className="flex flex-1 flex-col rounded-l-[5px] border-r-[1px] bg-[#DFDCDC]">
          <View className="flex w-full flex-1 items-center justify-center">
            <Text className="text-2xl">{String(atkScore).padStart(2, '0')}</Text>
          </View>
          <View className="flex w-full flex-1 flex-row items-center justify-evenly">
            <Text>{atkShort}</Text>
            <View className="rounded-xl border-2 border-green-500 bg-green-50 px-2 py-1">
              <Text style={{ fontSize: 10 }}>ATK</Text>
            </View>
          </View>
        </View>

        {/* TIMER + Innings Info */}
        <View className="mx-5 flex flex-1 flex-col items-center justify-evenly">
          <View className="flex flex-col items-center gap-1">
            <Text className="text-xs font-bold text-gray-700/70">
              Inning {s.inning}/2 | Turn {s.turn}/2
            </Text>
            <Text className="text-xs text-gray-500">
              {match?.form?.matchTiming ?? '9:00'} Turn
            </Text>
          </View>

          <Text className={`text-2xl font-bold ${s.turnEnded ? 'text-red-500' : ''}`}>
            {s.fmt(s.elapsed)}
          </Text>

          <View className="flex w-full flex-row justify-center gap-1">
            {/* Scoring controls are hidden when viewing a completed result */}
            {!isResultView && (
              <>
                {s.isRunning ? (
                  <TouchableOpacity
                    onPress={s.pauseTimer}
                    className="rounded-sm bg-yellow-400 px-2 py-1"
                  >
                    <Text className="font-medium text-white" style={{ fontSize: 10 }}>PAUSE</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    onPress={s.startTimer}
                    disabled={s.turnEnded || s.phase === 'matchOver'}
                    className={`rounded-sm px-2 py-1 ${
                      s.turnEnded || s.phase === 'matchOver' ? 'bg-gray-300' : 'bg-blue-400'
                    }`}
                  >
                    <Text className="font-medium text-white" style={{ fontSize: 10 }}>START</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  onPress={s.resetTimer}
                  className="rounded-sm bg-blue-400 px-2 py-1"
                >
                  <Text className="font-medium text-white" style={{ fontSize: 10 }}>RESET</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={s.endTurn}
                  className="rounded-sm bg-gray-400 px-2 py-1"
                >
                  <Text className="font-medium text-white" style={{ fontSize: 10 }}>END</Text>
                </TouchableOpacity>

                {/* Back button — triggers confirmation modal */}
                <TouchableOpacity onPress={openBackModal} />
              </>
            )}

            {/* In result view, show a single "Back to Home" button in the header */}
            {isResultView && (
              <TouchableOpacity
                onPress={goHome}
                className="rounded-sm bg-sky-500 px-3 py-1"
              >
                <Text className="font-medium text-white" style={{ fontSize: 10 }}>← Home</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* DEFEND Team */}
        <View className="flex flex-1 flex-col rounded-r-[5px] border-l-[1px] bg-[#DFDCDC]">
          <View className="flex w-full flex-1 items-center justify-center">
            <Text className="text-2xl">{String(defScore).padStart(2, '0')}</Text>
          </View>
          <View className="flex w-full flex-1 flex-row items-center justify-evenly">
            <Text>{defShort}</Text>
            <View className="rounded-xl border-2 border-gray-300 bg-white px-2 py-1">
              <Text style={{ fontSize: 10 }}>DEF</Text>
            </View>
          </View>
        </View>

      </View>
      {/* ── End Header ── */}

      {/* FILLING PHASE BANNER — hidden in result view */}
      {!isResultView && s.phase === 'filling' && (
        <View className="w-full flex-row items-center justify-between bg-orange-50 px-4 py-2">
          <Text className="text-xs font-semibold text-orange-700">
            ⚠️  {s.missingWicketCount} wicket detail{s.missingWicketCount !== 1 ? 's' : ''} missing — tap players in queue
          </Text>
          <TouchableOpacity
            onPress={s.reopenTimeUp}
            className="rounded-lg bg-orange-500 px-3 py-1"
          >
            <Text className="text-xs font-bold text-white">Continue</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* DEFENSE SECTION */}
      <View className="mt-4 h-4/6 w-full">
        <View className="mx-10 flex h-10 items-center justify-center border-y-2 border-gray-400">
          <Text>{s.defendingName} (DEFENSE)</Text>
        </View>
        <View className="mx-10 my-3 border-b-[2px] border-gray-400">
          <ActiveDefenser
            players={s.batches[s.activeBatchIdx]}
            activeSlotIdx={s.activeSlotIdx}
            isRunning={s.isRunning}
            fmt={s.fmt}
            onTap={s.handleDefenderTap}
          />
        </View>
        <ScrollView className="mx-10 my-1" showsVerticalScrollIndicator={false}>
          {[0, 1, 2].map((bi) => (
            <Batches
              key={`batch_${bi}`}
              value={bi + 1}
              players={s.batches[bi]}
              isActive={s.activeBatchIdx === bi}
              onAddDef={() => s.openAddModal(bi)}
            />
          ))}
        </ScrollView>
      </View>

      {/* PLAYER QUEUE */}
      <PlayerQueue
        rows={s.queueRows()}
        fmt={s.fmt}
        onPlayerPress={s.openWicketModal}
        onSubmitRow={s.submitBatchRow}
      />

      {/* ── MODALS (hidden in result view — MatchResultModal overlays them) ── */}

      <AddDefenserModal
        visible={!isResultView && s.addModal.open}
        batchIdx={s.addModal.batchIdx}
        players={defendingPlayers}
        pickedJerseys={s.pickedJerseys}
        usedJerseys={s.usedJerseys}
        viewOnly={s.addModal.viewOnly}
        onToggle={s.togglePick}
        onConfirm={s.confirmBatch}
        onClose={s.closeAddModal}
      />

      <WicketDetailsModal
        modal={s.wicketModal}
        outPlayer={
          wicketQueueItem
            ? { jersey: wicketQueueItem.jersey, outTime: wicketQueueItem.outTime }
            : null
        }
        turnElapsed={s.elapsed}
        attackerNumbers={attackerJerseys}
        fmt={s.fmt}
        onClose={s.closeWicketModal}
        onSave={s.saveWicket}
        onSetType={s.setWType}
        onSetAttacker={s.setWAttacker}
        onEdit={s.enableWicketEdit}
      />

      <TimeUpModal
        visible={!isResultView && s.phase === 'timeUp'}
        missingWicketCount={s.missingWicketCount}
        onDismissToFill={s.dismissToFill}
        onContinue={s.requestReview}
      />

      <TurnReviewModal
        visible={!isResultView && s.reviewOpen}
        inning={s.inning}
        turn={s.turn}
        attackingName={s.attackingName}
        defendingName={s.defendingName}
        turnScoreA={s.turnScoreA}
        turnScoreB={s.turnScoreB}
        teamAName={s.teamAName}
        teamBName={s.teamBName}
        queue={s.queue}
        fmt={s.fmt}
        onConfirm={s.confirmTurnAndAdvance}
        onBack={s.closeReviewModal}
      />

      {/* ── MATCH RESULT MODAL ────────────────────────────────────────────── */}
      {/*
          Opens when:
            • The scorer reaches matchOver phase naturally (live match ends), OR
            • viewMode === 'result' (user tapped a completed match on Home screen)
          onGoHome resets the stack so pressing back on Home doesn't return here.
      */}
      <MatchResultModal
        visible={s.phase === 'matchOver' || showResult}
        result={s.finalResult}
        match={match}
        onGoHome={goHome}
      />

      {/* ── BACK / LEAVE MATCH CONFIRMATION MODAL ─────────────────────────── */}
      <Modal
        visible={backModalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeBackModal}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View className="flex-1 items-center justify-center bg-black/60 px-6">
            <View className="w-full rounded-2xl bg-white p-6">
              <Text className="mb-1 text-center text-xl font-black text-slate-900">
                ⚠️ Leave Match?
              </Text>
              <Text className="mb-4 text-center text-sm text-slate-500">
                Are you sure you want to leave this match?{'\n'}
                Match will be marked as{' '}
                <Text className="font-bold text-orange-500">Incomplete</Text>.
              </Text>

              <Text className="mb-2 text-xs font-semibold uppercase tracking-widest text-slate-400">
                Reason (optional)
              </Text>
              <TextInput
                className="mb-5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800"
                placeholder="e.g. Rain stopped play, Emergency..."
                placeholderTextColor="#94a3b8"
                value={backReason}
                onChangeText={setBackReason}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />

              <View className="flex-row gap-3">
                <TouchableOpacity
                  className="flex-1 items-center rounded-xl border border-slate-200 py-3"
                  onPress={closeBackModal}
                  disabled={backSaving}
                  activeOpacity={0.75}
                >
                  <Text className="font-semibold text-slate-600">Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  className={`flex-[1.5] items-center justify-center rounded-xl py-3 ${
                    backSaving ? 'bg-red-300' : 'bg-red-500'
                  }`}
                  onPress={confirmLeave}
                  disabled={backSaving}
                  activeOpacity={0.85}
                >
                  {backSaving ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Text className="font-bold text-white">Confirm & Leave</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ── NO BATCH ALERT ─────────────────────────────────────────────────── */}
      <Modal
        visible={s.noBatchAlert}
        transparent
        animationType="fade"
        onRequestClose={s.dismissNoBatchAlert}
      >
        <Pressable
          className="flex-1 items-center justify-center bg-black/60 px-8"
          onPress={s.dismissNoBatchAlert}
        >
          <View className="w-full rounded-2xl bg-white p-6">
            <Text className="mb-2 text-center text-4xl">🏏</Text>
            <Text className="mb-2 text-center text-xl font-black text-gray-900">
              Add a Batch First
            </Text>
            <Text className="mb-5 text-center text-sm text-gray-500">
              Batch not selected. Please select a batch{'\n'}
              before starting the timer.
            </Text>
            <TouchableOpacity
              onPress={s.dismissNoBatchAlert}
              className="rounded-xl bg-sky-500 py-3"
            >
              <Text className="text-center font-bold text-white">Got it</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>

    </View>
  );
}

export default ScorerManagement;

// ─── src/screens/ConfirmationScreen.tsx ───────────────────────────────────────
// Page 5 — Review all match data, edit any section, confirm + start match.
// On confirm: saves to AsyncStorage → syncs to backend API → shows popup.
// ─────────────────────────────────────────────────────────────────────────────

import React from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  Modal, ActivityIndicator,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RootStackParamList, Player } from '../types/navigation.types';
import { useConfirmation } from '../hooks/useConfirmation';
import { ScreenHeader } from '../components/ScreenHeader';
import { SectionCard, DataRow } from '../components/SectionCard';
import { AppButton } from '../components/AppButton';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Confirmation'>;
type Route = RouteProp<RootStackParamList, 'Confirmation'>;

// ── Inning / Turn selector chip ───────────────────────────────────────────────
const SelectChip = ({
  label, selected, onPress,
}: {
  label: string; selected: boolean; onPress: () => void;
}) => (
  <TouchableOpacity
    className={`flex-1 items-center rounded-xl border-2 py-3 ${selected ? 'border-sky-500 bg-sky-500' : 'border-slate-200 bg-white'
      }`}
    onPress={onPress}
    activeOpacity={0.75}>
    <Text className={`text-sm font-bold ${selected ? 'text-white' : 'text-slate-500'}`}>
      {label}
    </Text>
  </TouchableOpacity>
);

// ── ConfirmationScreen ────────────────────────────────────────────────────────
const ConfirmationScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { params } = useRoute<Route>();
  const matchId = params?.matchId ?? '';
  const resuming = params?.resuming ?? false;
  const insets = useSafeAreaInsets();

  const {
    match, loading, confirming, confirmed, error,
    showPopup, setShowPopup,
    startInning, setStartInning,
    startTurn, setStartTurn,
    handleConfirm,
    reloadMatch,
  } = useConfirmation(matchId, navigation, resuming) as any;

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-50">
        <ActivityIndicator size="large" color="#0ea5e9" />
      </View>
    );
  }

  if (!match) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-50 px-8">
        <Text className="text-center text-slate-500">Match not found.</Text>
        <TouchableOpacity className="mt-4" onPress={() => navigation.navigate('Home')}>
          <Text className="text-sm font-semibold text-sky-500">Go to Home</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const { form, toss, substitutes } = match;

  // ── Edit handlers ──────────────────────────────────────────────────────────
  const editForm = () => navigation.navigate('CreateMatch', { matchId, editMode: true });
  const editToss = () => navigation.navigate('Toss', { matchId, editMode: true });
  const editSubstitutes = () => navigation.navigate('SelectSubstitutes', { matchId, editMode: true });

  return (
    <View className="flex-1 bg-slate-50">
      <ScreenHeader
        title="Confirmation"
        subtitle="Step 5 of 5"
        onBack={() => navigation.goBack()}
        currentStep={5}
      />

      <ScrollView
        className="flex-1 px-5 pt-4"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 120 }}>

        {/* ── Match banner ────────────────────────────────────────────── */}
        <View className="mb-4 items-center rounded-2xl border border-sky-100 bg-sky-50 px-5 py-5">
          <Text className="mb-2 text-[10px] font-bold uppercase tracking-widest text-sky-500">
            Match Summary
          </Text>
          <View className="flex-row items-center justify-between self-stretch">
            <Text className="flex-1 text-center text-xl font-black text-slate-900">
              {form.teamA}
            </Text>
            <View className="mx-4 h-11 w-11 items-center justify-center rounded-full bg-sky-500">
              <Text className="text-[10px] font-black text-white">VS</Text>
            </View>
            <Text className="flex-1 text-center text-xl font-black text-slate-900">
              {form.teamB}
            </Text>
          </View>
          <Text className="mt-2 text-xs text-slate-400">
            {new Date(match.createdAt).toLocaleString()}
          </Text>
        </View>

        {/* ── Match details ────────────────────────────────────────────── */}
        <SectionCard title="📋 Match Details" onEdit={editForm}>
          <DataRow label="Team A" value={form.teamA} />
          <DataRow label="Team B" value={form.teamB} />
          <DataRow label="Age Group" value={form.ageGroup} />
          <DataRow label="Timing" value={form.matchTiming} />
          <DataRow label="Gender" value={form.gender} />
          <DataRow label="Venue" value={form.venue} />
        </SectionCard>

        {/* ── Toss result ──────────────────────────────────────────────── */}
        <SectionCard title="🪙 Toss Result" onEdit={editToss}>
          {toss ? (
            <>
              <DataRow label="Toss Won By" value={toss.tossWonBy} highlight />
              <DataRow label="Captain's Choice" value={toss.captainChoice} highlight />
              <DataRow label="Confirmed At" value={new Date(toss.confirmedAt).toLocaleString()} />
            </>
          ) : (
            <Text className="py-2 text-sm italic text-slate-400">
              Toss not yet recorded
            </Text>
          )}
        </SectionCard>

        {/* ── Substitutes ──────────────────────────────────────────────── */}
        <SectionCard title="👥 Substitutes" onEdit={editSubstitutes}>
          {substitutes ? (
            (['A', 'B'] as const).map((tab) => {
              const tName = tab === 'A' ? form.teamA : form.teamB;
              const players: Player[] = tab === 'A'
                ? substitutes.teamA
                : substitutes.teamB;

              return (
                <View key={tab} className="mb-3">
                  <Text className="mb-2 text-xs font-bold uppercase tracking-widest text-sky-600">
                    {tName}
                  </Text>
                  <View className="flex-row flex-wrap gap-1.5">
                    {players.map((p) => (
                      <View
                        key={p.id}
                        className={`flex-row items-center gap-1 rounded-lg border px-2 py-1 ${p.isSubstitute
                          ? 'border-sky-400 bg-sky-50'
                          : 'border-slate-200 bg-slate-50'
                          }`}>
                        <Text className="text-[11px] font-bold text-slate-400">
                          {p.id}.
                        </Text>
                        <Text
                          className={`text-[11px] font-medium ${p.isSubstitute ? 'text-slate-800' : 'text-slate-500'
                            }`}>
                          {p.name || '—'}
                        </Text>
                        {p.isSubstitute ? (
                          <View className="rounded bg-sky-500 px-1 py-0.5">
                            <Text className="text-[8px] font-black text-white">SUB</Text>
                          </View>
                        ) : null}
                      </View>
                    ))}
                  </View>
                </View>
              );
            })
          ) : (
            <Text className="py-2 text-sm italic text-slate-400">
              Substitutes not yet selected
            </Text>
          )}
        </SectionCard>

        {/* Error */}
        {error ? (
          <View className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
            <Text className="text-sm text-red-600">{error}</Text>
          </View>
        ) : null}

        {/* ── Confirm button ────────────────────────────────────────────── */}
        <AppButton
          title="✅ Confirm & Start Match"
          onPress={() => setShowPopup(true)}
          icon=""
        />
      </ScrollView>

      {/* ════════════════════════════════════════════════════════════════════
           START MATCH POPUP — Inning & Turn selector
         ════════════════════════════════════════════════════════════════════ */}
      <Modal
        visible={showPopup}
        transparent
        animationType="slide"
        onRequestClose={() => !confirming && setShowPopup(false)}>
        <View className="flex-1 justify-end bg-black/40">
          <View
            className="rounded-t-3xl border-t border-sky-100 bg-white px-6 pt-6"
            style={{ paddingBottom: insets.bottom + 16 }}>

            {confirmed ? (
              /* ── SUCCESS STATE ──────────────────────────────────────── */
              <View className="items-center pb-4 pt-2">
                <Text className="text-6xl">🏆</Text>
                <Text className="mt-3 text-2xl font-black text-slate-900">
                  Match Started!
                </Text>
                <Text className="mt-1 text-sm font-medium text-emerald-600">
                  Saved to AsyncStorage & Server ✓
                </Text>
                <View className="mt-2 flex-row gap-3 rounded-full border border-sky-200 bg-sky-50 px-5 py-2">
                  <Text className="text-sm font-bold text-sky-600">
                    Inning {startInning}
                  </Text>
                  <Text className="text-sm text-slate-400">·</Text>
                  <Text className="text-sm font-bold text-sky-600">
                    Turn {startTurn}
                  </Text>
                </View>
                <TouchableOpacity
                  className="mt-6 w-full items-center rounded-2xl bg-sky-500 py-4"
                  onPress={() => {
                    setShowPopup(false);
                    navigation.navigate('Home');
                  }}
                  activeOpacity={0.85}>
                  <Text className="text-base font-bold text-white">Go to Home</Text>
                </TouchableOpacity>
              </View>
            ) : (
              /* ── CONFIG STATE ───────────────────────────────────────── */
              <>
                <Text className="text-center text-[10px] font-bold uppercase tracking-widest text-sky-500">
                  Match Start Configuration
                </Text>
                <Text className="mt-1 text-center text-xl font-black text-slate-900">
                  Match Starting
                </Text>
                <Text className="mt-0.5 text-center text-sm text-slate-400">
                  {form.teamA}{' '}
                  <Text className="font-bold text-sky-500">vs</Text>{' '}
                  {form.teamB}
                </Text>

                <View className="mt-5 rounded-xl border border-sky-100 bg-sky-50 px-4 py-3">
                  <Text className="text-center text-sm font-bold text-sky-600">
                    Now Inning 1 Turn 1 is starting
                  </Text>
                </View>

                {/* Actions */}
                <View className="mt-6 flex-row gap-3">
                  <TouchableOpacity
                    className="flex-1 items-center rounded-2xl border border-slate-200 py-4"
                    onPress={() => setShowPopup(false)}
                    disabled={confirming}
                    activeOpacity={0.75}>
                    <Text className="font-semibold text-slate-500">Cancel</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    className={`flex-[2] items-center justify-center rounded-2xl py-4 ${confirming ? 'bg-sky-300' : 'bg-sky-500'
                      }`}
                    onPress={handleConfirm}
                    disabled={confirming}
                    activeOpacity={0.85}>
                    {confirming ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <Text className="text-base font-bold text-white">
                        🚀 Start Match
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default ConfirmationScreen;

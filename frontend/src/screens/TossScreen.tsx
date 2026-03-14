// ─── src/screens/TossScreen.tsx ───────────────────────────────────────────────
// Page 3 — Toss winner, captain's choice, confirmation time.
// ─────────────────────────────────────────────────────────────────────────────

import React from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, ActivityIndicator,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RootStackParamList } from '../types/navigation.types';
import { useToss } from '../hooks/useToss';
import { ScreenHeader } from '../components/ScreenHeader';
import { AppButton } from '../components/AppButton';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Toss'>;
type Route = RouteProp<RootStackParamList, 'Toss'>;

const TossScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { params } = useRoute<Route>();
  const matchId = params?.matchId;
  const editMode = params?.editMode;
  const insets = useSafeAreaInsets();

  const {
    match, tossWonBy, captainChoice, confirmedAt,
    errors, loading, saving,
    selectTossWinner, selectCaptainChoice, stampCurrentTime, submitToss,
  } = useToss(matchId) as any;

  const teamA = match?.form?.teamA ?? 'Team A';
  const teamB = match?.form?.teamB ?? 'Team B';

  const handleSubmit = async () => {
    const result = await submitToss();
    if (!result) return;
    if (editMode) navigation.navigate('Confirmation', { matchId });
    else navigation.navigate('SelectSubstitutes', { matchId });
  };

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-50">
        <ActivityIndicator size="large" color="#0ea5e9" />
      </View>
    );
  }

  // ── Toss option radio button ──────────────────────────────────────────────
  const TossOption = ({ team }: { team: string }) => {
    const sel = tossWonBy === team;
    return (
      <TouchableOpacity
        className={`mb-2.5 flex-row items-center gap-3 rounded-xl border-2 px-4 py-3.5 ${sel ? 'border-sky-500 bg-sky-50' : 'border-slate-200 bg-white'
          }`}
        onPress={() => selectTossWinner(team)}
        activeOpacity={0.75}>
        {/* Radio circle */}
        <View
          className={`h-5 w-5 items-center justify-center rounded-full border-2 ${sel ? 'border-sky-500' : 'border-slate-300'
            }`}>
          {sel ? <View className="h-2.5 w-2.5 rounded-full bg-sky-500" /> : null}
        </View>
        <Text className={`text-[15px] font-bold ${sel ? 'text-slate-900' : 'text-slate-400'}`}>
          {team}
        </Text>
        {sel && <Text className="ml-auto text-sky-500">✓</Text>}
      </TouchableOpacity>
    );
  };

  // ── Captain choice button ─────────────────────────────────────────────────
  const ChoiceBtn = ({ choice, icon }: { choice: string; icon: string }) => {
    const sel = captainChoice === choice;
    return (
      <TouchableOpacity
        className={`flex-1 items-center justify-center rounded-2xl border-2 py-5 ${sel ? 'border-sky-500 bg-sky-500' : 'border-slate-200 bg-white'
          }`}
        onPress={() => selectCaptainChoice(choice as any)}
        activeOpacity={0.75}>
        <Text className="text-3xl">{icon}</Text>
        <Text className={`mt-1.5 text-sm font-bold ${sel ? 'text-white' : 'text-slate-500'}`}>
          {choice}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <View className="flex-1 bg-slate-50">
      <ScreenHeader
        title="Toss Result"
        subtitle="Step 2 of 5"
        onBack={() => navigation.goBack()}
        currentStep={2}
      />

      <ScrollView
        className="flex-1 px-5 pt-5"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>

        {/* ── Match banner ───────────────────────────────────────────── */}
        <View className="mb-4 flex-row items-center justify-between rounded-2xl border border-sky-100 bg-sky-50 px-5 py-4">
          <Text className="flex-1 text-center text-lg font-black text-slate-800">
            {teamA}
          </Text>
          <View className="mx-3 h-10 w-10 items-center justify-center rounded-full bg-sky-500">
            <Text className="text-[10px] font-black text-white">VS</Text>
          </View>
          <Text className="flex-1 text-center text-lg font-black text-slate-800">
            {teamB}
          </Text>
        </View>

        {/* ── Toss won by ────────────────────────────────────────────── */}
        <View className="mb-4 rounded-2xl border border-sky-100 bg-white p-4 shadow-sm">
          <Text className="mb-3 text-[10px] font-bold uppercase tracking-widest text-sky-600">
            🪙 Toss Won By
          </Text>
          <TossOption team={teamA} />
          <TossOption team={teamB} />
          {errors.tossWonBy
            ? <Text className="mt-1 text-xs text-red-500">{errors.tossWonBy}</Text>
            : null}
        </View>

        {/* ── Captain's choice ───────────────────────────────────────── */}
        <View className="mb-4 rounded-2xl border border-sky-100 bg-white p-4 shadow-sm">
          <Text className="mb-1 text-[10px] font-bold uppercase tracking-widest text-sky-600">
            {"⚡ Captain's Choice"}
          </Text>
          <Text className="mb-3 text-sm text-slate-400">
            {tossWonBy
              ? `${tossWonBy} won — what did they choose?`
              : 'Select toss winner first'}
          </Text>
          <View className="flex-row gap-3">
            <ChoiceBtn choice="Attack" icon="🏃" />
            <ChoiceBtn choice="Defense" icon="🛡️" />
          </View>
          {errors.captainChoice
            ? <Text className="mt-2 text-xs text-red-500">{errors.captainChoice}</Text>
            : null}
        </View>

        {/* ── Toss time ──────────────────────────────────────────────── */}
        <View className="mb-4 rounded-2xl border border-sky-100 bg-white p-4 shadow-sm">
          <Text className="mb-2 text-[10px] font-bold uppercase tracking-widest text-sky-600">
            🕐 Toss Confirmed At
          </Text>
          <View className="mb-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
            <Text className="text-sm font-medium text-slate-700">
              {new Date(confirmedAt).toLocaleString()}
            </Text>
          </View>
          <TouchableOpacity
            className="items-center rounded-xl border border-sky-200 bg-sky-50 py-2.5"
            onPress={stampCurrentTime}
            activeOpacity={0.75}>
            <Text className="text-sm font-semibold text-sky-600">🔄 Stamp Current Time</Text>
          </TouchableOpacity>
        </View>

        {/* ── Actions ────────────────────────────────────────────────── */}
        <View className="gap-3">
          <AppButton
            title={editMode ? 'Save & Back to Review  →' : 'Continue to Substitutes  →'}
            onPress={handleSubmit}
            loading={saving}
          />
          <AppButton
            title="← Back"
            onPress={() => navigation.goBack()}
            variant="outline"
          />
        </View>
      </ScrollView>
    </View>
  );
};

export default TossScreen;

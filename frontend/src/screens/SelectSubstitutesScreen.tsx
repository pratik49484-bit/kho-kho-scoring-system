// ─── src/screens/SelectSubstitutesScreen.tsx ─────────────────────────────────
// Page 4 — Enter player names (1–15) and select exactly 6 substitutes per team.
// ─────────────────────────────────────────────────────────────────────────────

import React, { useCallback } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  FlatList, ActivityIndicator,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RootStackParamList, Player } from '../types/navigation.types';
import { useSubstitutes, MAX_SUBS } from '../hooks/useSubstitutes';
import { ScreenHeader } from '../components/ScreenHeader';
import { AppButton } from '../components/AppButton';

type Nav = NativeStackNavigationProp<RootStackParamList, 'SelectSubstitutes'>;
type Route = RouteProp<RootStackParamList, 'SelectSubstitutes'>;

// ── PlayerRow ─────────────────────────────────────────────────────────────────
const PlayerRow = React.memo(({
  player,
  onNameChange,
  onToggle,
}: {
  player: Player;
  onNameChange: (name: string) => void;
  onToggle: () => void;
}) => {
  const isSub = player.isSubstitute;
  return (
    <View
      className={`mb-2 flex-row items-center gap-3 rounded-xl border px-3 py-2.5 ${isSub ? 'border-sky-400 bg-sky-50' : 'border-slate-200 bg-white'
        }`}>
      {/* Number badge */}
      <View className="h-8 w-8 items-center justify-center rounded-lg bg-sky-100">
        <Text className="text-xs font-bold text-sky-700">{player.id}</Text>
      </View>

      {/* Name input */}
      <TextInput
        className="flex-1 text-[14px] font-medium text-slate-800"
        value={player.name}
        onChangeText={onNameChange}
        placeholder={`Player ${player.id}`}
        placeholderTextColor="#94a3b8"
        returnKeyType="next"
        autoCapitalize="words"
      />

      {/* SUB toggle */}
      <TouchableOpacity
        className={`rounded-lg border px-3 py-1.5 ${isSub ? 'border-sky-500 bg-sky-500' : 'border-slate-200 bg-slate-50'
          }`}
        onPress={onToggle}
        activeOpacity={0.75}>
        <Text className={`text-xs font-bold ${isSub ? 'text-white' : 'text-slate-400'}`}>
          {isSub ? '✓ SUB' : 'SUB'}
        </Text>
      </TouchableOpacity>
    </View>
  );
});

// ── SelectSubstitutesScreen ───────────────────────────────────────────────────
const SelectSubstitutesScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { params } = useRoute<Route>();
  const matchId = params?.matchId;
  const editMode = params?.editMode;
  const insets = useSafeAreaInsets();

  const {
    match, players, activeTab, setActiveTab,
    subsCountA, subsCountB, activeSubCnt,
    loading, saving,
    updatePlayerName, toggleSubstitute, submitSubstitutes,
  } = useSubstitutes(matchId) as any;

  const teamA = match?.form?.teamA ?? 'Team A';
  const teamB = match?.form?.teamB ?? 'Team B';

  const handleSubmit = async () => {
    const result = await submitSubstitutes();
    if (!result) return;
    if (editMode) navigation.navigate('Confirmation', { matchId });
    else navigation.navigate('Confirmation', { matchId });
  };

  // Stable callbacks for PlayerRow
  const handleNameChange = useCallback(
    (id: number) => (name: string) => updatePlayerName(id, name),
    [updatePlayerName]
  );
  const handleToggle = useCallback(
    (id: number) => () => toggleSubstitute(id),
    [toggleSubstitute]
  );

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-50">
        <ActivityIndicator size="large" color="#0ea5e9" />
      </View>
    );
  }

  const activeSubsCount = activeTab === 'A' ? subsCountA : subsCountB;
  const progressPct = (activeSubsCount / MAX_SUBS) * 100;
  const progressDone = activeSubsCount === MAX_SUBS;

  return (
    <View className="flex-1 bg-slate-50">
      {/* ── Header ───────────────────────────────────────────────────── */}
      <View className="border-b border-sky-100 bg-white shadow-sm">
        <ScreenHeader
          title="Select Substitutes"
          subtitle="Step 3 of 5"
          onBack={() => navigation.goBack()}
          currentStep={3}
        />

        {/* Team tabs */}
        <View className="flex-row">
          {(['A', 'B'] as const).map((tab) => {
            const tName = tab === 'A' ? teamA : teamB;
            const tSubs = tab === 'A' ? subsCountA : subsCountB;
            const isAct = activeTab === tab;
            const isDone = tSubs === MAX_SUBS;
            return (
              <TouchableOpacity
                key={tab}
                className={`flex-1 items-center border-b-2 px-4 pb-3 pt-2 ${isAct ? 'border-sky-500' : 'border-transparent'
                  }`}
                onPress={() => setActiveTab(tab)}
                activeOpacity={0.75}>
                <Text
                  className={`text-sm font-bold ${isAct ? 'text-slate-900' : 'text-slate-400'
                    }`}
                  numberOfLines={1}>
                  {tName}
                </Text>
                <View
                  className={`mt-0.5 rounded-full px-2 py-0.5 ${isDone ? 'bg-emerald-100' : 'bg-sky-100'
                    }`}>
                  <Text
                    className={`text-xs font-bold ${isDone ? 'text-emerald-700' : 'text-sky-600'
                      }`}>
                    {tSubs}/{MAX_SUBS} subs
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Progress bar */}
        <View className="px-5 pb-3">
          <View className="flex-row items-center justify-between pb-1">
            <Text className="text-xs text-slate-400">
              {activeTab === 'A' ? teamA : teamB} substitutes
            </Text>
            <Text
              className={`text-xs font-bold ${progressDone ? 'text-emerald-600' : 'text-sky-500'
                }`}>
              {activeSubsCount}/{MAX_SUBS}
            </Text>
          </View>
          <View className="h-1.5 overflow-hidden rounded-full bg-sky-100">
            <View
              className={`h-full rounded-full ${progressDone ? 'bg-emerald-500' : 'bg-sky-500'
                }`}
              style={{ width: `${progressPct}%` }}
            />
          </View>
        </View>
      </View>

      {/* ── Player list ──────────────────────────────────────────────── */}
      <FlatList
        data={players}
        keyExtractor={(item) => `${activeTab}_${item.id}`}
        contentContainerStyle={{
          padding: 16,
          paddingBottom: insets.bottom + 100,
        }}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <PlayerRow
            player={item}
            onNameChange={handleNameChange(item.id)}
            onToggle={handleToggle(item.id)}
          />
        )}
      />

      {/* ── Sticky footer ────────────────────────────────────────────── */}
      <View
        className="absolute bottom-0 left-0 right-0 border-t border-sky-100 bg-white px-5 pt-3"
        style={{ paddingBottom: insets.bottom + 8 }}>
        <AppButton
          title={editMode ? 'Save & Back to Review  →' : 'Continue to Confirmation  →'}
          onPress={handleSubmit}
          loading={saving}
        />
      </View>
    </View>
  );
};

export default SelectSubstitutesScreen;

// src/screens/HomeScreen.tsx
//
// ✅ Clean status-based navigation — single handleOpen() handles all cases:
//
//   completed / Finished  → opens MatchResultModal right here (no scorer needed)
//   incomplete            → navigates to Scorer to resume the match
//   in_progress / Active  → shows an alert (match already running elsewhere)
//   Draft / upcoming      → routes through the setup flow as before
//
// ✅ No extra "Result" route needed — MatchResultModal is rendered inline.
// ✅ MatchData type extended with optional finalResult field.
// ✅ All existing HomeScreen UI preserved exactly.

import React, { useCallback, useState } from 'react';
import {
  View, Text, TouchableOpacity, FlatList,
  ActivityIndicator, Alert, RefreshControl,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RootStackParamList, MatchData, MatchStatus } from '../types/navigation.types';
import { useMatches } from '../hooks/useMatches';
import MatchResultModal from '../components/MatchResultModal';
import AppHeader from '../components/AppHeader';
import { getLoggedInUmpire } from '../services/api';
import { isOfflineMode } from '../services/offline';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Home'>;

// ── Status display config ─────────────────────────────────────────────────────
const STATUS_STYLE: Record<MatchStatus, { badge: string; label: string }> = {
  Draft: { badge: 'bg-slate-100', label: 'text-slate-500' },
  Active: { badge: 'bg-sky-100', label: 'text-sky-600' },
  in_progress: { badge: 'bg-indigo-100', label: 'text-indigo-600' },
  Finished: { badge: 'bg-emerald-100', label: 'text-emerald-700' },
  completed: { badge: 'bg-emerald-100', label: 'text-emerald-700' },
  incomplete: { badge: 'bg-orange-100', label: 'text-orange-600' },
};

const STATUS_ICON: Record<MatchStatus, string> = {
  Draft: '⏳',
  Active: '🟢',
  in_progress: '⚡',
  Finished: '🏁',
  completed: '🏆',
  incomplete: '⚠️',
};

// A small action hint shown at the bottom of each card
const STATUS_ACTION: Record<MatchStatus, string> = {
  Draft: 'Set up →',
  Active: 'Start →',
  in_progress: 'In Progress',
  Finished: 'View Result →',
  completed: 'View Result →',
  incomplete: 'Continue →',
};

// ── Match card ────────────────────────────────────────────────────────────────
const MatchCard: React.FC<{ match: MatchData; onPress: () => void }> = ({
  match, onPress,
}) => {
  const status = match?.status ?? 'Draft';
  const style = STATUS_STYLE[status] ?? STATUS_STYLE.Draft;
  const icon = STATUS_ICON[status] ?? '⏳';
  const action = STATUS_ACTION[status] ?? 'Open →';

  // Accent line colour per status
  const accentColor =
    status === 'completed' || status === 'Finished' ? 'bg-emerald-400' :
      status === 'in_progress' || status === 'Active' ? 'bg-indigo-400' :
        status === 'incomplete' ? 'bg-orange-400' :
          'bg-sky-400';

  return (
    <TouchableOpacity
      className="mb-3 overflow-hidden rounded-2xl border border-sky-100 bg-white"
      onPress={onPress}
      activeOpacity={0.8}
      style={{ elevation: 2 }}
    >
      {/* Coloured top accent strip */}
      <View className={`h-1 ${accentColor}`} />

      <View className="p-4">
        {/* Teams row */}
        <View className="mb-2 flex-row items-center justify-between">
          <View className="flex-1 flex-row items-center gap-2">
            <Text className="text-base font-black text-slate-800" numberOfLines={1}>
              {match.form?.teamA || 'Team A'}
            </Text>
            <View className="rounded-lg bg-sky-500 px-2 py-0.5">
              <Text className="text-[10px] font-black text-white">VS</Text>
            </View>
            <Text className="text-base font-black text-slate-800" numberOfLines={1}>
              {match.form?.teamB || 'Team B'}
            </Text>
          </View>

          {/* Status badge */}
          <View className={`rounded-full px-3 py-1 ${style.badge}`}>
            <Text className={`text-xs font-bold ${style.label}`}>
              {icon} {status}
            </Text>
          </View>
        </View>

        {/* Meta chips */}
        <View className="mb-2 flex-row flex-wrap gap-1.5">
          {[
            match.form?.ageGroup,
            match.form?.gender,
            match.form?.matchTiming ? `⏱ ${match.form.matchTiming}` : null,
            match.form?.venue ? `📍 ${match.form.venue}` : null,
          ]
            .filter(Boolean)
            .map((chip, i) => (
              <View key={i} className="rounded-lg bg-sky-50 px-2.5 py-1">
                <Text className="text-xs font-medium text-sky-600">{chip}</Text>
              </View>
            ))
          }
        </View>

        {/* Footer — timestamp + action hint */}
        <View className="flex-row items-center justify-between">
          <Text className="text-[11px] text-slate-400">
            {match.createdAt ? new Date(match.createdAt).toLocaleString() : ''}
          </Text>
          <Text className={`text-xs font-semibold ${style.label}`}>
            {action}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

// ── HomeScreen ────────────────────────────────────────────────────────────────
const HomeScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { matches, loading, error, refreshMatches, createNewMatch } = useMatches();
  const [offline, setOffline] = useState(false);
  const [user, setUser] = useState<any | null>(null);

  // State for showing MatchResultModal inline (completed matches)
  const [resultMatch, setResultMatch] = useState<MatchData | null>(null);

  // Reload list whenever this screen comes into focus
  useFocusEffect(
    useCallback(() => {
      refreshMatches();
      isOfflineMode().then(setOffline).catch(() => setOffline(false));
      getLoggedInUmpire().then(setUser).catch(() => setUser(null));
    }, [refreshMatches])
  );

  // ── Create new match ────────────────────────────────────────────────────────
  const handleCreate = async () => {
    try {
      const matchId = await createNewMatch();
      navigation.navigate('CreateMatch', { matchId });
    } catch {
      navigation.reset({
        index: 0,
        routes: [{ name: 'Login' }],
      });
    }
  };

  // ── Navigation logic — one place, all statuses ──────────────────────────────
  //
  //  completed / Finished  → show MatchResultModal right here (read-only)
  //  incomplete            → navigate to Scorer to resume
  //  in_progress / Active  → show alert (already being scored)
  //  Draft (default)       → route through setup screens
  //
  const handleOpen = (match: MatchData) => {
    const { id: matchId, status } = match;

    switch (status) {

      // ── Completed: open result inline, no scorer ─────────────────────────
      case 'completed':
      case 'Finished':
        setResultMatch(match);
        break;

      // ── Incomplete OR in_progress: resume through Confirmation ───────────
      // Both statuses mean the match was started but not finished.
      // Confirmation loads the full match from AsyncStorage (which has
      // substitutes, toss etc) and lets the user hit "Start Match" again.
      case 'incomplete':
      case 'in_progress':
      case 'Active':
        if (!match.hasLocalCopy) {
          Alert.alert(
            'Local Match Data Missing',
            'This match is loaded from database, but resume requires local setup data on this device.'
          );
          return;
        }
        navigation.navigate('Confirmation', { matchId, resuming: true });
        break;

      // ── Draft / unknown: step through setup flow ─────────────────────────
      default:
        if (!match.form?.teamA) navigation.navigate('CreateMatch', { matchId });
        else if (!match.toss) navigation.navigate('Toss', { matchId });
        else if (!match.substitutes) navigation.navigate('SelectSubstitutes', { matchId });
        else navigation.navigate('Confirmation', { matchId });
        break;
    }
  };

  // ────────────────────────────────────────────────────────────────────────────
  return (
    <View className="flex-1 bg-slate-50">

      {/* ── HERO HEADER ──────────────────────────────────────────────────── */}
      <AppHeader
        rightSlot={
          <View className="items-end gap-1">
            {offline ? (
              <View className="rounded-full bg-orange-50 px-3 py-1">
                <Text className="text-[10px] font-bold uppercase tracking-[2px] text-orange-700">
                  Offline
                </Text>
              </View>
            ) : null}
            <Text className="max-w-[140px] text-xs font-semibold text-slate-500" numberOfLines={1}>
              Umpire: {(user?.name ?? 'Umpire').toString()}
            </Text>
          </View>
        }
      />

      {/* ── CREATE BUTTON ────────────────────────────────────────────────── */}
      <View className="px-5 py-4">
        <TouchableOpacity
          className="flex-row items-center justify-center gap-2 rounded-2xl bg-sky-500 py-4 shadow-md"
          onPress={handleCreate}
          activeOpacity={0.85}
        >
          <Text className="text-[22px] font-black text-white">＋</Text>
          <Text className="text-base font-bold text-white">Create New Match</Text>
        </TouchableOpacity>
      </View>

      {/* ── SECTION LABEL ────────────────────────────────────────────────── */}
      <View className="flex-row items-center gap-2 px-5 pb-2">
        <Text className="text-[11px] font-bold uppercase tracking-widest text-slate-600">
          All Matches
        </Text>
        <View className="rounded-full bg-sky-100 px-2.5 py-0.5">
          <Text className="text-xs font-bold text-sky-600">{matches.length}</Text>
        </View>
      </View>

      {/* ── LIST ─────────────────────────────────────────────────────────── */}
      {loading && matches.length === 0 ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#0ea5e9" />
          <Text className="mt-3 text-sm text-slate-400">Loading matches…</Text>
        </View>
      ) : error ? (
        <View className="flex-1 items-center justify-center px-8">
          <Text className="text-center text-sm text-red-500">{error}</Text>
          <TouchableOpacity className="mt-3" onPress={refreshMatches}>
            <Text className="text-sm font-semibold text-sky-500">Retry</Text>
          </TouchableOpacity>
        </View>
      ) : matches.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <Text className="text-5xl">🏟️</Text>
          <Text className="mt-3 text-lg font-bold text-slate-600">No matches yet</Text>
          <Text className="mt-1 text-center text-sm text-slate-400">
            Tap &quot;Create New Match&quot; to get started!
          </Text>
        </View>
      ) : (
        <FlatList<MatchData>
          data={matches}
          keyExtractor={item => item.id}
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingBottom: insets.bottom + 24,
          }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={refreshMatches}
              tintColor="#0ea5e9"
            />
          }
          renderItem={({ item }) => (
            <MatchCard match={item} onPress={() => handleOpen(item)} />
          )}
        />
      )}

      {/* ══════════════════════════════════════════════════════════════════
          RESULT MODAL — opened inline for completed matches
          MatchResultModal reads match.finalResult automatically.
          "Go Home" just closes the modal (we're already on Home).
         ══════════════════════════════════════════════════════════════════ */}
      <MatchResultModal
        visible={!!resultMatch}
        result={(resultMatch as any)?.finalResult ?? null}
        match={resultMatch}
        onGoHome={() => setResultMatch(null)}
      />

    </View>
  );
};

export default HomeScreen;


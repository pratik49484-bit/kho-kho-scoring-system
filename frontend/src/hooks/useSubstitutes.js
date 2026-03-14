// ─── src/hooks/useSubstitutes.js ─────────────────────────────────────────────
// Business logic for SelectSubstitutesScreen.
// Manages 15 players per team, max 6 substitutes per team.
// Uses Alert for inline validation messages (RN-safe, no UI in hook).
// NO styling — NO navigation.
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Alert } from 'react-native';
import { loadMatchById, saveMatch } from '../services/matchService';

export const TOTAL_PLAYERS = 15;
export const MAX_SUBS = 6;

const buildDefaultRoster = () =>
  Array.from({ length: TOTAL_PLAYERS }, (_, i) => ({
    id: i + 1,
    name: '',
    isSubstitute: false,
  }));

export const useSubstitutes = (matchId) => {
  const [match, setMatch] = useState(null);
  const [playersA, setPlayersA] = useState(buildDefaultRoster);
  const [playersB, setPlayersB] = useState(buildDefaultRoster);
  const [activeTab, setActiveTab] = useState('A');   // 'A' | 'B'
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // ── Load match + pre-fill existing rosters ─────────────────────────────────
  useEffect(() => {
    let active = true;
    (async () => {
      const m = await loadMatchById(matchId);
      if (active && m) {
        setMatch(m);
        if (m.substitutes?.teamA?.length === TOTAL_PLAYERS) setPlayersA(m.substitutes.teamA);
        if (m.substitutes?.teamB?.length === TOTAL_PLAYERS) setPlayersB(m.substitutes.teamB);
      }
      if (active) setLoading(false);
    })();
    return () => { active = false; };
  }, [matchId]);

  // ── Derived values ─────────────────────────────────────────────────────────
  const players = activeTab === 'A' ? playersA : playersB;
  const setPlayers = activeTab === 'A' ? setPlayersA : setPlayersB;
  const subsCountA = useMemo(() => playersA.filter((p) => p.isSubstitute).length, [playersA]);
  const subsCountB = useMemo(() => playersB.filter((p) => p.isSubstitute).length, [playersB]);
  const activeSubCnt = activeTab === 'A' ? subsCountA : subsCountB;

  // ── Player name update ─────────────────────────────────────────────────────
  const updatePlayerName = useCallback((id, name) => {
    setPlayers((prev) => prev.map((p) => (p.id === id ? { ...p, name } : p)));
  }, [setPlayers]);

  // ── Toggle substitute status ───────────────────────────────────────────────
  const toggleSubstitute = useCallback((id) => {
    const list = activeTab === 'A' ? playersA : playersB;
    const target = list.find((p) => p.id === id);
    if (!target) return;

    const currentSubCount = list.filter((p) => p.isSubstitute).length;

    if (!target.isSubstitute && currentSubCount >= MAX_SUBS) {
      Alert.alert(
        'Substitutes Limit Reached',
        `You can only select ${MAX_SUBS} substitutes per team.`,
        [{ text: 'OK' }]
      );
      return;
    }

    setPlayers((prev) =>
      prev.map((p) => (p.id === id ? { ...p, isSubstitute: !p.isSubstitute } : p))
    );
  }, [activeTab, playersA, playersB, setPlayers]);

  // ── Validate + save ────────────────────────────────────────────────────────
  /**
   * Validates rosters (subs count only — names are optional) and saves to AsyncStorage.
   * Shows Alerts for validation errors (does not throw).
   *
   * @returns {Promise<string | null>}  matchId on success, null on fail
   */
  const submitSubstitutes = useCallback(async () => {
    const teamAName = match?.form?.teamA || 'Team A';
    const teamBName = match?.form?.teamB || 'Team B';

    // NOTE: Player names are optional — no name validation.

    // Validate Team A subs count
    if (subsCountA !== MAX_SUBS) {
      setActiveTab('A');
      Alert.alert(
        'Incomplete',
        `Select exactly ${MAX_SUBS} substitutes for ${teamAName} (${subsCountA}/${MAX_SUBS} selected)`
      );
      return null;
    }

    // Validate Team B subs count
    if (subsCountB !== MAX_SUBS) {
      setActiveTab('B');
      Alert.alert(
        'Incomplete',
        `Select exactly ${MAX_SUBS} substitutes for ${teamBName} (${subsCountB}/${MAX_SUBS} selected)`
      );
      return null;
    }

    setSaving(true);
    try {
      const updated = {
        ...match,
        substitutes: {
          teamA: playersA,
          teamB: playersB,
        },
      };
      await saveMatch(updated);
      return matchId;
    } finally {
      setSaving(false);
    }
  }, [match, matchId, playersA, playersB, subsCountA, subsCountB]);

  return {
    match,
    players,        // players for active tab
    playersA,
    playersB,
    activeTab,
    setActiveTab,
    subsCountA,
    subsCountB,
    activeSubCnt,
    loading,
    saving,
    updatePlayerName,
    toggleSubstitute,
    submitSubstitutes,
  };
};

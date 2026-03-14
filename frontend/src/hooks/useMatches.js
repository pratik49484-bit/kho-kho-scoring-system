// ─── src/hooks/useMatches.js ──────────────────────────────────────────────────
// Business logic for HomeScreen.
// Loads all matches, handles creation of a new blank draft.
// NO UI — NO styling — NO navigation (navigation happens in screen).
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useCallback } from 'react';
import {
  loadAllMatches,
  saveMatch,
  generateMatchId,
} from '../services/matchService';
import { fetchAllMatches, getLoggedInUmpire } from '../services/api';
import { isOfflineMode } from '../services/offline';

export const useMatches = () => {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Load all matches from AsyncStorage and sort newest-first.
   * Call this from useFocusEffect in HomeScreen.
   */
  const refreshMatches = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const offline = await isOfflineMode();
      const session = await getLoggedInUmpire();
      const currentUmpireId = session?.id ?? null;
      if (!currentUmpireId) {
        setMatches([]);
        return;
      }

      const allLocal = await loadAllMatches();
      const myLocal = allLocal.filter((m) => String(m?.umpireId) === String(currentUmpireId));

      if (offline) {
        setMatches(
          myLocal
            .map((m) => ({ ...m, hasLocalCopy: true }))
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        );
        return;
      }
      const localByBackendId = new Map(
        myLocal
          .filter((m) => m?.backendMatchId)
          .map((m) => [Number(m.backendMatchId), m])
      );

      const remoteMatches = await fetchAllMatches();
      const mappedRemote = remoteMatches.map((rm) => {
        const backendId = Number(rm?.match_id);
        const localMatch = localByBackendId.get(backendId) ?? null;
        const statusRaw = rm?.status;
        const status =
          ['Draft', 'Active', 'Finished', 'in_progress', 'completed', 'incomplete'].includes(statusRaw)
            ? statusRaw
            : (localMatch?.status ?? 'Draft');
        const remoteResult = rm?.result ?? null;
        const remoteFinal = remoteResult?.final_result ?? null;
        const remoteWinner =
          remoteResult?.winner_name ??
          (remoteResult?.winner === 1
            ? rm?.team_a
            : remoteResult?.winner === 2
              ? rm?.team_b
              : 'Draw');
        const remoteMatchLog = Array.isArray(remoteResult?.match_log) ? remoteResult.match_log : [];

        const mapped = {
          id: localMatch?.id ?? `remote_${backendId}`,
          umpireId: Number(rm?.umpire_id) || currentUmpireId,
          backendMatchId: backendId,
          createdAt: rm?.date ?? localMatch?.createdAt ?? new Date().toISOString(),
          matchDateTime: localMatch?.matchDateTime ?? '',
          status,
          form: {
            teamA: rm?.team_a ?? localMatch?.form?.teamA ?? 'Team A',
            teamB: rm?.team_b ?? localMatch?.form?.teamB ?? 'Team B',
            ageGroup: localMatch?.form?.ageGroup ?? '',
            matchTiming: localMatch?.form?.matchTiming ?? '',
            gender: localMatch?.form?.gender ?? '',
            venue: rm?.venue ?? localMatch?.form?.venue ?? '',
          },
          toss: localMatch?.toss ?? null,
          substitutes: localMatch?.substitutes ?? null,
          confirmedAt: localMatch?.confirmedAt ?? null,
          startInning: localMatch?.startInning ?? null,
          startTurn: localMatch?.startTurn ?? null,
          completedAt: localMatch?.completedAt ?? null,
          finalResult: remoteResult
            ? {
              winner: remoteFinal?.winner ?? remoteWinner,
              totalA: remoteFinal?.totalA ?? remoteResult?.team_a_score ?? 0,
              totalB: remoteFinal?.totalB ?? remoteResult?.team_b_score ?? 0,
              teamAName: rm?.team_a ?? localMatch?.form?.teamA ?? 'Team A',
              teamBName: rm?.team_b ?? localMatch?.form?.teamB ?? 'Team B',
              inning1Breakdown:
                remoteFinal?.inning1Breakdown ?? localMatch?.finalResult?.inning1Breakdown ?? [],
              inning2Breakdown:
                remoteFinal?.inning2Breakdown ?? localMatch?.finalResult?.inning2Breakdown ?? [],
              allTurns: remoteFinal?.allTurns ?? localMatch?.finalResult?.allTurns ?? [],
              allLogs:
                remoteFinal?.allLogs ??
                (remoteMatchLog.length > 0 ? remoteMatchLog : null) ??
                localMatch?.finalResult?.allLogs ??
                localMatch?.matchLog ??
                [],
            }
            : localMatch?.finalResult ?? null,
          matchLog: remoteMatchLog.length > 0 ? remoteMatchLog : localMatch?.matchLog ?? [],
          hasLocalCopy: !!localMatch,
        };

        return mapped;
      });

      const unsyncedLocalDrafts = myLocal
        .filter((m) => !m?.backendMatchId)
        .map((m) => ({ ...m, hasLocalCopy: true }));

      setMatches(
        [...mappedRemote, ...unsyncedLocalDrafts].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
      );
    } catch {
      setError('Failed to load matches. Pull down to retry.');
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Create a brand-new blank match draft and persist it to AsyncStorage.
   * Returns the new matchId so the screen can navigate to CreateMatch.
   *
   * @returns {Promise<string>}  matchId
   */
  const createNewMatch = useCallback(async () => {
    const session = await getLoggedInUmpire();
    const currentUmpireId = session?.id ?? null;
    if (!currentUmpireId) {
      throw new Error('Please login first');
    }

    const id = generateMatchId();
    const now = new Date().toISOString();

    /** @type {import('../types/navigation.types').MatchData} */
    const draft = {
      id,
      umpireId: currentUmpireId,
      createdAt: now,
      backendMatchId: null,
      matchDateTime: '',          // set in CreateMatchScreen when team names are known
      status: 'Draft',
      form: {
        teamA: '',
        teamB: '',
        ageGroup: '',
        matchTiming: '',
        gender: '',
        venue: '',
      },
      toss: null,
      substitutes: null,
      confirmedAt: null,
      startInning: null,
      startTurn: null,
    };

    await saveMatch(draft);
    return id;
  }, []);

  return {
    matches,
    loading,
    error,
    refreshMatches,
    createNewMatch,
  };
};

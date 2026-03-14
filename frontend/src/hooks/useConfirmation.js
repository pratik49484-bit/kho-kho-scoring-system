// ─── src/hooks/useConfirmation.js ────────────────────────────────────────────
import { useState, useEffect, useCallback } from 'react';
import { loadMatchById, confirmMatch, saveMatch } from '../services/matchService';
import { createMatch, startMatch } from '../services/api';
import { isOfflineMode } from '../services/offline';

export const useConfirmation = (matchId, navigation, resuming = false) => {
  const [match, setMatch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState(null);

  // Popup / match-start config
  const [showPopup, setShowPopup] = useState(false);
  const [startInning, setStartInning] = useState(1);
  const [startTurn, setStartTurn] = useState(1);

  // ── Load match ─────────────────────────────────────────────────────────────
  const loadMatch = useCallback(async () => {
    setLoading(true);
    setError(null);
    const m = await loadMatchById(matchId);
    setMatch(m);
    setLoading(false);
  }, [matchId]);

  useEffect(() => {
    loadMatch();
  }, [loadMatch]);

  // ── Confirm + Navigate to Scorer ──────────────────────────────────────────
  const handleConfirm = useCallback(async () => {
    setConfirming(true);
    setError(null);

    try {
      // Step 1 — AsyncStorage: update match status to in_progress
      const confirmedMatch = await confirmMatch(matchId, {
        startInning,
        startTurn,
      });
      let updatedMatch = { ...confirmedMatch, status: 'in_progress' };
      await saveMatch(updatedMatch);

      // Step 2 — API sync
      const offline = await isOfflineMode();
      if (!offline) try {
        let backendMatchId = updatedMatch.backendMatchId ?? null;

        if (!backendMatchId && resuming) {
          console.warn('[useConfirmation] Resume requested but backend ID missing; creating a new server match.');
        }

        if (!backendMatchId) {
          const created = await createMatch({
            team_a: updatedMatch.form?.teamA ?? '',
            team_b: updatedMatch.form?.teamB ?? '',
            venue: updatedMatch.form?.venue ?? '',
            status: 'Draft',
          });
          backendMatchId = created?.id ?? null;
        }

        if (backendMatchId) {
          await startMatch(backendMatchId);
          updatedMatch = { ...updatedMatch, backendMatchId };
          await saveMatch(updatedMatch);
        }
      } catch (apiErr) {
        // Non-fatal — log and continue; local state is already correct
        console.warn('[useConfirmation] API sync failed (continuing):', apiErr);
      }

      // Step 3 — Navigate to Scorer ✅
      navigation.navigate('Scorer', { match: updatedMatch });

    } catch (err) {
      console.error('[useConfirmation] handleConfirm error:', err);
      setError('Failed to start match. Please check your connection and try again.');
    } finally {
      setConfirming(false);
    }
  }, [matchId, startInning, startTurn, navigation, resuming]);

  return {
    match,
    loading,
    confirming,
    confirmed,
    error,
    showPopup,
    setShowPopup,
    startInning,
    setStartInning,
    startTurn,
    setStartTurn,
    handleConfirm,
    reloadMatch: loadMatch,
    resuming,   // expose so ConfirmationScreen can show "Resume Match" vs "Start Match"
  };
};

// ─── src/hooks/useToss.js ─────────────────────────────────────────────────────
// Business logic for TossScreen.
// Manages toss winner selection, captain choice, time, and saving.
// NO UI — NO styling — NO navigation.
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useEffect, useCallback } from 'react';
import { loadMatchById, saveMatch } from '../services/matchService';

export const useToss = (matchId) => {
  const [match,          setMatch]          = useState(null);
  const [tossWonBy,      setTossWonBy]      = useState('');
  const [captainChoice,  setCaptainChoice]  = useState('');
  const [confirmedAt,    setConfirmedAt]    = useState(() => new Date().toISOString());
  const [errors,         setErrors]         = useState({});
  const [loading,        setLoading]        = useState(true);
  const [saving,         setSaving]         = useState(false);

  /**
   * Load match from AsyncStorage on mount.
   * Pre-fills toss fields if match already has toss data (edit mode).
   */
  useEffect(() => {
    let active = true;
    (async () => {
      const m = await loadMatchById(matchId);
      if (active && m) {
        setMatch(m);
        if (m.toss) {
          setTossWonBy    (m.toss.tossWonBy);
          setCaptainChoice(m.toss.captainChoice);
          setConfirmedAt  (m.toss.confirmedAt);
        }
      }
      if (active) setLoading(false);
    })();
    return () => { active = false; };
  }, [matchId]);

  /** Select which team won the toss */
  const selectTossWinner = useCallback((team) => {
    setTossWonBy(team);
    setErrors((prev) => ({ ...prev, tossWonBy: undefined }));
  }, []);

  /** Select captain's choice: Attack or Defense */
  const selectCaptainChoice = useCallback((choice) => {
    setCaptainChoice(choice);
    setErrors((prev) => ({ ...prev, captainChoice: undefined }));
  }, []);

  /** Stamp current system time as toss confirmation time */
  const stampCurrentTime = useCallback(() => {
    setConfirmedAt(new Date().toISOString());
  }, []);

  /** Validate toss fields */
  const validate = useCallback(() => {
    const e = {};
    if (!tossWonBy)     e.tossWonBy     = 'Select which team won the toss';
    if (!captainChoice) e.captainChoice = "Select the captain's choice";
    setErrors(e);
    return Object.keys(e).length === 0;
  }, [tossWonBy, captainChoice]);

  /**
   * Validate + merge toss data into match, then save to AsyncStorage.
   * @returns {Promise<string | null>}  matchId on success, null on fail
   */
  const submitToss = useCallback(async () => {
    if (!validate()) return null;
    setSaving(true);
    try {
      const updated = {
        ...match,
        toss: {
          tossWonBy,
          captainChoice,
          confirmedAt,
        },
      };
      await saveMatch(updated);
      return matchId;
    } finally {
      setSaving(false);
    }
  }, [match, matchId, tossWonBy, captainChoice, confirmedAt, validate]);

  return {
    match,
    tossWonBy,
    captainChoice,
    confirmedAt,
    errors,
    loading,
    saving,
    selectTossWinner,
    selectCaptainChoice,
    stampCurrentTime,
    submitToss,
  };
};

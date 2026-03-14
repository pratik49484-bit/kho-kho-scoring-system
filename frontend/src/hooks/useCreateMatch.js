// ─── src/hooks/useCreateMatch.js ─────────────────────────────────────────────
// Business logic for CreateMatchScreen.
// Manages form state, field updates, validation, and saving to AsyncStorage.
// NO UI — NO styling — NO navigation.
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useEffect, useCallback } from 'react';
import {
  loadMatchById,
  saveMatch,
  buildMatchDateTime,
} from '../services/matchService';

const EMPTY_FORM = {
  teamA:       '',
  teamB:       '',
  ageGroup:    '',
  matchTiming: '',
  gender:      '',
  venue:       '',
};

export const useCreateMatch = (matchId) => {
  const [form,    setForm]    = useState(EMPTY_FORM);
  const [errors,  setErrors]  = useState({});
  const [loading, setLoading] = useState(true);
  const [saving,  setSaving]  = useState(false);

  /**
   * Load existing match data on mount.
   * Supports editMode: pre-fills form with previously saved values.
   */
  useEffect(() => {
    let active = true;
    (async () => {
      const match = await loadMatchById(matchId);
      if (active && match?.form) {
        setForm(match.form);
      }
      if (active) setLoading(false);
    })();
    return () => { active = false; };
  }, [matchId]);

  /**
   * Update a single form field and clear its error.
   * @param {string} field   - key of MatchForm
   * @param {string} value
   */
  const updateField = useCallback((field, value) => {
    setForm  ((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  }, []);

  /**
   * Validate all required fields.
   * @returns {boolean}  true if valid
   */
  const validate = useCallback(() => {
    const e = {};
    if (!form.teamA.trim())
      e.teamA = 'Team A name is required';
    if (!form.teamB.trim())
      e.teamB = 'Team B name is required';
    if (
      form.teamA.trim() &&
      form.teamB.trim() &&
      form.teamA.trim().toLowerCase() === form.teamB.trim().toLowerCase()
    ) e.teamB = 'Team names must be different';
    if (!form.ageGroup)
      e.ageGroup = 'Please select an age group';
    if (!form.matchTiming)
      e.matchTiming = 'Please select match timing';
    if (!form.gender)
      e.gender = 'Please select gender category';
    if (!form.venue.trim())
      e.venue = 'Venue / ground name is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  }, [form]);

  /**
   * Validate, then save form data to AsyncStorage.
   * Also updates matchDateTime with team names.
   *
   * @returns {Promise<string | null>}  matchId on success, null on validation fail
   */
  const submitForm = useCallback(async () => {
    if (!validate()) return null;
    setSaving(true);
    try {
      const existing     = await loadMatchById(matchId);
      const matchDateTime = buildMatchDateTime(form.teamA, form.teamB);

      const updated = {
        ...existing,
        form,
        matchDateTime,
      };

      await saveMatch(updated);
      return matchId;
    } finally {
      setSaving(false);
    }
  }, [matchId, form, validate]);

  return {
    form,
    errors,
    loading,
    saving,
    updateField,
    validate,
    submitForm,
  };
};

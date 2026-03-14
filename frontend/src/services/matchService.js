import AsyncStorage from '@react-native-async-storage/async-storage';
import { isOfflineMode, OFFLINE_MATCHES_KEY } from './offline';

/** AsyncStorage key for online mode matches */
const ONLINE_MATCHES_KEY = '@khokho_v1:matches';

const getMatchesStorageKey = async () => {
  const offline = await isOfflineMode();
  return offline ? OFFLINE_MATCHES_KEY : ONLINE_MATCHES_KEY;
};

/**
 * Generate a unique match ID.
 * @returns {string}
 */
export const generateMatchId = () =>
  `match_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

/**
 * Build a stable matchDateTime key from team names + current datetime.
 * Format: YYYY-MM-DD_HH-MM_TeamA_vs_TeamB
 */
export const buildMatchDateTime = (teamA, teamB) => {
  const now = new Date();
  const date = now.toISOString().slice(0, 10);
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const safeA = teamA.replace(/[^a-zA-Z0-9 ]/g, '').replace(/\s+/g, '_');
  const safeB = teamB.replace(/[^a-zA-Z0-9 ]/g, '').replace(/\s+/g, '_');
  return `${date}_${hours}-${minutes}_${safeA}_vs_${safeB}`;
};

/**
 * Load all saved matches from AsyncStorage.
 * @returns {Promise<any[]>}
 */
export const loadAllMatches = async () => {
  try {
    const key = await getMatchesStorageKey();
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (err) {
    console.error('[matchService] loadAllMatches error:', err);
    return [];
  }
};

/**
 * Load a single match by ID.
 * @param {string} id
 * @returns {Promise<any|null>}
 */
export const loadMatchById = async (id) => {
  try {
    const all = await loadAllMatches();
    return all.find((m) => m.id === id) ?? null;
  } catch (err) {
    console.error('[matchService] loadMatchById error:', err);
    return null;
  }
};

/**
 * Upsert (insert or replace) a match by ID.
 * @param {any} match
 */
export const saveMatch = async (match) => {
  try {
    const key = await getMatchesStorageKey();
    const all = await loadAllMatches();
    const idx = all.findIndex((m) => m.id === match.id);
    if (idx >= 0) all[idx] = match;
    else all.push(match);
    await AsyncStorage.setItem(key, JSON.stringify(all));
  } catch (err) {
    console.error('[matchService] saveMatch error:', err);
    throw err;
  }
};

/**
 * Mark a match as active and set start config.
 * @param {string} id
 * @param {{ startInning: 1|2, startTurn: 1|2 }} config
 * @returns {Promise<any>}
 */
export const confirmMatch = async (id, config) => {
  const match = await loadMatchById(id);
  if (!match) throw new Error(`[matchService] confirmMatch: match ${id} not found`);

  const confirmed = {
    ...match,
    status: 'Active',
    confirmedAt: new Date().toISOString(),
    startInning: config.startInning,
    startTurn: config.startTurn,
  };

  await saveMatch(confirmed);
  return confirmed;
};

/**
 * Permanently delete a match from AsyncStorage.
 * @param {string} id
 */
export const deleteMatch = async (id) => {
  try {
    const key = await getMatchesStorageKey();
    const all = await loadAllMatches();
    await AsyncStorage.setItem(
      key,
      JSON.stringify(all.filter((m) => m.id !== id))
    );
  } catch (err) {
    console.error('[matchService] deleteMatch error:', err);
    throw err;
  }
};

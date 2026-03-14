import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  getStoredUmpire,
  isOfflineModeEnabled,
  OFFLINE_MATCH_RESULTS_KEY,
  setOfflineModeEnabled,
  setStoredUmpire,
  OFFLINE_MODE_KEY,
  OFFLINE_MATCHES_KEY,
} from '../utils/authStorage';

export { OFFLINE_MODE_KEY, OFFLINE_MATCHES_KEY, OFFLINE_MATCH_RESULTS_KEY };

export const OFFLINE_SESSION = { id: 'offline', name: 'Offline Umpire', role: 'Umpire', email: null };

export async function isOfflineMode() {
  return isOfflineModeEnabled();
}

export async function setOfflineMode(enabled) {
  await setOfflineModeEnabled(enabled);
}

export async function enableOfflineMode() {
  await setOfflineMode(true);
  await setStoredUmpire(OFFLINE_SESSION);
}

export async function disableOfflineMode() {
  await setOfflineMode(false);
}

export async function ensureOfflineSession() {
  const enabled = await isOfflineMode();
  if (!enabled) return;
  const session = await getStoredUmpire();
  if (!session?.id) {
    await setStoredUmpire(OFFLINE_SESSION);
  }
}

export async function upsertOfflineMatchResult(entry) {
  const raw = await AsyncStorage.getItem(OFFLINE_MATCH_RESULTS_KEY);
  const parsed = raw ? JSON.parse(raw) : [];
  const list = Array.isArray(parsed) ? parsed : [];
  const idx = list.findIndex((x) => String(x?.match_id) === String(entry?.match_id));
  if (idx >= 0) list[idx] = entry;
  else list.push(entry);
  await AsyncStorage.setItem(OFFLINE_MATCH_RESULTS_KEY, JSON.stringify(list));
}

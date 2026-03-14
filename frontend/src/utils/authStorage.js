import AsyncStorage from '@react-native-async-storage/async-storage';

export const UMPIRE_SESSION_KEY = '@khokho_umpire_session';
export const OFFLINE_MODE_KEY = 'offline_mode';

export const OFFLINE_MATCHES_KEY = 'offline_matches';
export const OFFLINE_MATCH_RESULTS_KEY = 'offline_match_results';

export const ONLINE_MATCHES_KEY = '@khokho_v1:matches';

export async function getStoredUmpire() {
  const raw = await AsyncStorage.getItem(UMPIRE_SESSION_KEY);
  return raw ? JSON.parse(raw) : null;
}

export async function setStoredUmpire(session) {
  await AsyncStorage.setItem(UMPIRE_SESSION_KEY, JSON.stringify(session ?? null));
}

export async function clearStoredUmpire() {
  await AsyncStorage.removeItem(UMPIRE_SESSION_KEY);
}

export async function isOfflineModeEnabled() {
  const raw = await AsyncStorage.getItem(OFFLINE_MODE_KEY);
  return raw === 'true';
}

export async function setOfflineModeEnabled(enabled) {
  await AsyncStorage.setItem(OFFLINE_MODE_KEY, enabled ? 'true' : 'false');
}

export async function clearAuthStorage() {
  await AsyncStorage.multiRemove([UMPIRE_SESSION_KEY, OFFLINE_MODE_KEY]);
}

export async function clearAllAppStorage() {
  await AsyncStorage.clear();
}

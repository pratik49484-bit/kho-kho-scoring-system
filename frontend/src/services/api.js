import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Linking, Platform } from 'react-native';
import { clearAuthStorage, getStoredUmpire, isOfflineModeEnabled, setStoredUmpire } from '../utils/authStorage';
import { API_BASE_URL, buildApiUrl } from '../config/api';

async function request(path, options = {}) {
  if (await isOfflineModeEnabled()) {
    throw new Error('Offline mode is active. This action requires internet.');
  }

  let response;
  const url = buildApiUrl(path);
  try {
    response = await fetch(url, options);
  } catch (error) {
    console.log('Network error:', error);
    console.log('API_BASE_URL:', API_BASE_URL);
    console.log('URL:', url);
    throw new Error(
      `Unable to connect to server (${API_BASE_URL}). Please check Wi-Fi and API URL.`
    );
  }

  const text = await response.text();
  let payload;

  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    payload = text;
  }

  if (!response.ok) {
    const message = (
      typeof payload === 'object' && payload
        ? payload?.detail || payload?.error || payload?.message
        : payload
    ) || `Request failed (${response.status})`;
    throw new Error(message);
  }

  return payload;
}

const withQuery = (path, params = {}) => {
  const q = new URLSearchParams(params).toString();
  return q ? `${path}?${q}` : path;
};

async function getRequiredUmpireId() {
  const parsed = await getStoredUmpire();
  if (!parsed) throw new Error('Please login first');
  const id = parsed?.id ?? parsed?.umpire_id;
  if (!id) throw new Error('Please login first');
  return id;
}

export async function signupUmpire(data) {
  const payload = await request('/umpire/signup/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return payload;
}

export async function loginUmpire(data) {
  const payload = await request('/umpire/login/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  const fallbackName =
    (typeof data?.email === 'string' && data.email.includes('@'))
      ? data.email.split('@')[0]
      : 'Umpire';
  await setStoredUmpire({
    id: payload?.umpire_id ?? payload?.id ?? null,
    name: payload?.name ?? payload?.umpire_name ?? fallbackName,
    role: payload?.role ?? 'Umpire',
    email: payload?.email ?? data?.email ?? null,
  });
  return payload;
}

export async function getLoggedInUmpire() {
  return getStoredUmpire();
}

export async function logoutUmpire() {
  await clearAuthStorage();
}

export async function createMatch(data) {
  const umpireId = await getRequiredUmpireId();
  return request('/matches/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...data,
      umpire_id: umpireId,
    }),
  });
}

export async function startMatch(id) {
  const umpireId = await getRequiredUmpireId();
  return request(withQuery(`/matches/${id}/start_match/`, { umpire_id: umpireId }), {
    method: 'POST',
  });
}

export async function submitMatchResult(id, result) {
  const umpireId = await getRequiredUmpireId();
  return request(withQuery(`/matches/${id}/submit_result/`, { umpire_id: umpireId }), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(result),
  });
}

export async function getMatchState(id) {
  const umpireId = await getRequiredUmpireId();
  return request(withQuery(`/matches/${id}/state/`, { umpire_id: umpireId }), {
    method: 'GET',
  });
}

export async function fetchAllMatches() {
  const umpireId = await getRequiredUmpireId();
  const payload = await request(`/umpire-matches/${umpireId}/`, { method: 'GET' });
  return Array.isArray(payload?.matches) ? payload.matches : [];
}

export async function markMatchIncomplete(id, reason) {
  const umpireId = await getRequiredUmpireId();
  return request(withQuery(`/matches/${id}/mark_incomplete/`, { umpire_id: umpireId }), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason }),
  });
}

export async function downloadMatchExcel(id) {
  if (await isOfflineModeEnabled()) {
    throw new Error('Offline mode is active. Export from server is unavailable.');
  }
  const umpireId = await getRequiredUmpireId();
  const matchId = Number(id);
  if (!Number.isFinite(matchId) || matchId <= 0) {
    throw new Error('Invalid match id for export');
  }

  const url = `${buildApiUrl(`/export-match-excel/${matchId}/`)}?umpire_id=${encodeURIComponent(
    String(umpireId)
  )}`;

  // Web: trigger direct browser download.
  if (Platform.OS === 'web') {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      throw new Error('Web download is not available in this environment');
    }
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `match_result_${matchId}.xlsx`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    return { success: true, mode: 'web-download' };
  }

  const fileName = `match_result_${id}_${Date.now()}.xlsx`;
  const fileUri = `${FileSystem.cacheDirectory}${fileName}`;

  const res = await FileSystem.downloadAsync(url, fileUri);
  if (res.status !== 200) {
    let detail = '';
    try {
      detail = await FileSystem.readAsStringAsync(fileUri);
    } catch {
      detail = '';
    }
    const cleanDetail = detail?.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    throw new Error(cleanDetail || `Excel export failed (${res.status})`);
  }

  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    // If sharing is unavailable, try to open the generated file directly.
    const canOpen = await Linking.canOpenURL(fileUri);
    if (canOpen) {
      await Linking.openURL(fileUri);
      return { success: true, path: fileUri, mode: 'open-file' };
    }
    return { success: true, path: fileUri, mode: 'saved-only' };
  }

  await Sharing.shareAsync(fileUri, {
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    dialogTitle: 'Export Match Result',
    UTI: 'com.microsoft.excel.xlsx',
  });

  return { success: true, path: fileUri, mode: 'share' };
}

export async function fetchScorerByMatchId(id) {
  const state = await getMatchState(id);
  const result = state?.result;
  if (!state || !result) return null;

  const finalResult = result?.final_result ?? null;
  const matchLog = Array.isArray(result?.match_log) ? result.match_log : [];

  const winnerName =
    result.winner === 1
      ? state.team_a
      : result.winner === 2
        ? state.team_b
        : 'Draw';

  return {
    winner: finalResult?.winner ?? winnerName,
    totalScoreA: finalResult?.totalA ?? result.team_a_score ?? 0,
    totalScoreB: finalResult?.totalB ?? result.team_b_score ?? 0,
    teamAName: state.team_a ?? 'Team A',
    teamBName: state.team_b ?? 'Team B',
    inning1Breakdown: finalResult?.inning1Breakdown ?? [],
    inning2Breakdown: finalResult?.inning2Breakdown ?? [],
    fullTurnBreakdown: finalResult?.allTurns ?? [],
    batchHistory: [],
    matchLog,
  };
}

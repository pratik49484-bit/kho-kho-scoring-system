import Constants from 'expo-constants';
import { Platform } from 'react-native';

function stripTrailingSlash(value) {
  return value.endsWith('/') ? value.slice(0, -1) : value;
}

function normalizeApiBaseUrl(value) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) return '';
  const noTrailing = stripTrailingSlash(trimmed);
  // Keep base at ".../api" (no trailing slash). Callers pass paths like "/umpire/login/".
  return noTrailing.endsWith('/api') ? noTrailing : `${noTrailing}/api`;
}

const configured =
  Constants.expoConfig?.extra?.apiBaseUrl ||
  Constants.manifest?.extra?.apiBaseUrl ||
  Constants.manifest2?.extra?.apiBaseUrl ||
  process.env.EXPO_PUBLIC_API_URL ||
  null;

const effectiveConfigured =
  configured &&
  Platform.OS === 'android' &&
  !Constants.isDevice &&
  (String(configured).includes('localhost') || String(configured).includes('127.0.0.1'))
    ? String(configured)
        .replace('localhost', '10.0.2.2')
        .replace('127.0.0.1', '10.0.2.2')
    : configured;

// Default:
// - Android emulator reaches host via 10.0.2.2
// - Everything else uses localhost (works for Expo Web / iOS simulator / same-machine dev)
const fallbackBaseUrl =
  Platform.OS === 'android' ? 'http://10.0.2.2:8000/api' : 'http://localhost:8000/api';

export const API_BASE_URL = normalizeApiBaseUrl(effectiveConfigured || fallbackBaseUrl);

if (__DEV__) {
  console.log('[api] Resolved API_BASE_URL:', API_BASE_URL);
  console.log('[api] apiBaseUrl (configured):', configured);
  console.log('[api] apiBaseUrl (effective):', effectiveConfigured);
  console.log('[api] Platform:', Platform.OS, 'isDevice:', Constants.isDevice);
}

export function buildApiUrl(path) {
  if (!path) return API_BASE_URL;
  const p = String(path);
  return `${API_BASE_URL}${p.startsWith('/') ? p : `/${p}`}`;
}

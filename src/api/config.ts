import Constants from 'expo-constants';

/**
 * The API origin. Builds set EXPO_PUBLIC_API_URL (eas.json profiles). In
 * development without it, the API is assumed to run on the computer serving
 * the JS bundle, port 3000, which works on simulators and on phones on the
 * same Wi-Fi.
 */
function resolveApiUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, '');
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  return `http://${host ?? 'localhost'}:3000`;
}

export const API_URL = resolveApiUrl();

/**
 * The server's base path: every route is under it (backend src/config/paths.ts),
 * so the app's request paths stay short, e.g. "/v1/calendar/events".
 */
export const API_BASE_PATH = '/athlete-op';

export const GOOGLE_WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? '';
export const GOOGLE_IOS_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID ?? '';

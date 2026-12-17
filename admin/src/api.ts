import { initializeApp } from 'firebase/app';
import {
  browserSessionPersistence,
  connectAuthEmulator,
  initializeAuth,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
} from 'firebase/auth';

/** The API's origin, per build mode: .env.development, .env.staging, .env.production. */
export const API_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:3000';
/** The server's base path: every route is under it (backend src/config/paths.ts). */
export const API_BASE_PATH = '/athlete-op';

export class ApiError extends Error {
  readonly status: number;
  readonly errorCode?: string;

  constructor(status: number, message: string, errorCode?: string) {
    super(message);
    this.status = status;
    this.errorCode = errorCode;
  }
}

/**
 * The admin signs in with Firebase Auth (the same accounts as the app; the
 * API checks the admin role). Kept for this tab only: closing it signs out.
 */
const firebase = initializeApp({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
});
const auth = initializeAuth(firebase, { persistence: browserSessionPersistence });
if (import.meta.env.VITE_FIREBASE_EMULATOR === '1') connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });

/** Whether this tab has a signed-in Firebase user (after Firebase has restored it). */
export async function hasSession(): Promise<boolean> {
  await auth.authStateReady();
  return auth.currentUser !== null;
}

async function send(path: string, init: RequestInit & { json?: unknown } = {}, forceToken = false): Promise<Response> {
  const headers = new Headers(init.headers);
  if (init.json !== undefined) headers.set('Content-Type', 'application/json');
  await auth.authStateReady();
  const token = await auth.currentUser?.getIdToken(forceToken);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  return fetch(`${API_URL}${API_BASE_PATH}${path}`, { ...init, headers, body: init.json !== undefined ? JSON.stringify(init.json) : init.body });
}

async function toError(res: Response): Promise<ApiError> {
  const body = await res.json().catch(() => ({}));
  const message = Array.isArray(body.message) ? body.message.join(' ') : (body.message ?? res.statusText);
  return new ApiError(res.status, message, body.errorCode);
}

/** A JSON request to the API with the Firebase ID token; a refused token is renewed once. */
export async function api<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  let res = await send(path, init);
  if (res.status === 401 && auth.currentUser) res = await send(path, init, true);
  if (!res.ok) throw await toError(res);
  return (res.status === 204 ? undefined : await res.json()) as T;
}

const SIGN_IN_ERRORS: Record<string, string> = {
  'auth/invalid-credential': 'Wrong email or password.',
  'auth/too-many-requests': 'Too many attempts. Wait a few minutes and try again.',
  'auth/network-request-failed': "Can't reach Firebase. Check your connection.",
};

export async function signIn(email: string, password: string): Promise<void> {
  try {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  } catch (error) {
    const code = (error as { code?: string }).code ?? '';
    throw new ApiError(401, SIGN_IN_ERRORS[code] ?? 'Sign-in failed.', code);
  }
}

export async function signOut(): Promise<void> {
  await firebaseSignOut(auth).catch(() => undefined);
}

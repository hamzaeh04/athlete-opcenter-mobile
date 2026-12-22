import { API_BASE_PATH, API_URL } from './config';
import { signOut } from 'firebase/auth';

import { auth } from '../auth/firebase';

/** An error the API answered with, or a network failure (status 0). */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    /** The API's machine-readable code, e.g. "age_out_of_range", when it sends one. */
    readonly errorCode?: string,
    readonly body?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Worth sending again later (no connection, signed out, busy or failing server), as opposed to refused. */
export const isRetryable = (error: unknown) =>
  !(error instanceof ApiError) || [0, 401, 408, 429].includes(error.status) || error.status >= 500;

type SignedOutListener = () => void;
const signedOutListeners = new Set<SignedOutListener>();

/** Called when the session ends without the user asking (account disabled or deleted, password changed elsewhere). */
export function onSignedOut(listener: SignedOutListener) {
  signedOutListeners.add(listener);
  return () => {
    signedOutListeners.delete(listener);
  };
}

type Listener = () => void;
const subscriptionListeners = new Set<Listener>();

/** Called when the API says the trial or subscription has ended (403 `subscription_required`). */
export function onSubscriptionRequired(listener: Listener) {
  subscriptionListeners.add(listener);
  return () => {
    subscriptionListeners.delete(listener);
  };
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  /** Send the access token (default) or call a public route. */
  auth?: boolean;
}

async function send(path: string, { method = 'GET', body, auth = true }: RequestOptions, accessToken?: string) {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth && accessToken) headers.Authorization = `Bearer ${accessToken}`;
  // A weak connection can leave a request hanging for minutes: give up and treat it as offline.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(`${API_URL}${API_BASE_PATH}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: controller.signal });
  } catch {
    throw new ApiError(0, "Can't reach the server. Check your connection and try again.");
  } finally {
    clearTimeout(timer);
  }
}

const REQUEST_TIMEOUT_MS = 15_000;

async function toError(res: Response): Promise<ApiError> {
  const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  const raw = body.message;
  // Validation errors are a list of "field: problem" strings.
  const message = Array.isArray(raw) ? raw.map((m) => String(m).replace(/^[\w.]+: /, '')).join('\n') : String(raw ?? 'Something went wrong');
  return new ApiError(res.status, message, typeof body.errorCode === 'string' ? body.errorCode : undefined, body);
}

/**
 * The signed-in user's Firebase ID token (cached by Firebase for an hour;
 * `force` gets a new one). `null` when signed out. Offline with an expired
 * token, Firebase can't renew it: that's a network error, like any request.
 */
async function idToken(force = false): Promise<string | null> {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) return null;
  try {
    return await user.getIdToken(force);
  } catch (error) {
    if ((error as { code?: string }).code === 'auth/network-request-failed')
      throw new ApiError(0, "Can't reach the server. Check your connection and try again.");
    // Disabled, deleted, or signed out elsewhere: the session is over.
    await signOut(auth).catch(() => undefined);
    signedOutListeners.forEach((listener) => listener());
    return null;
  }
}

/** A JSON request to the API, with the Firebase ID token. A refused token is renewed once. */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const token = options.auth === false ? null : await idToken();
  let res = await send(path, options, token ?? undefined);
  if (res.status === 401 && token) {
    const renewed = await idToken(true);
    if (!renewed) throw new ApiError(401, 'Your session has ended. Please log in again.', 'signed_out');
    res = await send(path, options, renewed);
  }
  if (!res.ok) {
    const error = await toError(res);
    if (error.errorCode === 'subscription_required') subscriptionListeners.forEach((listener) => listener());
    throw error;
  }
  if (res.status === 202 || res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/** Signs out of Firebase on this device. */
export async function endSession(): Promise<void> {
  await signOut(auth).catch(() => undefined);
}

/** Whether Firebase has a signed-in user on this device (restored from storage at start). */
export const hasSession = async () => {
  await auth.authStateReady();
  return auth.currentUser !== null;
};

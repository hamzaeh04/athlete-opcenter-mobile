import { API_BASE_PATH, API_URL } from './config';
import { loadTokens, saveTokens, type TokenPair } from './tokens';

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

/** Called when the session ends without the user asking (refresh token expired or revoked). */
export function onSignedOut(listener: SignedOutListener) {
  signedOutListeners.add(listener);
  return () => {
    signedOutListeners.delete(listener);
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

// Refresh tokens work once: two parallel refreshes would look like theft and
// sign the user out, so every caller waits on the same refresh.
let refreshing: Promise<TokenPair | null> | null = null;

function refreshTokens(): Promise<TokenPair | null> {
  refreshing ??= (async () => {
    const current = await loadTokens();
    if (!current) return null;
    const res = await send('/v1/auth/token/refresh', { method: 'POST', body: { refreshToken: current.refreshToken }, auth: false });
    if (res.ok) {
      const next = (await res.json()) as TokenPair;
      await saveTokens(next);
      return next;
    }
    if (res.status === 401) {
      await saveTokens(null);
      signedOutListeners.forEach((listener) => listener());
      return null;
    }
    // A 5xx or 429: keep the session, the next request tries again.
    throw await toError(res);
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

/** A JSON request to the API. Renews an expired access token once, transparently. */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const tokens = options.auth === false ? null : await loadTokens();
  let res = await send(path, options, tokens?.accessToken);
  if (res.status === 401 && tokens) {
    const renewed = await refreshTokens();
    if (!renewed) throw new ApiError(401, 'Your session has ended. Please log in again.', 'signed_out');
    res = await send(path, options, renewed.accessToken);
  }
  if (!res.ok) throw await toError(res);
  if (res.status === 202 || res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

/** Stores a token pair the API just issued (sign-in, sign-up, social). */
export const startSession = (tokens: TokenPair) => saveTokens(tokens);

/** Ends the session on this device and revokes its refresh token on the server. */
export async function endSession(): Promise<void> {
  const tokens = await loadTokens();
  await saveTokens(null);
  if (tokens) {
    await send('/v1/auth/token/revoke', { method: 'POST', body: { refreshToken: tokens.refreshToken }, auth: false }).catch(() => undefined);
  }
}

export const hasSession = async () => (await loadTokens()) !== null;

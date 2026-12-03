/** The API's origin, per build mode: .env.development, .env.staging, .env.production. */
export const API_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:3000';
/** The server's base path: every route is under it (backend src/config/paths.ts). */
export const API_BASE_PATH = '/athlete-op';

interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export class ApiError extends Error {
  readonly status: number;
  readonly errorCode?: string;

  constructor(status: number, message: string, errorCode?: string) {
    super(message);
    this.status = status;
    this.errorCode = errorCode;
  }
}

// The tab's session only: closing the tab signs the admin out.
const STORAGE_KEY = 'aoc-admin-tokens';
let tokens: TokenPair | null = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null');

function saveTokens(next: TokenPair | null) {
  tokens = next;
  if (next) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  else sessionStorage.removeItem(STORAGE_KEY);
}

export const hasTokens = () => tokens !== null;

async function send(path: string, init: RequestInit & { json?: unknown } = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  if (init.json !== undefined) headers.set('Content-Type', 'application/json');
  if (tokens) headers.set('Authorization', `Bearer ${tokens.accessToken}`);
  return fetch(`${API_URL}${API_BASE_PATH}${path}`, { ...init, headers, body: init.json !== undefined ? JSON.stringify(init.json) : init.body });
}

async function toError(res: Response): Promise<ApiError> {
  const body = await res.json().catch(() => ({}));
  const message = Array.isArray(body.message) ? body.message.join(' ') : (body.message ?? res.statusText);
  return new ApiError(res.status, message, body.errorCode);
}

// One refresh at a time: refresh tokens work once, so two parallel refreshes would sign the admin out.
let refreshing: Promise<boolean> | null = null;
function refresh(): Promise<boolean> {
  refreshing ??= (async () => {
    if (!tokens) return false;
    const res = await send('/v1/auth/token/refresh', { method: 'POST', json: { refreshToken: tokens.refreshToken } });
    if (!res.ok) {
      saveTokens(null);
      return false;
    }
    saveTokens(await res.json());
    return true;
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

/** A JSON request to the API, refreshing the access token once if it expired. */
export async function api<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  let res = await send(path, init);
  if (res.status === 401 && tokens && (await refresh())) res = await send(path, init);
  if (!res.ok) throw await toError(res);
  return (res.status === 204 ? undefined : await res.json()) as T;
}

export async function signIn(email: string, password: string): Promise<void> {
  const res = await send('/v1/auth/token', { method: 'POST', json: { email, password } });
  if (!res.ok) throw await toError(res);
  saveTokens(await res.json());
}

export async function signOut(): Promise<void> {
  const current = tokens;
  saveTokens(null);
  if (current) await send('/v1/auth/token/revoke', { method: 'POST', json: { refreshToken: current.refreshToken } }).catch(() => undefined);
}

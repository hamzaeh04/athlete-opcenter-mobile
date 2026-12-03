import * as SecureStore from 'expo-secure-store';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  /** Seconds the access token lives. */
  expiresIn: number;
}

const KEY = 'aoc.session.tokens';
// Readable after the first unlock, so a refresh can happen while the phone is locked.
const OPTIONS: SecureStore.SecureStoreOptions = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK };

let cached: TokenPair | null | undefined;

/** The stored tokens, read from the keychain once and cached. */
export async function loadTokens(): Promise<TokenPair | null> {
  if (cached !== undefined) return cached;
  try {
    const raw = await SecureStore.getItemAsync(KEY, OPTIONS);
    cached = raw ? (JSON.parse(raw) as TokenPair) : null;
  } catch {
    // An unreadable entry (restored backup, changed keychain) means signed out.
    cached = null;
  }
  return cached;
}

export async function saveTokens(tokens: TokenPair | null): Promise<void> {
  cached = tokens;
  if (tokens) await SecureStore.setItemAsync(KEY, JSON.stringify(tokens), OPTIONS);
  else await SecureStore.deleteItemAsync(KEY, OPTIONS);
}

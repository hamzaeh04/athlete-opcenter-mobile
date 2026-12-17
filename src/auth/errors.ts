/** Firebase Auth's error codes, as messages an athlete can act on. */
const MESSAGES: Record<string, string> = {
  'auth/invalid-credential': 'That email and password don’t match. Try again or reset your password.',
  'auth/wrong-password': 'That email and password don’t match. Try again or reset your password.',
  'auth/user-not-found': 'That email and password don’t match. Try again or reset your password.',
  'auth/invalid-email': 'Enter a valid email address.',
  'auth/email-already-in-use': 'An account with this email already exists. Log in instead.',
  'auth/weak-password': 'Choose a stronger password (at least 8 characters, with a letter and a number).',
  'auth/too-many-requests': 'Too many attempts. Wait a few minutes and try again.',
  'auth/network-request-failed': "Can't reach the server. Check your connection and try again.",
  'auth/user-disabled': 'This account has been disabled. Contact support.',
  'auth/account-exists-with-different-credential':
    'This email already has an account with a different sign-in method. Log in with that method.',
  'auth/missing-email': 'Enter your email address.',
};

/** A Firebase Auth error turned into an `Error` with a readable message; other errors pass through. */
export function authError(error: unknown): unknown {
  const code = (error as { code?: string } | null)?.code;
  if (typeof code === 'string' && code.startsWith('auth/'))
    return Object.assign(new Error(MESSAGES[code] ?? 'Sign-in failed. Please try again.'), { code });
  return error;
}

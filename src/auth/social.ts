import { Platform } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';

import { GOOGLE_IOS_CLIENT_ID, GOOGLE_WEB_CLIENT_ID } from '../api/config';

export class SocialSignInUnavailable extends Error {}

/** Sign in with Apple exists on iOS only (Apple's own UI; not offered on Android). */
export async function isAppleSignInAvailable(): Promise<boolean> {
  return Platform.OS === 'ios' && (await AppleAuthentication.isAvailableAsync().catch(() => false));
}

/**
 * Apple's native sign-in. Resolves with the identity token and the raw nonce
 * for Firebase (Apple signs the token over the nonce's hash, which Firebase
 * checks, so a stolen token can't be replayed), plus the name Apple shares
 * only on the first sign-in; `null` if the user cancels.
 */
export async function appleCredential(): Promise<{ idToken: string; rawNonce: string; fullName: string | null } | null> {
  try {
    const rawNonce = Crypto.randomUUID();
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL],
      nonce: await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, rawNonce),
    });
    if (!credential.identityToken) throw new Error('Apple did not return an identity token');
    const parts = [credential.fullName?.givenName, credential.fullName?.familyName].filter(Boolean);
    return { idToken: credential.identityToken, rawNonce, fullName: parts.length ? parts.join(' ') : null };
  } catch (error) {
    if ((error as { code?: string }).code === 'ERR_REQUEST_CANCELED') return null;
    throw error;
  }
}

let googleConfigured = false;

/**
 * Google's native sign-in (Credential Manager on Android, Google Sign-In on
 * iOS). Resolves with the ID token for Firebase, `null` if the user cancels.
 * Loaded on demand: the native module only exists in development and store
 * builds made with the Google client IDs, not in Expo Go.
 */
export async function googleIdToken(): Promise<string | null> {
  if (!GOOGLE_WEB_CLIENT_ID || (Platform.OS === 'ios' && !GOOGLE_IOS_CLIENT_ID)) {
    throw new SocialSignInUnavailable('Google sign-in is not set up in this build yet.');
  }
  let google: typeof import('react-native-nitro-google-signin');
  try {
    google = await import('react-native-nitro-google-signin');
  } catch {
    throw new SocialSignInUnavailable('Google sign-in needs the AthleteOpCenter app build (not Expo Go).');
  }
  const { GoogleOneTapSignIn, isCancelledResponse, isNoSavedCredentialFoundResponse, isSuccessResponse, isErrorWithCode, statusCodes } = google;
  if (!googleConfigured) {
    GoogleOneTapSignIn.configure({ webClientId: GOOGLE_WEB_CLIENT_ID, iosClientId: GOOGLE_IOS_CLIENT_ID || null });
    googleConfigured = true;
  }
  try {
    await GoogleOneTapSignIn.checkPlayServices();
    let response = await GoogleOneTapSignIn.signIn();
    if (isNoSavedCredentialFoundResponse(response)) response = await GoogleOneTapSignIn.createAccount();
    if (isNoSavedCredentialFoundResponse(response)) response = await GoogleOneTapSignIn.presentExplicitSignIn();
    if (isCancelledResponse(response)) return null;
    if (isSuccessResponse(response) && response.data.idToken) return response.data.idToken;
    throw new Error('Google did not return an ID token');
  } catch (error) {
    if (isErrorWithCode(error) && error.code === statusCodes.SIGN_IN_CANCELLED) return null;
    throw error;
  }
}

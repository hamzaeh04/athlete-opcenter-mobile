import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getReactNativePersistence, initializeAuth, type Auth } from 'firebase/auth';
import Storage from 'expo-sqlite/kv-store';
import Constants from 'expo-constants';

/**
 * The app's Firebase project (the web app config from the Firebase console;
 * these values are public identifiers, not secrets). Set in .env.local for
 * development and in the build profiles for builds.
 */
const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

export const firebaseApp = initializeApp(config);

/**
 * Firebase Auth, kept signed in across restarts in the device's SQLite
 * key-value store (the same store the rest of the app's offline data uses).
 */
export const auth: Auth = initializeAuth(firebaseApp, {
  persistence: getReactNativePersistence(Storage),
});

/**
 * Development against the local Auth emulator: EXPO_PUBLIC_FIREBASE_EMULATOR=1
 * points it at the computer serving the JS bundle (port 9099), like the API.
 */
if (__DEV__ && process.env.EXPO_PUBLIC_FIREBASE_EMULATOR === '1') {
  const host = Constants.expoConfig?.hostUri?.split(':')[0] ?? 'localhost';
  connectAuthEmulator(auth, `http://${host}:9099`, { disableWarnings: true });
}

import type { Persistence } from 'firebase/auth';

/**
 * Firebase ships this for React Native only (the package's "react-native"
 * export, which Metro uses), but its type entry point is the browser's, so
 * TypeScript doesn't see it.
 */
declare module 'firebase/auth' {
  export function getReactNativePersistence(storage: {
    getItem(key: string): Promise<string | null>;
    setItem(key: string, value: string): Promise<void>;
    removeItem(key: string): Promise<void>;
  }): Persistence;
}

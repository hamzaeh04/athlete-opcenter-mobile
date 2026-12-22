import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';

import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  OAuthProvider,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
} from 'firebase/auth';

import { ApiError, endSession, hasSession, onSignedOut, onSubscriptionRequired } from '../api/client';
import { api } from '../api/endpoints';
import { authError } from '../auth/errors';
import { auth } from '../auth/firebase';
import type { ApiProfile, Me, OnboardingStep, ProfilePatch } from '../api/types';
import type { RootStackParamList } from '../navigation/types';
import { appleCredential, googleIdToken } from '../auth/social';
import { useOnboarding } from './onboarding';
import { deviceTimeZone } from './units';
import { readJson, removeKeys, writeJson } from '../sync/storage';
import { unregisterPush } from '../notifications/push';

/** The last account the API returned, so the app opens offline. */
const ME_CACHE = 'session.me';

export type SessionStatus = 'loading' | 'offline' | 'signedOut' | 'signedIn';

type Ctx = {
  status: SessionStatus;
  me: Me | null;
  /** The screen a signed-in athlete belongs on: the next onboarding step, or Main. */
  homeRoute: keyof RootStackParamList;
  signIn(email: string, password: string): Promise<keyof RootStackParamList>;
  signUp(email: string, password: string): Promise<keyof RootStackParamList>;
  /** `null` when the user cancelled the provider's sheet. */
  signInWithApple(): Promise<keyof RootStackParamList | null>;
  signInWithGoogle(): Promise<keyof RootStackParamList | null>;
  signOut(): Promise<void>;
  /** Firebase emails a link to choose a new password (its own page; then log in in the app). */
  sendPasswordReset(email: string): Promise<void>;
  retry(): void;
  acceptConsents(): Promise<void>;
  updateProfile(patch: ProfilePatch): Promise<ApiProfile>;
  completeOnboarding(): Promise<string[]>;
  /** Emails the code; `resend` asks for a new one (60 s apart). */
  sendEmailCode(resend?: boolean): ReturnType<typeof api.sendEmailCode>;
  /** Checks the code, refreshes the account, and returns where to go next. */
  verifyEmail(code: string): Promise<keyof RootStackParamList>;
  /** Loads the account from the API again (after a purchase, a deletion request…). */
  refresh(): Promise<Me | null>;
  /** Replaces the profile held in memory (optimistic updates). */
  setProfile(profile: ApiProfile): void;
};

const SessionContext = createContext<Ctx | null>(null);

const STEP_ROUTE: Record<OnboardingStep, keyof RootStackParamList> = {
  terms: 'Terms',
  sports: 'SportSelect',
  positions: 'PositionSelect',
  profile: 'AthleteProfile',
  goal: 'TrainingGoal',
  season: 'Season',
  build: 'Season',
};

/** An email/password athlete who hasn't entered the emailed code (Apple and Google arrive verified). */
export const needsEmailCode = (me: Me | null) => !!me && me.user.role === 'athlete' && !me.user.emailVerified;

export function routeFor(me: Me | null): keyof RootStackParamList {
  if (!me?.profile) return 'Login';
  if (needsEmailCode(me)) return 'VerifyEmail';
  if (me.profile.deletion) return 'DeletionScheduled';
  const step = me.profile.onboarding.nextStep;
  if (step) return STEP_ROUTE[step];
  return me.billing.premiumRequired && !me.billing.premium ? 'Paywall' : 'Main';
}

type Restored = { status: Exclude<SessionStatus, 'loading'>; me?: Me; /** From the device, not the API (offline start). */ cached?: boolean };

/** The stored session: the Firebase user on this device, then the account from the API. */
async function restoreSession(): Promise<Restored> {
  if (!(await hasSession())) return { status: 'signedOut' };
  try {
    let me = await api.me();
    if (!me.profile) {
      await endSession();
      return { status: 'signedOut' };
    }
    // Keep the athlete's time zone current: "today" and reminders follow it.
    const timezone = deviceTimeZone();
    // Profile writes wait until the email is confirmed (the API refuses them before); the code screen does it then.
    if (!needsEmailCode(me) && me.profile.timezone !== timezone) me = { ...me, profile: await api.updateProfile({ timezone }) };
    return { status: 'signedIn', me };
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 0)) return { status: 'signedOut' };
    // No connection: open with the account this phone saw last; workouts come from the offline pack.
    const cached = await readJson<Me | null>(ME_CACHE, null);
    return cached?.profile ? { status: 'signedIn', me: cached, cached: true } : { status: 'offline' };
  }
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const { hydrate, reset } = useOnboarding();
  const [status, setStatus] = useState<SessionStatus>('loading');
  const [me, setMe] = useState<Me | null>(null);
  const meRef = useRef<Me | null>(null);
  /** Opened from the device cache: check with the API again once there's a connection. */
  const stale = useRef(false);

  const applyMe = useCallback(
    (next: Me | null) => {
      meRef.current = next;
      setMe(next);
      if (next?.profile) hydrate(next.profile);
      if (next) writeJson(ME_CACHE, next).catch(() => undefined);
      else removeKeys([ME_CACHE]).catch(() => undefined);
    },
    [hydrate],
  );

  const applyProfile = useCallback(
    (profile: ApiProfile) => {
      if (meRef.current) applyMe({ ...meRef.current, profile });
      return profile;
    },
    [applyMe],
  );

  // The API refused a feature because the trial or subscription ended: reload the account so the app shows the paywall.
  useEffect(
    () =>
      onSubscriptionRequired(() => {
        api
          .me()
          .then((next) => next.profile && applyMe(next))
          .catch(() => undefined);
      }),
    [applyMe],
  );

  /** Applies what restoreSession() found. */
  const applyRestored = useCallback(
    (result: Restored) => {
      if (result.me) applyMe(result.me);
      stale.current = !!result.cached;
      setStatus(result.status);
    },
    [applyMe],
  );

  useEffect(() => {
    let active = true;
    restoreSession().then((result) => {
      if (active) applyRestored(result);
    });
    return () => {
      active = false;
    };
  }, [applyRestored]);

  const retry = useCallback(() => {
    setStatus('loading');
    restoreSession().then(applyRestored);
  }, [applyRestored]);

  // Started offline from the cache: refresh the account quietly once the API answers
  // (back in the foreground, or every 30 s while open).
  useEffect(() => {
    const recheck = () => {
      if (!stale.current) return;
      restoreSession().then((result) => {
        if (stale.current && !result.cached && result.status !== 'offline') applyRestored(result);
      });
    };
    // Back in the foreground while signed in: pick up subscription and deletion changes made elsewhere.
    const refetch = () => {
      if (stale.current || !meRef.current) return;
      api
        .me()
        .then((next) => meRef.current && next.profile && applyMe(next))
        .catch(() => undefined);
    };
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      recheck();
      refetch();
    });
    const interval = setInterval(recheck, 30_000);
    return () => {
      sub.remove();
      clearInterval(interval);
    };
  }, [applyRestored, applyMe]);

  useEffect(
    () =>
      onSignedOut(() => {
        applyMe(null);
        reset();
        setStatus('signedOut');
      }),
    [applyMe, reset],
  );

  /** Runs a Firebase sign-in, loads the account, and returns where to go next. */
  const begin = useCallback(
    async (signIn: () => Promise<unknown>) => {
      try {
        await signIn();
      } catch (error) {
        throw authError(error);
      }
      const current = await api.me();
      if (!current.profile) {
        // Admin accounts sign in to the web panel, not the app.
        await endSession();
        throw new ApiError(403, 'This account is for the admin panel. Sign in there instead.');
      }
      let profile = current.profile;
      // Before the email code is entered the API refuses profile writes: the time zone is saved after verifying.
      if (!needsEmailCode(current) && profile.timezone !== deviceTimeZone()) profile = await api.updateProfile({ timezone: deviceTimeZone() });
      const next = { ...current, profile };
      reset();
      applyMe(next);
      setStatus('signedIn');
      return routeFor(next);
    },
    [applyMe, reset],
  );

  const value = useMemo<Ctx>(
    () => ({
      status,
      me,
      homeRoute: routeFor(me),
      signIn: (email, password) => begin(() => signInWithEmailAndPassword(auth, email.trim(), password)),
      signUp: (email, password) => begin(() => createUserWithEmailAndPassword(auth, email.trim(), password)),
      signInWithApple: async () => {
        const credential = await appleCredential();
        if (!credential) return null;
        const route = await begin(() =>
          signInWithCredential(auth, new OAuthProvider('apple.com').credential({ idToken: credential.idToken, rawNonce: credential.rawNonce })),
        );
        // Apple shares the name only on the first sign-in: keep it for the profile step.
        if (credential.fullName && !meRef.current?.profile?.name) {
          applyProfile(await api.updateProfile({ name: credential.fullName.slice(0, 50) }));
        }
        return route;
      },
      signInWithGoogle: async () => {
        const idToken = await googleIdToken();
        return idToken ? begin(() => signInWithCredential(auth, GoogleAuthProvider.credential(idToken))) : null;
      },
      sendPasswordReset: async (email) => {
        try {
          await sendPasswordResetEmail(auth, email.trim());
        } catch (error) {
          // An unknown address answers the same as a known one: nobody learns who has an account.
          if ((error as { code?: string }).code === 'auth/user-not-found') return;
          throw authError(error);
        }
      },
      signOut: async () => {
        // This phone must stop getting the account's reminders; then Firebase forgets the sign-in.
        await unregisterPush();
        await endSession();
        applyMe(null);
        reset();
        setStatus('signedOut');
      },
      retry,
      acceptConsents: async () => {
        applyProfile(await api.acceptConsents());
      },
      updateProfile: async (patch) => applyProfile(await api.updateProfile(patch)),
      sendEmailCode: (resend = false) => api.sendEmailCode(resend),
      verifyEmail: async (code) => {
        await api.verifyEmail(code);
        let next = await api.me();
        // Now allowed: keep "today" and reminders in the athlete's time zone.
        if (next.profile && next.profile.timezone !== deviceTimeZone()) {
          next = { ...next, profile: await api.updateProfile({ timezone: deviceTimeZone() }) };
        }
        applyMe(next);
        return routeFor(next);
      },
      refresh: async () => {
        try {
          const next = await api.me();
          applyMe(next);
          return next;
        } catch (error) {
          if (error instanceof ApiError && error.status === 0) return meRef.current;
          throw error;
        }
      },
      setProfile: (profile) => applyProfile(profile),
      completeOnboarding: async () => {
        const result = await api.completeOnboarding();
        applyProfile(result.profile);
        return result.buildSteps;
      },
    }),
    [status, me, begin, applyMe, applyProfile, reset, retry],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside SessionProvider');
  return ctx;
}

/** A message to show for a failed call. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError || error instanceof Error) return error.message;
  return 'Something went wrong. Please try again.';
}

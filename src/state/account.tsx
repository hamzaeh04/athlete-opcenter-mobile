import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { ApiError } from '../api/client';
import { api } from '../api/endpoints';
import type { ApiInboxItem, ApiNotificationPrefs, ApiPlan, EntitlementStatus } from '../api/types';
import { configurePurchases, hasEntitlement, loadOffers, logOutPurchases, purchase as buyOffer, purchasesAvailable, restorePurchases as restoreInStore, type PlanOffer } from '../billing/purchases';
import { registerForPush } from '../notifications/push';
import { useSession } from './session';

export type Plan = 'annual' | 'monthly';
export type SubStatus = EntitlementStatus;

export type NotificationPrefs = {
  workout: boolean;
  reminderTime: Date;
  gameDay: boolean;
  calendar: boolean;
  threeRM: boolean;
};

type State = {
  email: string;
  plan: Plan | null;
  status: SubStatus;
  /** When the current period ends (renewal, or the end of access after a cancellation). */
  renewsOn: Date | null;
  /** app_store, play_store, admin… from the API. */
  store: string | null;
  /** Whether the API treats this account as subscribed (a free trial counts). */
  premium: boolean;
  /** Whether the API refuses premium features without a subscription. */
  premiumRequired: boolean;
  notifications: NotificationPrefs;
  deletionOn: Date | null;
};

type Ctx = {
  state: State;
  setNotifications: (patch: Partial<NotificationPrefs>) => Promise<void>;
  /** Schedules the deletion; throws with `errorCode` "reauth_required" when the sign-in is too old. */
  scheduleDeletion: () => Promise<Date>;
  restore: () => Promise<void>;
  /** The store's plans; `null` until loaded, `[]` when purchases aren't available in this build. */
  offers: PlanOffer[] | null;
  loadOffers: () => Promise<PlanOffer[]>;
  /** Runs the store purchase; 'cancelled' when the athlete backs out. */
  /** 'pending': the store accepted the purchase but the server hasn't confirmed it yet (checking continues in the background). */
  purchase: (plan: Plan) => Promise<'done' | 'pending' | 'cancelled'>;
  /** Restores store purchases on this account; true when a subscription was found. */
  restorePurchases: () => Promise<boolean>;
  /** The bell: unread reminders, refreshed on focus. */
  unread: number;
  inbox: ApiInboxItem[];
  refreshInbox: () => Promise<void>;
  markRead: (ids: string[] | 'all') => Promise<void>;
};

const AccountContext = createContext<Ctx | null>(null);

const toApiPlan = (plan: Plan): ApiPlan => (plan === 'annual' ? 'yearly' : 'monthly');
const fromApiPlan = (plan: ApiPlan | null): Plan | null => (plan === 'yearly' ? 'annual' : plan === 'monthly' ? 'monthly' : null);

/** "17:00" → today at 17:00 local, for the time picker. */
export function timeToDate(hhmm: string): Date {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d;
}
export const dateToTime = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

const toPrefs = (p: ApiNotificationPrefs): NotificationPrefs => ({ ...p, reminderTime: timeToDate(p.reminderTime) });

const DEFAULT_PREFS: ApiNotificationPrefs = { workout: true, reminderTime: '17:00', gameDay: true, calendar: true, threeRM: true };

/** The store confirmed a purchase; the API learns of it from RevenueCat's webhook, normally within seconds. */
const WEBHOOK_WAIT_TRIES = 8;
const WEBHOOK_WAIT_MS = 1500;
/** After the first wait, keep checking in the background (about 2 more minutes). */
const WEBHOOK_LATE_TRIES = 24;
const WEBHOOK_LATE_MS = 5000;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function AccountProvider({ children }: { children: ReactNode }) {
  const { me, status: sessionStatus, setProfile, refresh } = useSession();
  const [offers, setOffers] = useState<PlanOffer[] | null>(null);
  // Kept with the account it belongs to, so another sign-in starts empty without a reset step.
  const [inboxState, setInboxState] = useState<{ userId: string | null; items: ApiInboxItem[]; unread: number }>({ userId: null, items: [], unread: 0 });
  const userId = me?.user.id ?? null;
  const { inbox, unread } = useMemo(
    () => (inboxState.userId === userId ? { inbox: inboxState.items, unread: inboxState.unread } : { inbox: [] as ApiInboxItem[], unread: 0 }),
    [inboxState, userId],
  );
  const signedIn = sessionStatus === 'signedIn' && !!userId;

  // Each account signs in to RevenueCat and registers this phone for reminders.
  useEffect(() => {
    if (!signedIn) return;
    configurePurchases(userId).catch(() => undefined);
    registerForPush(true).catch(() => undefined);
    return () => {
      logOutPurchases().catch(() => undefined);
    };
  }, [signedIn, userId]);

  const refreshInbox = useCallback(async () => {
    if (!signedIn) return;
    try {
      const result = await api.inbox();
      setInboxState({ userId, items: result.items, unread: result.unread });
    } catch {
      // Offline: keep what we have.
    }
  }, [signedIn, userId]);

  useEffect(() => {
    if (!signedIn) return;
    let active = true;
    const load = () =>
      api
        .inbox()
        .then((result) => {
          if (active) setInboxState({ userId, items: result.items, unread: result.unread });
        })
        .catch(() => undefined); // offline: keep what we have
    load();
    const sub = AppState.addEventListener('change', (st) => st === 'active' && load());
    return () => {
      active = false;
      sub.remove();
    };
  }, [signedIn, userId]);

  const loading = useRef<Promise<PlanOffer[]> | null>(null);
  const loadOffersOnce = useCallback(() => {
    if (!purchasesAvailable) {
      setOffers([]);
      return Promise.resolve([]);
    }
    loading.current ??= loadOffers()
      .then((list) => {
        setOffers(list);
        return list;
      })
      .catch((error) => {
        loading.current = null;
        throw error;
      });
    return loading.current;
  }, []);

  const state = useMemo<State>(() => {
    const profile = me?.profile ?? null;
    const billing = me?.billing;
    const ent = billing?.entitlement;
    return {
      email: me?.user.email ?? '',
      plan: fromApiPlan(ent?.plan ?? null),
      status: ent?.status ?? 'none',
      renewsOn: ent?.expiresAt ? new Date(ent.expiresAt) : null,
      store: ent?.store ?? null,
      premium: billing?.premium ?? false,
      premiumRequired: billing?.premiumRequired ?? false,
      notifications: toPrefs(profile?.notifications ?? DEFAULT_PREFS),
      deletionOn: profile?.deletion ? new Date(profile.deletion.purgeAt) : null,
    };
  }, [me]);

  const value = useMemo<Ctx>(
    () => ({
      state,
      setNotifications: async (patch) => {
        const current = me?.profile;
        if (!current) return;
        const apiPatch: Partial<ApiNotificationPrefs> = { ...patch, reminderTime: patch.reminderTime ? dateToTime(patch.reminderTime) : undefined };
        if (apiPatch.reminderTime === undefined) delete apiPatch.reminderTime;
        // Shown at once; the API's answer replaces it (or the old value comes back on failure).
        setProfile({ ...current, notifications: { ...current.notifications, ...apiPatch } });
        try {
          const saved = await api.updateNotifications(apiPatch);
          setProfile({ ...current, notifications: saved });
        } catch (error) {
          setProfile(current);
          throw error;
        }
      },
      scheduleDeletion: async () => {
        const deletion = await api.scheduleDeletion();
        await refresh();
        return new Date(deletion.purgeAt);
      },
      restore: async () => {
        await api.cancelDeletion();
        await refresh();
      },
      offers,
      loadOffers: loadOffersOnce,
      purchase: async (plan) => {
        const list = offers ?? (await loadOffersOnce());
        const offer = list.find((o) => o.plan === toApiPlan(plan));
        if (!offer) throw new ApiError(0, 'That plan is not available right now.');
        const info = await buyOffer(offer);
        if (!info) return 'cancelled';
        // The webhook will say the same shortly; sync so the app doesn't wait for it.
        await api.syncBilling().catch(() => undefined);
        // Without the server's own check (no RevenueCat secret key), wait for the webhook so the paywall doesn't reappear.
        let next = await refresh();
        for (let i = 0; i < WEBHOOK_WAIT_TRIES && !next?.billing.premium; i++) {
          await sleep(WEBHOOK_WAIT_MS);
          next = await refresh();
        }
        if (next?.billing.premium || !next?.billing.premiumRequired) return 'done';
        // Slow webhook: tell the athlete, and keep checking for a while longer.
        void (async () => {
          for (let i = 0; i < WEBHOOK_LATE_TRIES; i++) {
            await sleep(WEBHOOK_LATE_MS);
            const later = await refresh().catch(() => null);
            if (later?.billing.premium) return;
          }
        })();
        return 'pending';
      },
      restorePurchases: async () => {
        const info = await restoreInStore();
        await api.syncBilling().catch(() => undefined);
        let next = await refresh();
        const inStore = hasEntitlement(info);
        for (let i = 0; inStore && i < WEBHOOK_WAIT_TRIES && !next?.billing.premium; i++) {
          await sleep(WEBHOOK_WAIT_MS);
          next = await refresh();
        }
        return inStore || (next?.billing.premium ?? false);
      },
      unread,
      inbox,
      refreshInbox,
      markRead: async (ids) => {
        setInboxState((st) => ({
          ...st,
          items: st.items.map((i) => (ids === 'all' || ids.includes(i.id) ? { ...i, read: true } : i)),
          unread: ids === 'all' ? 0 : Math.max(0, st.unread - ids.length),
        }));
        await api.markInboxRead(ids).catch(() => undefined);
      },
    }),
    [state, me, offers, unread, inbox, setProfile, refresh, loadOffersOnce, refreshInbox],
  );
  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount() {
  const ctx = useContext(AccountContext);
  if (!ctx) throw new Error('useAccount must be used inside AccountProvider');
  return ctx;
}

export const longDate = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

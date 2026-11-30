import { createContext, ReactNode, useContext, useMemo, useState } from 'react';

export type Plan = 'annual' | 'monthly';
export type SubStatus = 'active' | 'grace' | 'cancelled' | 'none';

export const PRICES: Record<Plan, { perMonth: number; billed: string }> = {
  annual: { perMonth: 9.99, billed: 'Billed annually ($119.88 / year)' },
  monthly: { perMonth: 14.99, billed: 'Billed monthly' },
};

export type NotificationPrefs = {
  workout: boolean;
  reminderTime: Date;
  gameDay: boolean;
  calendar: boolean;
  threeRM: boolean;
};

type State = {
  email: string;
  plan: Plan;
  status: SubStatus;
  renewsOn: Date;
  notifications: NotificationPrefs;
  deletionOn: Date | null;
};

function fivePm() {
  const d = new Date();
  d.setHours(17, 0, 0, 0);
  return d;
}

const initial: State = {
  email: 'maya.torres@email.com',
  plan: 'annual',
  status: 'active',
  renewsOn: (() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + 1);
    return d;
  })(),
  notifications: { workout: true, reminderTime: fivePm(), gameDay: true, calendar: true, threeRM: false },
  deletionOn: null,
};

const DELETION_GRACE_DAYS = 30;

type Ctx = {
  state: State;
  setNotifications: (patch: Partial<NotificationPrefs>) => void;
  subscribe: (plan: Plan) => void;
  cancel: () => void;
  scheduleDeletion: () => Date;
  restore: () => void;
};

const AccountContext = createContext<Ctx | null>(null);

export function AccountProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(initial);
  const value = useMemo<Ctx>(
    () => ({
      state,
      setNotifications: (patch) => setState((s) => ({ ...s, notifications: { ...s.notifications, ...patch } })),
      // Purchases are local until the App Store / Play billing integration is added.
      subscribe: (plan) => setState((s) => ({ ...s, plan, status: 'active' })),
      cancel: () => setState((s) => ({ ...s, status: 'cancelled' })),
      scheduleDeletion: () => {
        const d = new Date();
        d.setDate(d.getDate() + DELETION_GRACE_DAYS);
        setState((s) => ({ ...s, deletionOn: d }));
        return d;
      },
      restore: () => setState((s) => ({ ...s, deletionOn: null })),
    }),
    [state],
  );
  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount() {
  const ctx = useContext(AccountContext);
  if (!ctx) throw new Error('useAccount must be used inside AccountProvider');
  return ctx;
}

export const longDate = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

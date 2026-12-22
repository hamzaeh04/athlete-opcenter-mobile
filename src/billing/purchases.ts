import { Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import type { CustomerInfo, PurchasesPackage } from 'react-native-purchases';

import type { ApiPlan } from '../api/types';

/**
 * RevenueCat public SDK keys (safe in the app; the secret key stays on the
 * server). The Test Store key works in development builds; the Apple and
 * Google keys arrive with the store accounts.
 */
const KEYS = {
  ios: process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY ?? '',
  android: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY ?? '',
  test: process.env.EXPO_PUBLIC_REVENUECAT_TEST_KEY ?? '',
};
export const ENTITLEMENT_ID = process.env.EXPO_PUBLIC_REVENUECAT_ENTITLEMENT ?? 'athlete_op_center_pro';

/** A plan as the paywall shows it: the store's own price text. */
export interface PlanOffer {
  plan: ApiPlan;
  priceString: string;
  /** Monthly equivalent for the yearly plan ("$8.33"), from the store price. */
  perMonthString: string;
  /** "7 days" when the store offers a free trial on this product. */
  trial: string | null;
  pkg: PurchasesPackage;
}

export class PurchasesUnavailable extends Error {}

const storeKey = () => (__DEV__ && KEYS.test ? KEYS.test : Platform.OS === 'ios' ? KEYS.ios : KEYS.android);

/** The native module is missing in Expo Go, and useless without a key. */
export const purchasesAvailable = Constants.executionEnvironment !== ExecutionEnvironment.StoreClient && Platform.OS !== 'web' && !!storeKey();

let sdk: typeof import('react-native-purchases').default | null = null;
let configuredFor: string | null = null;
/** Resolves once configurePurchases has run, so offerings are never requested before the SDK exists. */
let configuring: Promise<void> | null = null;
let markConfigured: (() => void) | null = null;
const configured = () => {
  configuring ??= new Promise<void>((resolve) => {
    markConfigured = resolve;
  });
  return configuring;
};

async function load() {
  if (!purchasesAvailable) throw new PurchasesUnavailable('Purchases need the AthleteOpCenter app build with its store keys.');
  if (!sdk) {
    const mod = await import('react-native-purchases');
    sdk = mod.default;
  }
  return sdk;
}

/** Signs this device in to RevenueCat as the athlete (the API matches on the Firebase uid). */
export async function configurePurchases(userId: string): Promise<void> {
  if (!purchasesAvailable) return;
  const Purchases = await load();
  if (configuredFor === null) {
    Purchases.configure({ apiKey: storeKey(), appUserID: userId });
    configuredFor = userId;
    // Android finishes configuring on another thread; offerings asked for before then fail.
    for (let i = 0; i < 100 && !(await Purchases.isConfigured()); i++) await new Promise((r) => setTimeout(r, 50));
  } else if (configuredFor !== userId) {
    await Purchases.logIn(userId);
    configuredFor = userId;
  }
  configured();
  markConfigured?.();
}

export async function logOutPurchases(): Promise<void> {
  if (!purchasesAvailable || configuredFor === null) return;
  const Purchases = await load();
  await Purchases.logOut().catch(() => undefined);
  configuredFor = null;
}

const money = (amount: number, priceString: string) => {
  const symbol = priceString.replace(/[\d.,\s]/g, '') || '$';
  return `${symbol}${amount.toFixed(2)}`;
};

const trialText = (pkg: PurchasesPackage): string | null => {
  const intro = pkg.product.introPrice;
  if (!intro || intro.price !== 0) return null;
  const n = intro.periodNumberOfUnits;
  const unit = intro.periodUnit.toLowerCase();
  return `${n} ${unit}${n === 1 ? '' : 's'}`;
};

/** The current offering's monthly and yearly packages, as set up in the RevenueCat dashboard. */
export async function loadOffers(): Promise<PlanOffer[]> {
  const Purchases = await load();
  await configured();
  const offerings = await Purchases.getOfferings();
  const packages = offerings.current?.availablePackages ?? [];
  const offers: PlanOffer[] = [];
  for (const pkg of packages) {
    const plan: ApiPlan | null = pkg.packageType === 'ANNUAL' ? 'yearly' : pkg.packageType === 'MONTHLY' ? 'monthly' : null;
    if (!plan) continue;
    const price = pkg.product.price;
    offers.push({
      plan,
      priceString: pkg.product.priceString,
      perMonthString: plan === 'yearly' ? money(price / 12, pkg.product.priceString) : pkg.product.priceString,
      trial: trialText(pkg),
      pkg,
    });
  }
  return offers.sort((a) => (a.plan === 'yearly' ? -1 : 1));
}

/** Runs the store's purchase sheet. Resolves `null` when the athlete cancels. */
export async function purchase(offer: PlanOffer): Promise<CustomerInfo | null> {
  const Purchases = await load();
  await configured();
  try {
    const { customerInfo } = await Purchases.purchasePackage(offer.pkg);
    return customerInfo;
  } catch (error) {
    if ((error as { userCancelled?: boolean }).userCancelled) return null;
    throw error;
  }
}

export async function restorePurchases(): Promise<CustomerInfo> {
  const Purchases = await load();
  await configured();
  return Purchases.restorePurchases();
}

export const hasEntitlement = (info: CustomerInfo) => ENTITLEMENT_ID in info.entitlements.active;

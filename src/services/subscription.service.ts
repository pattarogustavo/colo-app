import { Platform } from 'react-native';
import Purchases, { LOG_LEVEL } from 'react-native-purchases';
import * as ProfileRepo from '../repositories/profile.repository';
import i18n from '../i18n';
import type { Subscription, SubscriptionStatus } from '../types';

/**
 * Único lugar que conhece o RevenueCat (mesmo desenho do Valura):
 *  - STATUS vem da tabela `subscriptions` no Supabase, atualizada pelo
 *    webhook do RevenueCat (supabase/functions/revenuecat-webhook).
 *  - AÇÕES (comprar, restaurar) falam direto com o SDK.
 */

const ACTIVE_STATUSES: SubscriptionStatus[] = ['trialing', 'active', 'cancelled', 'billing_issue', 'grace_period'];
export const REVENUECAT_ENTITLEMENT_ID = 'premium';

let configured = false;

export function configureSDK(): void {
  if (configured) return;
  const apiKey = Platform.select({
    ios:     process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY,
    android: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY,
    default: undefined,
  });
  if (!apiKey) {
    if (__DEV__) console.warn('[Subscription] Sem chave do RevenueCat: compras desativadas neste build.');
    return;
  }
  try {
    Purchases.configure({ apiKey });
    if (__DEV__) Purchases.setLogLevel(LOG_LEVEL.DEBUG);
    configured = true;
  } catch (e) {
    if (__DEV__) console.warn('[Subscription] configureSDK falhou:', e);
  }
}

export function isConfigured(): boolean {
  return configured;
}

export async function identifyUser(userId: string): Promise<void> {
  if (!configured) return;
  try { await Purchases.logIn(userId); } catch (e) { if (__DEV__) console.warn(e); }
}

export async function resetIdentity(): Promise<void> {
  if (!configured) return;
  try { await Purchases.logOut(); } catch (e) { if (__DEV__) console.warn(e); }
}

export async function getSubscription(userId: string): Promise<Subscription | null> {
  const r = await ProfileRepo.getSubscription(userId);
  return r.ok ? r.data : null;
}

export function hasPremiumAccess(subscription: Subscription | null): boolean {
  if (!subscription) return false;
  if (!ACTIVE_STATUSES.includes(subscription.status)) return false;
  if (subscription.expires_at && new Date(subscription.expires_at).getTime() < Date.now()) return false;
  return true;
}

export interface Plan {
  id: string;
  title: string;
  price: string;
}

export async function getPlans(): Promise<Plan[]> {
  if (!configured) return [];
  try {
    const offerings = await Purchases.getOfferings();
    return (offerings.current?.availablePackages ?? []).map((p) => ({
      id: p.product.identifier,
      title: p.product.title,
      price: p.product.priceString,
    }));
  } catch {
    return [];
  }
}

export async function startPurchase(productId?: string): Promise<{ ok: boolean; error?: string }> {
  if (!configured) return { ok: false, error: i18n.t('premium.errors.notConfigured') };
  try {
    const offerings = await Purchases.getOfferings();
    const available = offerings.current?.availablePackages ?? [];
    const pkg = productId ? available.find((p) => p.product.identifier === productId) : available[0];
    if (!pkg) return { ok: false, error: i18n.t('premium.errors.noPlans') };
    await Purchases.purchasePackage(pkg);
    return { ok: true };
  } catch (e: any) {
    if (e?.userCancelled) return { ok: false, error: i18n.t('premium.errors.cancelled') };
    return { ok: false, error: e?.message ?? i18n.t('premium.errors.failed') };
  }
}

export async function restorePurchases(): Promise<{ ok: boolean; error?: string }> {
  if (!configured) return { ok: false, error: i18n.t('premium.errors.notConfigured') };
  try {
    const info = await Purchases.restorePurchases();
    if (!info.entitlements.active[REVENUECAT_ENTITLEMENT_ID]) {
      return { ok: false, error: i18n.t('premium.errors.nothingToRestore') };
    }
    return { ok: true };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? i18n.t('premium.errors.failed') };
  }
}

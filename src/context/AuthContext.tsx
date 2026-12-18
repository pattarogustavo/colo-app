import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import * as AppleAuthentication from 'expo-apple-authentication';
import type { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import * as ProfileRepo from '../repositories/profile.repository';
import * as DocumentsRepo from '../repositories/documents.repository';
import * as Subscription from '../services/subscription.service';
import type { Profile, Subscription as Sub, UserRole } from '../types';

export interface SignUpInput {
  email: string;
  password: string;
  fullName: string;
  role: UserRole;
  healthConsent: boolean;
  crm?: string;
  crmUf?: string;
  specialty?: string;
}

interface AuthContextValue {
  user: User | null;
  profile: Profile | null;
  subscription: Sub | null;
  isPremium: boolean;
  initialized: boolean;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (input: SignUpInput) => Promise<{ error?: string; needsConfirmation?: boolean }>;
  signInWithApple: () => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<{ error?: string }>;
  refreshProfile: () => Promise<void>;
  refreshSubscription: () => Promise<void>;
  deleteAccount: () => Promise<{ error?: string }>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function mapAuthError(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes('invalid login credentials')) return 'auth.errors.invalidCredentials';
  if (m.includes('already registered')) return 'auth.errors.emailTaken';
  if (m.includes('password should be')) return 'auth.errors.weakPassword';
  if (m.includes('email not confirmed')) return 'auth.errors.emailNotConfirmed';
  if (m.includes('network')) return 'auth.errors.network';
  return 'auth.errors.unknown';
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [subscription, setSubscription] = useState<Sub | null>(null);
  const [initialized, setInitialized] = useState(false);

  const loadUserData = useCallback(async (u: User | null) => {
    if (!u) {
      setProfile(null);
      setSubscription(null);
      return;
    }
    const [p, s] = await Promise.all([ProfileRepo.getProfile(u.id), Subscription.getSubscription(u.id)]);
    setProfile(p.ok ? p.data : null);
    setSubscription(s);
    Subscription.identifyUser(u.id);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      const u = data.session?.user ?? null;
      setUser(u);
      await loadUserData(u);
      setInitialized(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user ?? null;
      setUser(u);
      // fora do callback para não travar o lock do auth
      setTimeout(() => loadUserData(u), 0);
    });
    return () => sub.subscription.unsubscribe();
  }, [loadUserData]);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    return error ? { error: mapAuthError(error.message) } : {};
  }, []);

  const signUp = useCallback(async (input: SignUpInput) => {
    const { data, error } = await supabase.auth.signUp({
      email: input.email.trim(),
      password: input.password,
      options: {
        data: {
          full_name: input.fullName.trim(),
          role: input.role,
          health_consent: input.healthConsent,
          crm: input.crm?.trim(),
          crm_uf: input.crmUf?.trim(),
          specialty: input.specialty,
        },
      },
    });
    if (error) return { error: mapAuthError(error.message) };
    return { needsConfirmation: !data.session };
  }, []);

  const signInWithApple = useCallback(async () => {
    try {
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });
      if (!credential.identityToken) return { error: 'auth.errors.unknown' };
      const { data, error } = await supabase.auth.signInWithIdToken({ provider: 'apple', token: credential.identityToken });
      if (error) return { error: mapAuthError(error.message) };
      // A Apple só manda o nome no primeiro login.
      const name = [credential.fullName?.givenName, credential.fullName?.familyName].filter(Boolean).join(' ');
      if (name && data.user) await ProfileRepo.updateProfile(data.user.id, { full_name: name });
      return {};
    } catch (e: any) {
      if (e?.code === 'ERR_REQUEST_CANCELED') return {};
      return { error: 'auth.errors.unknown' };
    }
  }, []);

  const signOut = useCallback(async () => {
    await Subscription.resetIdentity();
    await supabase.auth.signOut();
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
    return error ? { error: mapAuthError(error.message) } : {};
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!user) return;
    const p = await ProfileRepo.getProfile(user.id);
    if (p.ok) setProfile(p.data);
  }, [user]);

  const refreshSubscription = useCallback(async () => {
    if (!user) return;
    setSubscription(await Subscription.getSubscription(user.id));
  }, [user]);

  const deleteAccount = useCallback(async () => {
    if (!user) return { error: 'auth.errors.unknown' };
    try {
      if (profile?.role === 'mother') await DocumentsRepo.deleteAllFiles(user.id);
      const { error } = await supabase.rpc('delete_my_account');
      if (error) return { error: error.message };
      await signOut();
      return {};
    } catch (e: any) {
      return { error: e?.message ?? 'auth.errors.unknown' };
    }
  }, [user, profile, signOut]);

  return (
    <AuthContext.Provider
      value={{
        user, profile, subscription, initialized,
        isPremium: Subscription.hasPremiumAccess(subscription),
        signIn, signUp, signInWithApple, signOut, sendPasswordReset,
        refreshProfile, refreshSubscription, deleteAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

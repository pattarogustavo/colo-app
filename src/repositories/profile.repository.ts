import { supabase } from '../lib/supabase';
import { wrap } from './helpers';
import type { Profile, Result, Subscription } from '../types';

export async function getProfile(userId: string): Promise<Result<Profile | null>> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
  return wrap(data as Profile | null, error);
}

export async function updateProfile(userId: string, patch: Partial<Pick<Profile, 'full_name' | 'crm' | 'crm_uf' | 'specialty' | 'health_consent_at'>>): Promise<Result<null>> {
  const { error } = await supabase.from('profiles').update(patch).eq('id', userId);
  return wrap(null, error);
}

export async function getSubscription(userId: string): Promise<Result<Subscription | null>> {
  const { data, error } = await supabase.from('subscriptions').select('*').eq('user_id', userId).maybeSingle();
  return wrap(data as Subscription | null, error);
}

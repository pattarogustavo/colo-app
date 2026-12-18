import { supabase } from '../lib/supabase';
import { wrap } from './helpers';
import type { RecommendedDoctor, Result } from '../types';

export async function listRecommendedDoctors(): Promise<Result<RecommendedDoctor[]>> {
  const { data, error } = await supabase
    .from('recommended_doctors').select('*')
    .order('sponsored', { ascending: false })
    .order('name', { ascending: true });
  return wrap((data ?? []) as RecommendedDoctor[], error);
}

import type { PostgrestError } from '@supabase/supabase-js';
import type { Result } from '../types';

export function wrap<T>(data: T, error: PostgrestError | null): Result<T> {
  if (error) return { ok: false, error: error.message };
  return { ok: true, data };
}

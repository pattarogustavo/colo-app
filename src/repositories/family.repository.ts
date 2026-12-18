import { supabase } from '../lib/supabase';
import { wrap } from './helpers';
import type { Baby, BabyCheck, ExamCheck, GrowthMeasurement, Pregnancy, Result, Sex } from '../types';

// ─── GESTAÇÃO ───────────────────────────────────────────────────────────────

export async function getActivePregnancy(motherId: string): Promise<Result<Pregnancy | null>> {
  const { data, error } = await supabase
    .from('pregnancies').select('*')
    .eq('mother_id', motherId).eq('status', 'active')
    .order('created_at', { ascending: false }).limit(1).maybeSingle();
  return wrap(data as Pregnancy | null, error);
}

export async function createPregnancy(motherId: string, dueDate: string, lmpDate: string | null): Promise<Result<Pregnancy>> {
  const { data, error } = await supabase
    .from('pregnancies').insert({ mother_id: motherId, due_date: dueDate, lmp_date: lmpDate })
    .select().single();
  return wrap(data as Pregnancy, error);
}

export async function updatePregnancy(id: string, patch: Partial<Pick<Pregnancy, 'due_date' | 'lmp_date' | 'status'>>): Promise<Result<null>> {
  const { error } = await supabase.from('pregnancies').update(patch).eq('id', id);
  return wrap(null, error);
}

// ─── BEBÊS ──────────────────────────────────────────────────────────────────

export async function listBabies(motherId: string): Promise<Result<Baby[]>> {
  const { data, error } = await supabase
    .from('babies').select('*').eq('mother_id', motherId).order('birth_date', { ascending: false });
  return wrap((data ?? []) as Baby[], error);
}

export async function createBaby(motherId: string, input: { name: string; birth_date: string; sex: Sex }): Promise<Result<Baby>> {
  const { data, error } = await supabase
    .from('babies').insert({ mother_id: motherId, ...input }).select().single();
  return wrap(data as Baby, error);
}

export async function updateBaby(id: string, patch: Partial<Pick<Baby, 'name' | 'birth_date' | 'sex'>>): Promise<Result<null>> {
  const { error } = await supabase.from('babies').update(patch).eq('id', id);
  return wrap(null, error);
}

// ─── EXAMES DO PRÉ-NATAL ────────────────────────────────────────────────────

export async function listExamChecks(pregnancyId: string): Promise<Result<ExamCheck[]>> {
  const { data, error } = await supabase.from('exam_checks').select('*').eq('pregnancy_id', pregnancyId);
  return wrap((data ?? []) as ExamCheck[], error);
}

export async function setExamDone(motherId: string, pregnancyId: string, examKey: string, done: boolean): Promise<Result<null>> {
  if (done) {
    const { error } = await supabase.from('exam_checks')
      .upsert({ mother_id: motherId, pregnancy_id: pregnancyId, exam_key: examKey }, { onConflict: 'pregnancy_id,exam_key' });
    return wrap(null, error);
  }
  const { error } = await supabase.from('exam_checks').delete().eq('pregnancy_id', pregnancyId).eq('exam_key', examKey);
  return wrap(null, error);
}

// ─── TESTES E VACINAS DO BEBÊ ───────────────────────────────────────────────

export async function listBabyChecks(babyId: string): Promise<Result<BabyCheck[]>> {
  const { data, error } = await supabase.from('baby_checks').select('*').eq('baby_id', babyId);
  return wrap((data ?? []) as BabyCheck[], error);
}

export async function setBabyItemDone(motherId: string, babyId: string, itemKey: string, done: boolean): Promise<Result<null>> {
  if (done) {
    const { error } = await supabase.from('baby_checks')
      .upsert({ mother_id: motherId, baby_id: babyId, item_key: itemKey }, { onConflict: 'baby_id,item_key' });
    return wrap(null, error);
  }
  const { error } = await supabase.from('baby_checks').delete().eq('baby_id', babyId).eq('item_key', itemKey);
  return wrap(null, error);
}

// ─── CRESCIMENTO ────────────────────────────────────────────────────────────

export async function listMeasurements(babyId: string): Promise<Result<GrowthMeasurement[]>> {
  const { data, error } = await supabase
    .from('growth_measurements').select('*').eq('baby_id', babyId).order('measured_at', { ascending: true });
  return wrap((data ?? []).map(normalizeMeasurement), error);
}

export async function addMeasurement(
  motherId: string,
  input: { baby_id: string; measured_at: string; weight_kg: number | null; length_cm: number | null; head_cm: number | null; notes?: string | null }
): Promise<Result<null>> {
  const { error } = await supabase.from('growth_measurements').insert({ mother_id: motherId, ...input });
  return wrap(null, error);
}

export async function deleteMeasurement(id: string): Promise<Result<null>> {
  const { error } = await supabase.from('growth_measurements').delete().eq('id', id);
  return wrap(null, error);
}

// numeric do Postgres chega como string no supabase-js
function normalizeMeasurement(row: any): GrowthMeasurement {
  const n = (v: unknown) => (v === null || v === undefined ? null : Number(v));
  return { ...row, weight_kg: n(row.weight_kg), length_cm: n(row.length_cm), head_cm: n(row.head_cm) };
}

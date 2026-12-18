import { supabase } from '../lib/supabase';
import { wrap } from './helpers';
import type { AccessGrant, AccessLog, GrantScope, Result, VaultDocument } from '../types';

const OTHER_FIELDS = 'id, full_name, crm, crm_uf, specialty';

/** Pedidos e acessos que a mãe deu (com o perfil do médico). */
export async function listGrantsForMother(motherId: string): Promise<Result<AccessGrant[]>> {
  const { data, error } = await supabase
    .from('access_grants')
    .select(`*, other:profiles!access_grants_doctor_id_fkey(${OTHER_FIELDS})`)
    .eq('mother_id', motherId)
    .order('requested_at', { ascending: false });
  return wrap((data ?? []) as AccessGrant[], error);
}

/** Pacientes do médico (com o perfil da mãe, visível só após aprovação). */
export async function listGrantsForDoctor(doctorId: string): Promise<Result<AccessGrant[]>> {
  const { data, error } = await supabase
    .from('access_grants')
    .select(`*, other:profiles!access_grants_mother_id_fkey(${OTHER_FIELDS})`)
    .eq('doctor_id', doctorId)
    .order('requested_at', { ascending: false });
  return wrap((data ?? []) as AccessGrant[], error);
}

export async function requestAccess(code: string): Promise<Result<string>> {
  const { data, error } = await supabase.rpc('request_access', { p_code: code });
  return wrap(data as string, error);
}

export async function decideAccess(
  grantId: string, status: 'approved' | 'denied' | 'revoked', scope: GrantScope = 'all', days: number | null = null
): Promise<Result<null>> {
  const { error } = await supabase.rpc('decide_access', { p_grant: grantId, p_status: status, p_scope: scope, p_days: days });
  return wrap(null, error);
}

export type AccessLogEntry = AccessLog & { actor?: { full_name: string | null } | null; document?: { title: string } | null };

export async function listAccessLogs(motherId: string): Promise<Result<AccessLogEntry[]>> {
  const { data, error } = await supabase
    .from('access_logs')
    .select('*, actor:profiles!access_logs_actor_id_fkey(full_name), document:documents(title)')
    .eq('mother_id', motherId)
    .order('created_at', { ascending: false })
    .limit(100);
  return wrap((data ?? []) as AccessLogEntry[], error);
}

export async function logDocumentView(documentId: string): Promise<void> {
  await supabase.rpc('log_document_view', { p_document: documentId });
}

/** Documentos de uma paciente que o médico pode ver (a RLS filtra o escopo). */
export async function listPatientDocuments(motherId: string): Promise<Result<VaultDocument[]>> {
  const { data, error } = await supabase
    .from('documents').select('*').eq('mother_id', motherId)
    .order('exam_date', { ascending: false, nullsFirst: false });
  return wrap((data ?? []) as VaultDocument[], error);
}

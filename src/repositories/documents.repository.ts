import * as FileSystem from 'expo-file-system';
import { decode } from 'base64-arraybuffer';
import { supabase } from '../lib/supabase';
import { wrap } from './helpers';
import type { DocumentCategory, DocumentSubject, Result, VaultDocument } from '../types';

const BUCKET = 'documents';

export async function listDocuments(motherId: string): Promise<Result<VaultDocument[]>> {
  const { data, error } = await supabase
    .from('documents').select('*').eq('mother_id', motherId)
    .order('exam_date', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false });
  return wrap((data ?? []) as VaultDocument[], error);
}

export async function countDocuments(motherId: string): Promise<number> {
  const { count } = await supabase
    .from('documents').select('id', { count: 'exact', head: true }).eq('mother_id', motherId);
  return count ?? 0;
}

export interface UploadInput {
  motherId: string;
  uploadedBy: string;
  fileUri: string;
  mimeType: string;
  sizeBytes?: number | null;
  subject: DocumentSubject;
  babyId?: string | null;
  category: DocumentCategory;
  title: string;
  examDate?: string | null;
  notes?: string | null;
}

function extFor(mime: string): string {
  if (mime === 'application/pdf') return 'pdf';
  if (mime === 'image/png') return 'png';
  if (mime === 'image/heic') return 'heic';
  return 'jpg';
}

function randomId(): string {
  // UUID v4 simples (sem depender de crypto nativo)
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

/** Envia o arquivo para o bucket privado e cria o registro do documento. */
export async function uploadDocument(input: UploadInput): Promise<Result<null>> {
  const path = `${input.motherId}/${randomId()}.${extFor(input.mimeType)}`;
  try {
    const base64 = await FileSystem.readAsStringAsync(input.fileUri, { encoding: FileSystem.EncodingType.Base64 });
    const { error: upErr } = await supabase.storage
      .from(BUCKET).upload(path, decode(base64), { contentType: input.mimeType, upsert: false });
    if (upErr) return { ok: false, error: upErr.message };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? 'upload_failed' };
  }

  const row = {
    mother_id: input.motherId,
    uploaded_by: input.uploadedBy,
    subject: input.subject,
    baby_id: input.babyId ?? null,
    category: input.category,
    title: input.title,
    exam_date: input.examDate ?? null,
    notes: input.notes ?? null,
    file_path: path,
    mime_type: input.mimeType,
    size_bytes: input.sizeBytes ?? null,
  };
  // Médico enviando: não pede o registro de volta, porque o escopo liberado
  // pela mãe pode não incluir leitura desse assunto (a RLS bloquearia).
  const { error } = await supabase.from('documents').insert(row);

  if (error) {
    // não deixa arquivo órfão no Storage (só funciona para a própria mãe;
    // se for médico, o arquivo fica sem registro e não aparece para ninguém)
    await supabase.storage.from(BUCKET).remove([path]);
    return { ok: false, error: error.message };
  }
  return { ok: true, data: null };
}

/** URL assinada de curta duração (5 min) para abrir o arquivo. */
export async function getSignedUrl(filePath: string): Promise<Result<string>> {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(filePath, 300);
  if (error || !data) return { ok: false, error: error?.message ?? 'signed_url_failed' };
  return { ok: true, data: data.signedUrl };
}

export async function deleteDocument(doc: VaultDocument): Promise<Result<null>> {
  const { error: stErr } = await supabase.storage.from(BUCKET).remove([doc.file_path]);
  if (stErr) return { ok: false, error: stErr.message };
  const { error } = await supabase.from('documents').delete().eq('id', doc.id);
  return wrap(null, error);
}

/** Apaga todos os arquivos da mãe (usado antes de excluir a conta). */
export async function deleteAllFiles(motherId: string): Promise<void> {
  for (;;) {
    const { data } = await supabase.storage.from(BUCKET).list(motherId, { limit: 100 });
    if (!data || data.length === 0) return;
    await supabase.storage.from(BUCKET).remove(data.map((f) => `${motherId}/${f.name}`));
    if (data.length < 100) return;
  }
}

export type Result<T> = { ok: true; data: T } | { ok: false; error: string };

export type UserRole = 'mother' | 'doctor';
export type Sex = 'male' | 'female';
export type DocumentSubject = 'pregnancy' | 'baby';
export type GrantScope = 'all' | 'pregnancy' | 'baby';
export type GrantStatus = 'pending' | 'approved' | 'denied' | 'revoked';

export const DOCUMENT_CATEGORIES = [
  'exam', 'ultrasound', 'prescription', 'report', 'vaccination',
  'birth_certificate', 'id_document', 'health_plan', 'other',
] as const;
export type DocumentCategory = (typeof DOCUMENT_CATEGORIES)[number];

export const DOCTOR_SPECIALTIES = [
  'obstetrics', 'pediatrics', 'lactation', 'nutrition', 'physiotherapy', 'psychology', 'other',
] as const;
export type DoctorSpecialty = (typeof DOCTOR_SPECIALTIES)[number];

export interface Profile {
  id: string;
  role: UserRole;
  full_name: string | null;
  avatar_url: string | null;
  share_code: string | null;
  crm: string | null;
  crm_uf: string | null;
  specialty: string | null;
  doctor_verified: boolean;
  health_consent_at: string | null;
  created_at: string;
}

export interface Pregnancy {
  id: string;
  mother_id: string;
  lmp_date: string | null;
  due_date: string;
  status: 'active' | 'ended';
  created_at: string;
}

export interface Baby {
  id: string;
  mother_id: string;
  name: string;
  birth_date: string;
  sex: Sex;
  created_at: string;
}

export interface VaultDocument {
  id: string;
  mother_id: string;
  subject: DocumentSubject;
  baby_id: string | null;
  category: DocumentCategory;
  title: string;
  exam_date: string | null;
  file_path: string;
  mime_type: string | null;
  size_bytes: number | null;
  uploaded_by: string | null;
  notes: string | null;
  created_at: string;
}

export interface ExamCheck {
  id: string;
  pregnancy_id: string;
  exam_key: string;
  done_at: string;
  document_id: string | null;
}

export interface BabyCheck {
  id: string;
  baby_id: string;
  item_key: string;
  done_at: string;
}

export interface GrowthMeasurement {
  id: string;
  baby_id: string;
  measured_at: string;
  weight_kg: number | null;
  length_cm: number | null;
  head_cm: number | null;
  notes: string | null;
}

export interface AccessGrant {
  id: string;
  mother_id: string;
  doctor_id: string;
  scope: GrantScope;
  status: GrantStatus;
  expires_at: string | null;
  requested_at: string;
  decided_at: string | null;
  /** Perfil da outra ponta (médico para a mãe, mãe para o médico). */
  other?: Pick<Profile, 'id' | 'full_name' | 'crm' | 'crm_uf' | 'specialty'> | null;
}

export interface AccessLog {
  id: string;
  actor_id: string | null;
  document_id: string | null;
  action: 'view_document' | 'upload_document' | 'view_list' | 'request_access';
  created_at: string;
}

export interface RecommendedDoctor {
  id: string;
  name: string;
  specialty: DoctorSpecialty;
  crm: string | null;
  city: string;
  state: string;
  address: string | null;
  phone: string | null;
  whatsapp: string | null;
  instagram: string | null;
  insurances: string[];
  bio: string | null;
  sponsored: boolean;
}

export type SubscriptionStatus =
  | 'trialing' | 'active' | 'cancelled' | 'billing_issue' | 'grace_period' | 'expired';

export interface Subscription {
  user_id: string;
  status: SubscriptionStatus;
  entitlement: string | null;
  product_id: string | null;
  expires_at: string | null;
  will_renew: boolean;
}

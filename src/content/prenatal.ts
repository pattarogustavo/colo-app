/**
 * Conteúdo médico do pré-natal.
 *
 * ⚠️ A VALIDAR: rascunho baseado no pré-natal de referência no Brasil
 * (Ministério da Saúde / FEBRASGO). Precisa ser revisado e assinado pelo
 * responsável técnico do conteúdo antes de publicar o app.
 *
 * Os textos ficam aqui (e não no i18n) porque são conteúdo médico revisado
 * como um bloco. Cada item tem uma `key` estável, usada no banco
 * (exam_checks.exam_key) — nunca mude uma key já publicada.
 */

export interface PrenatalExam {
  key: string;
  name: string;
  why: string;
  /** Semana gestacional em que o exame passa a ser recomendado. */
  fromWeek: number;
  /** Semana limite recomendada. */
  toWeek: number;
  /** Só aparece em certos casos (ex.: Rh negativo). */
  conditional?: string;
}

export const PRENATAL_EXAMS: PrenatalExam[] = [
  // 1º trimestre
  { key: 'hemogram_1', name: 'Hemograma', why: 'Avalia anemia e infecções.', fromWeek: 0, toWeek: 13 },
  { key: 'blood_type', name: 'Tipagem sanguínea e fator Rh', why: 'Identifica incompatibilidade de Rh entre mãe e bebê.', fromWeek: 0, toWeek: 13 },
  { key: 'fasting_glucose', name: 'Glicemia de jejum', why: 'Rastreia diabetes prévio ou gestacional.', fromWeek: 0, toWeek: 13 },
  { key: 'urine_1', name: 'Urina tipo 1 e urocultura', why: 'Detecta infecção urinária, que pode não dar sintomas.', fromWeek: 0, toWeek: 13 },
  { key: 'serology_1', name: 'Sorologias (HIV, sífilis, hepatites B e C)', why: 'Permite tratar a tempo e proteger o bebê.', fromWeek: 0, toWeek: 13 },
  { key: 'toxo_rubella', name: 'Toxoplasmose e rubéola', why: 'Mostra se você já tem imunidade ou precisa de cuidados.', fromWeek: 0, toWeek: 13 },
  { key: 'us_initial', name: 'Ultrassom inicial', why: 'Confirma a idade gestacional e a data provável do parto.', fromWeek: 0, toWeek: 13 },
  { key: 'us_nuchal', name: 'Ultrassom morfológico do 1º trimestre (translucência nucal)', why: 'Avalia o risco de alterações cromossômicas.', fromWeek: 11, toWeek: 14 },
  // 2º trimestre
  { key: 'us_morpho_2', name: 'Ultrassom morfológico do 2º trimestre', why: 'Avalia em detalhe a formação dos órgãos do bebê.', fromWeek: 20, toWeek: 24 },
  { key: 'vaccine_dtpa', name: 'Vacina dTpa', why: 'Protege o bebê contra coqueluche nos primeiros meses.', fromWeek: 20, toWeek: 36 },
  { key: 'ogtt', name: 'Teste de tolerância à glicose (TOTG 75 g)', why: 'Diagnostica diabetes gestacional.', fromWeek: 24, toWeek: 28 },
  { key: 'coombs', name: 'Coombs indireto', why: 'Acompanha a sensibilização quando a mãe é Rh negativo.', fromWeek: 24, toWeek: 28, conditional: 'Se Rh negativo' },
  // 3º trimestre
  { key: 'hemogram_3', name: 'Hemograma (repetir)', why: 'Confere anemia antes do parto.', fromWeek: 28, toWeek: 34 },
  { key: 'urine_3', name: 'Urina tipo 1 e urocultura (repetir)', why: 'Detecta infecção urinária no fim da gestação.', fromWeek: 28, toWeek: 34 },
  { key: 'serology_3', name: 'Sorologias (repetir)', why: 'Confirma que não houve infecção durante a gestação.', fromWeek: 28, toWeek: 34 },
  { key: 'us_doppler', name: 'Ultrassom com doppler', why: 'Avalia crescimento e circulação do bebê.', fromWeek: 28, toWeek: 36, conditional: 'Conforme indicação médica' },
  { key: 'gbs_culture', name: 'Cultura para estreptococo do grupo B', why: 'Indica se é preciso antibiótico no parto.', fromWeek: 35, toWeek: 37 },
];

/** Vacinas e cuidados durante toda a gestação (a validar). */
export const PRENATAL_ONGOING = [
  'Consultas de pré-natal (mensais até 28 semanas, quinzenais até 36 e semanais depois)',
  'Vacina da gripe (influenza) na campanha',
  'Vacina de hepatite B, se não vacinada',
  'Outras vacinas conforme orientação do seu médico',
];

/** Sinais de alerta: quando procurar o pronto-socorro (a validar). */
export const PREGNANCY_ALERT_SIGNS = [
  'Sangramento vaginal',
  'Perda de líquido pela vagina',
  'Bebê mexendo menos ou parou de mexer',
  'Dor de cabeça forte, visão embaçada ou pontos brilhantes',
  'Inchaço súbito no rosto, mãos ou pés',
  'Febre',
  'Dor forte na barriga ou contrações regulares antes de 37 semanas',
  'Ardência ao urinar com febre ou dor nas costas',
];

export const BABY_ALERT_SIGNS = [
  'Febre (37,8 °C ou mais) em bebê com menos de 3 meses',
  'Dificuldade para respirar ou lábios arroxeados',
  'Pele ou olhos muito amarelados',
  'Sonolência excessiva ou dificuldade para acordar',
  'Recusa de mamadas seguidas',
  'Vômitos repetidos ou fraldas secas por mais de 6 horas',
  'Convulsão',
];

// ─── CÁLCULOS DA GESTAÇÃO ───────────────────────────────────────────────────

const DAY = 24 * 60 * 60 * 1000;

export function parseDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** DPP pela regra de Naegele: DUM + 280 dias. */
export function dueDateFromLmp(lmpISO: string): string {
  return toISODate(new Date(parseDate(lmpISO).getTime() + 280 * DAY));
}

/** Idade gestacional em semanas e dias, a partir da DPP. */
export function gestationalAge(dueISO: string, today = new Date()): { weeks: number; days: number; totalDays: number } {
  const lmp = parseDate(dueISO).getTime() - 280 * DAY;
  const totalDays = Math.max(0, Math.floor((startOfDay(today).getTime() - lmp) / DAY));
  return { weeks: Math.floor(totalDays / 7), days: totalDays % 7, totalDays };
}

export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export type ExamTiming = 'now' | 'upcoming' | 'past';

export function examTiming(exam: PrenatalExam, week: number): ExamTiming {
  if (week < exam.fromWeek) return 'upcoming';
  if (week > exam.toWeek) return 'past';
  return 'now';
}

/** Mês da gestação (1–10) para agrupar a lista "exames do mês". */
export function pregnancyMonth(week: number): number {
  return Math.min(10, Math.floor(week / 4.345) + 1);
}

export const TRIMESTERS = [
  { key: 't1', label: '1º trimestre', fromWeek: 0, toWeek: 13 },
  { key: 't2', label: '2º trimestre', fromWeek: 14, toWeek: 27 },
  { key: 't3', label: '3º trimestre', fromWeek: 28, toWeek: 42 },
] as const;

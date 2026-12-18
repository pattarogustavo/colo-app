/**
 * Conteúdo do bebê: triagens neonatais, vacinas do 1º ano e curvas de
 * crescimento.
 *
 * ⚠️ A VALIDAR pelo responsável técnico. O calendário segue o PNI
 * (Ministério da Saúde) e as curvas são as da OMS (Caderneta da Criança),
 * arredondadas. Confira os valores com as tabelas oficiais da OMS antes de
 * publicar: https://www.who.int/tools/child-growth-standards
 */

export interface BabyItem {
  key: string;
  name: string;
  why: string;
  /** Idade recomendada em dias (aproximada). */
  atDays: number;
  kind: 'screening' | 'vaccine';
}

export const NEWBORN_SCREENINGS: BabyItem[] = [
  { key: 'test_heart', name: 'Teste do coraçãozinho', why: 'Oximetria para detectar cardiopatias graves.', atDays: 1, kind: 'screening' },
  { key: 'test_eye', name: 'Teste do olhinho', why: 'Detecta catarata congênita e outras alterações.', atDays: 1, kind: 'screening' },
  { key: 'test_tongue', name: 'Teste da linguinha', why: 'Avalia o frênulo da língua, que pode afetar a amamentação.', atDays: 2, kind: 'screening' },
  { key: 'test_heel', name: 'Teste do pezinho', why: 'Rastreia doenças metabólicas e genéticas. Ideal entre o 3º e o 5º dia.', atDays: 5, kind: 'screening' },
  { key: 'test_ear', name: 'Teste da orelhinha', why: 'Triagem auditiva. Ideal até 1 mês de vida.', atDays: 30, kind: 'screening' },
];

export const BABY_VACCINES: BabyItem[] = [
  { key: 'vac_bcg', name: 'BCG', why: 'Protege contra formas graves de tuberculose.', atDays: 0, kind: 'vaccine' },
  { key: 'vac_hepb_birth', name: 'Hepatite B (ao nascer)', why: 'Primeira dose contra hepatite B.', atDays: 0, kind: 'vaccine' },
  { key: 'vac_2m', name: '2 meses: Penta, VIP, Pneumo 10, Rotavírus', why: 'Primeira dose das principais vacinas do 1º ano.', atDays: 60, kind: 'vaccine' },
  { key: 'vac_3m', name: '3 meses: Meningo C', why: 'Primeira dose contra meningite C.', atDays: 90, kind: 'vaccine' },
  { key: 'vac_4m', name: '4 meses: Penta, VIP, Pneumo 10, Rotavírus', why: 'Segunda dose.', atDays: 120, kind: 'vaccine' },
  { key: 'vac_5m', name: '5 meses: Meningo C', why: 'Segunda dose contra meningite C.', atDays: 150, kind: 'vaccine' },
  { key: 'vac_6m', name: '6 meses: Penta, VIP, Covid-19, Influenza', why: 'Terceira dose e início da proteção contra gripe.', atDays: 180, kind: 'vaccine' },
  { key: 'vac_9m', name: '9 meses: Febre amarela', why: 'Proteção contra febre amarela.', atDays: 270, kind: 'vaccine' },
  { key: 'vac_12m', name: '12 meses: Tríplice viral, Pneumo 10, Meningo C', why: 'Reforços do 1º ano.', atDays: 365, kind: 'vaccine' },
];

// ─── CURVAS DA OMS (0–12 meses): P3, P50, P97 por mês ───────────────────────

export type Sex = 'male' | 'female';
export type GrowthMetric = 'weight' | 'length';

type Curve = { p3: number[]; p50: number[]; p97: number[] };

export const WHO_CURVES: Record<GrowthMetric, Record<Sex, Curve>> = {
  weight: {
    male: {
      p3:  [2.5, 3.4, 4.4, 5.1, 5.6, 6.1, 6.4, 6.7, 7.0, 7.2, 7.5, 7.7, 7.8],
      p50: [3.3, 4.5, 5.6, 6.4, 7.0, 7.5, 7.9, 8.3, 8.6, 8.9, 9.2, 9.4, 9.6],
      p97: [4.3, 5.8, 7.1, 8.0, 8.7, 9.3, 9.8, 10.3, 10.7, 11.0, 11.4, 11.7, 12.0],
    },
    female: {
      p3:  [2.4, 3.2, 4.0, 4.6, 5.1, 5.5, 5.8, 6.1, 6.3, 6.6, 6.8, 7.0, 7.1],
      p50: [3.2, 4.2, 5.1, 5.8, 6.4, 6.9, 7.3, 7.6, 7.9, 8.2, 8.5, 8.7, 8.9],
      p97: [4.2, 5.4, 6.5, 7.4, 8.1, 8.7, 9.2, 9.6, 10.0, 10.4, 10.7, 11.0, 11.3],
    },
  },
  length: {
    male: {
      p3:  [46.3, 51.1, 54.7, 57.6, 60.0, 61.9, 63.6, 65.1, 66.5, 67.7, 69.0, 70.2, 71.3],
      p50: [49.9, 54.7, 58.4, 61.4, 63.9, 65.9, 67.6, 69.2, 70.6, 72.0, 73.3, 74.5, 75.7],
      p97: [53.4, 58.4, 62.2, 65.3, 67.8, 69.9, 71.6, 73.2, 74.7, 76.2, 77.6, 78.9, 80.2],
    },
    female: {
      p3:  [45.6, 50.0, 53.2, 55.8, 58.0, 59.9, 61.5, 62.9, 64.3, 65.6, 66.8, 68.0, 69.2],
      p50: [49.1, 53.7, 57.1, 59.8, 62.1, 64.0, 65.7, 67.3, 68.7, 70.1, 71.5, 72.8, 74.0],
      p97: [52.7, 57.4, 61.1, 64.0, 66.4, 68.5, 70.3, 71.9, 73.5, 75.0, 76.4, 77.8, 79.2],
    },
  },
};

/** Interpola a curva para uma idade em meses (fracionária, 0–12). */
export function curveAt(values: number[], ageMonths: number): number {
  const m = Math.max(0, Math.min(12, ageMonths));
  const i = Math.floor(m);
  if (i >= 12) return values[12];
  const frac = m - i;
  return values[i] + (values[i + 1] - values[i]) * frac;
}

export type GrowthBand = 'below' | 'normal' | 'above';

export function growthBand(metric: GrowthMetric, sex: Sex, ageMonths: number, value: number): GrowthBand {
  const c = WHO_CURVES[metric][sex];
  if (value < curveAt(c.p3, ageMonths)) return 'below';
  if (value > curveAt(c.p97, ageMonths)) return 'above';
  return 'normal';
}

const DAY = 24 * 60 * 60 * 1000;

export function ageInDays(birthISO: string, at = new Date()): number {
  const [y, m, d] = birthISO.split('-').map(Number);
  const birth = new Date(y, m - 1, d).getTime();
  const ref = new Date(at.getFullYear(), at.getMonth(), at.getDate()).getTime();
  return Math.max(0, Math.round((ref - birth) / DAY));
}

export function ageInMonths(birthISO: string, at = new Date()): number {
  return ageInDays(birthISO, at) / 30.4375;
}

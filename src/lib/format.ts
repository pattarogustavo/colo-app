import { ageInDays } from '../content/baby';

export function babyAgeLabel(t: (k: string, o?: any) => string, birthISO: string): string {
  const days = ageInDays(birthISO);
  if (days < 31) return t('baby.ageDays', { count: days });
  const months = Math.floor(days / 30.4375);
  if (months < 24) return t('baby.ageMonths', { count: months });
  return t('baby.ageYears', { count: Math.floor(months / 12) });
}

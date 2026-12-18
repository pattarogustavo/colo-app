// ─── IDENTIDADE VISUAL — tons quentes e suaves ──────────────────────────────

export const theme = {
  bg:          '#FFF7F2', // fundo creme
  surface:     '#FFFFFF',
  surfaceAlt:  '#FCEEE7',
  border:      'rgba(74,44,42,0.10)',

  primary:     '#D9775B', // terracota suave
  primaryDark: '#B85C42',
  primarySoft: 'rgba(217,119,91,0.14)',
  accent:      '#7FA89A', // verde sálvia

  text:        '#3B2A28',
  textSec:     '#7A6662',
  textTer:     '#A8958F',
  white:       '#FFFFFF',
  inputBg:     '#FFFFFF',

  good:        '#4E9F7D',
  warn:        '#D99A2B',
  danger:      '#C8483E',
  dangerSoft:  'rgba(200,72,62,0.10)',

  radius:      16,
};

export function formatDate(iso: string | null | undefined, locale = 'pt-BR'): string {
  if (!iso) return '';
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatNumber(n: number | null | undefined, digits = 1, locale = 'pt-BR'): string {
  if (n === null || n === undefined) return '—';
  return Number(n).toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

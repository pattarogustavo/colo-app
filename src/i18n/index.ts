import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';
import pt from './locales/pt.json';
import en from './locales/en.json';
import { BRAND } from '../config/brand';

export const SUPPORTED_LANGUAGES = ['pt', 'en'] as const;
export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];
export const DEFAULT_LANGUAGE: SupportedLanguage = 'pt';

export const LOCALE_TAG: Record<SupportedLanguage, string> = { pt: 'pt-BR', en: 'en-US' };

const STORAGE_KEY = `${BRAND.storageKeyPrefix}:language`;

i18n.use(initReactI18next).init({
  resources: { pt: { translation: pt }, en: { translation: en } },
  lng: DEFAULT_LANGUAGE,
  fallbackLng: DEFAULT_LANGUAGE,
  interpolation: { escapeValue: false },
  returnEmptyString: false,
});

export async function loadPersistedLanguage(): Promise<void> {
  try {
    const saved = await AsyncStorage.getItem(STORAGE_KEY);
    if (saved && (SUPPORTED_LANGUAGES as readonly string[]).includes(saved) && saved !== i18n.language) {
      await i18n.changeLanguage(saved);
    }
  } catch {}
}

export async function setLanguage(lang: SupportedLanguage): Promise<void> {
  await i18n.changeLanguage(lang);
  try { await AsyncStorage.setItem(STORAGE_KEY, lang); } catch {}
}

export function currentLocaleTag(): string {
  const lang = (i18n.language?.split('-')[0] as SupportedLanguage) ?? DEFAULT_LANGUAGE;
  return LOCALE_TAG[lang] ?? 'pt-BR';
}

export default i18n;

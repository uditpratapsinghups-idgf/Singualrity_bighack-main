
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import hi from './locales/hi.json';
import kn from './locales/kn.json';

// Financial translation utility
import { translateFinancial } from './utils/financialTranslations';

export type SupportedLanguage = 'en' | 'hi' | 'kn';

export const LANGUAGE_STORAGE_KEY = 'finsight_language';

export const SUPPORTED_LANGUAGES: {
  code: SupportedLanguage;
  nativeLabel: string;
}[] = [
    { code: 'en', nativeLabel: 'English' },
    { code: 'hi', nativeLabel: 'हिन्दी' },
    { code: 'kn', nativeLabel: 'ಕನ್ನಡ' },
  ];

// Normalize language codes
function normalizeLanguage(language: string): SupportedLanguage {
  const lang = language.toLowerCase().split(/[-_]/)[0];

  if (lang === 'hi' || lang === 'kn') {
    return lang;
  }

  return 'en';
}

// Get saved language
function getInitialLanguage(): SupportedLanguage {
  if (typeof window === 'undefined') return 'en';

  try {
    const saved = window.localStorage.getItem(
      LANGUAGE_STORAGE_KEY
    );

    if (saved === 'en' || saved === 'hi' || saved === 'kn') {
      return saved;
    }
  } catch {
    // Ignore storage access failures
  }

  return 'en';
}

const initialLanguage = getInitialLanguage();

// Initialize i18next
void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    hi: { translation: hi },
    kn: { translation: kn },
  },

  lng: initialLanguage,
  fallbackLng: 'en',

  supportedLngs: ['en', 'hi', 'kn'],

  interpolation: {
    escapeValue: false,
  },
});

// Get the currently selected language
export function getCurrentLanguage(): SupportedLanguage {
  return normalizeLanguage(
    i18n.resolvedLanguage ||
    i18n.language ||
    initialLanguage
  );
}

// Global financial translation function
export function tf(
  text: string | null | undefined
): string {
  return translateFinancial(
    text,
    getCurrentLanguage()
  );
}

// Set initial document language
if (typeof document !== 'undefined') {
  document.documentElement.lang = initialLanguage;
}

// Handle language changes
i18n.on('languageChanged', (nextLang: string) => {
  const normalized = normalizeLanguage(nextLang);

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(
        LANGUAGE_STORAGE_KEY,
        normalized
      );
    } catch {
      // Ignore storage access failures
    }
  }

  if (typeof document !== 'undefined') {
    document.documentElement.lang = normalized;
  }
});

export default i18n;

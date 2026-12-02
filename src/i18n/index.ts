import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './en.json';
import hi from './hi.json';
import es from './es.json';

export type SupportedLocale = 'en' | 'hi' | 'es';

export const RESOURCES = {
  en: { translation: en },
  hi: { translation: hi },
  es: { translation: es }
} as const;

export function setDocumentLocale(locale: SupportedLocale) {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = locale;
  }
}

i18n.use(initReactI18next).init({
  resources: RESOURCES,
  lng: 'en',
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false
  }
});

i18n.on('languageChanged', (lng) => {
  setDocumentLocale((lng as SupportedLocale) || 'en');
});

export default i18n;

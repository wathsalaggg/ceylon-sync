import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'

import en from './locales/en.json'
import si from './locales/si.json'
import ta from './locales/ta.json'

export const defaultNS = 'translation'
export const resources = {
  en: { translation: en },
  si: { translation: si },
  ta: { translation: ta },
} as const

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'en',
    supportedLngs: ['en', 'si', 'ta'],
    interpolation: {
      escapeValue: false,
    },
    detection: {
      order: ['querystring', 'localStorage', 'navigator'],
      caches: ['localStorage'],
    },
  })

// Keep <html lang> in step so screen readers and fonts use the right language.
i18n.on('languageChanged', (lng) => {
  document.documentElement.lang = lng.slice(0, 2)
})

export default i18n

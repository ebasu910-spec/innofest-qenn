import {createContext, useContext, useEffect, useState, type ReactNode} from 'react';
import {MESSAGES, type Messages} from '../i18n/messages.ts';
import {BRAND_CONFIG, getBrandName} from '../lib/brand.config.ts';
import type {Language} from '../shared/types.ts';

interface I18nContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: Messages;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({children}: {children: ReactNode}) {
  const [language, setLanguageState] = useState<Language>(() => {
    try {
      const saved = window.localStorage.getItem('zp_lang');
      return saved === 'kk' ? 'kk' : 'ru';
    } catch {
      return 'ru';
    }
  });

  useEffect(() => {
    document.documentElement.lang = language;
    const brand = getBrandName(language);
    const tagline = language === 'kk' ? BRAND_CONFIG.taglineKk : BRAND_CONFIG.taglineRu;
    document.title = `${brand} — ${tagline}`;
  }, [language]);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    try {
      window.localStorage.setItem('zp_lang', lang);
    } catch {
      // ignore storage failure
    }
  };

  return (
    <I18nContext.Provider value={{language, setLanguage, t: MESSAGES[language]}}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
}

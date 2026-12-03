import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { I18nManager } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Localization from 'expo-localization';
import { LanguageCode } from '../types/models';
import ar, { TranslationDict } from './translations/ar';
import en from './translations/en';

const LANGUAGE_STORAGE_KEY = 'sair_pref_language';
const dictionaries: Record<LanguageCode, TranslationDict> = { ar, en };

function resolvePath(obj: unknown, path: string): string | undefined {
  const parts = path.split('.');
  let current: unknown = obj;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in (current as Record<string, unknown>)) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return typeof current === 'string' ? current : undefined;
}

export function translate(
  lang: LanguageCode,
  key: string,
  params?: Record<string, string | number>
): string {
  const dict = dictionaries[lang] || ar;
  let template = resolvePath(dict, key) ?? resolvePath(en, key) ?? key;
  if (params) {
    for (const [paramKey, value] of Object.entries(params)) {
      template = template.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), String(value));
    }
  }
  return template;
}

interface LanguageContextValue {
  language: LanguageCode;
  isRTL: boolean;
  writingDirection: 'rtl' | 'ltr';
  textAlign: 'right' | 'left';
  rowDirection: 'row-reverse' | 'row';
  setLanguage: (next: LanguageCode) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
  formatDate: (date: Date | string, options?: Intl.DateTimeFormatOptions) => string;
  ready: boolean;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<LanguageCode>('ar');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(LANGUAGE_STORAGE_KEY)
      .then((stored) => {
        if (!mounted) return;
        if (stored === 'ar' || stored === 'en') {
          setLanguageState(stored);
          I18nManager.allowRTL(true);
        } else {
          const locales = Localization.getLocales();
          const deviceLang = locales[0]?.languageCode;
          const initial: LanguageCode = deviceLang === 'en' ? 'en' : 'ar';
          setLanguageState(initial);
          I18nManager.allowRTL(true);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setReady(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const setLanguage = useCallback((next: LanguageCode) => {
    setLanguageState(next);
    AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, next).catch(() => {});
    try {
      I18nManager.allowRTL(true);
      if (I18nManager.isRTL !== (next === 'ar')) {
        I18nManager.forceRTL(next === 'ar');
      }
    } catch {}
  }, []);

  const t = useCallback(
    (key: string, params?: Record<string, string | number>) => translate(language, key, params),
    [language]
  );

  const formatDate = useCallback(
    (dateInput: Date | string, options?: Intl.DateTimeFormatOptions) => {
      try {
        const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
        if (Number.isNaN(d.getTime())) return '';
        return new Intl.DateTimeFormat(
          language === 'ar' ? 'ar-SA' : 'en-US',
          options || { day: 'numeric', month: 'short', year: 'numeric' }
        ).format(d);
      } catch {
        return '';
      }
    },
    [language]
  );

  const value = useMemo<LanguageContextValue>(() => {
    const isRTL = language === 'ar';
    return {
      language,
      isRTL,
      writingDirection: isRTL ? 'rtl' : 'ltr',
      textAlign: isRTL ? 'right' : 'left',
      rowDirection: isRTL ? 'row-reverse' : 'row',
      setLanguage,
      t,
      formatDate,
      ready,
    };
  }, [language, setLanguage, t, formatDate, ready]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return ctx;
}

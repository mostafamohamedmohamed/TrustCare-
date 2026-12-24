import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { TRANSLATIONS, type AppLanguage, type Translations } from '../i18n/translations';

export type ClinicTheme = 'pine' | 'sand' | 'sapphire' | 'midnight';

export interface ThemeOption {
  id: ClinicTheme;
  label: string;
  labelAr: string;
  swatch: string;
  canvas: string;
  isDark?: boolean;
}

export const THEME_OPTIONS: ThemeOption[] = [
  { id: 'pine', label: 'Alabaster Pine', labelAr: 'صنوبر عاجي', swatch: '#134E4A', canvas: '#FAFAF8' },
  { id: 'sand', label: 'Desert Sand', labelAr: 'رمال الصحراء', swatch: '#7C4D25', canvas: '#FAF6F0' },
  { id: 'sapphire', label: 'Royal Sapphire', labelAr: 'ياقوت أزرق', swatch: '#1B4278', canvas: '#F7F9FC' },
  { id: 'midnight', label: 'Midnight Dark', labelAr: 'الوضع الليلي', swatch: '#2A8C82', canvas: '#0E1413', isDark: true },
];

interface PreferencesContextValue {
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  theme: ClinicTheme;
  setTheme: (theme: ClinicTheme) => void;
  isRtl: boolean;
  t: Translations;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<AppLanguage>(() => {
    try {
      const saved = localStorage.getItem('alderwood-lang');
      if (saved === 'ar' || saved === 'fr' || saved === 'en') return saved;
    } catch {
      // ignore storage errors
    }
    return 'en';
  });

  const [theme, setThemeState] = useState<ClinicTheme>(() => {
    try {
      const saved = localStorage.getItem('alderwood-theme');
      if (saved === 'pine' || saved === 'sand' || saved === 'sapphire' || saved === 'midnight') {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'pine';
  });

  const setLanguage = (lang: AppLanguage) => {
    setLanguageState(lang);
    try {
      localStorage.setItem('alderwood-lang', lang);
    } catch {
      // ignore storage errors
    }
  };

  const setTheme = (next: ClinicTheme) => {
    setThemeState(next);
    try {
      localStorage.setItem('alderwood-theme', next);
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    const root = document.documentElement;
    root.lang = language;
    root.dir = language === 'ar' ? 'rtl' : 'ltr';
  }, [language]);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    if (theme === 'midnight') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const value = useMemo<PreferencesContextValue>(
    () => ({
      language,
      setLanguage,
      theme,
      setTheme,
      isRtl: language === 'ar',
      t: TRANSLATIONS[language],
    }),
    [language, theme],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error('usePreferences must be used within PreferencesProvider');
  return ctx;
}

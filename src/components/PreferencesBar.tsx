import { useState } from 'react';
import { Globe, Palette, X } from 'lucide-react';
import { THEME_OPTIONS, usePreferences } from '../contexts/PreferencesContext';
import type { AppLanguage } from '../i18n/translations';

const LANGUAGES: { code: AppLanguage; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'ar', label: 'العربية' },
  { code: 'fr', label: 'Français' },
];

export default function PreferencesBar() {
  const { language, setLanguage, theme, setTheme, isRtl, t } = usePreferences();
  const [open, setOpen] = useState(false);

  return (
    <div
      className={`no-print fixed bottom-5 z-50 flex flex-col gap-2 ${
        isRtl ? 'left-5 items-start' : 'right-5 items-end'
      }`}
    >
      {open && (
        <div className="w-72 rounded-2xl border border-[#E4E2DA] bg-white p-5 shadow-2xl space-y-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-[#1C2423]">{t.prefsButton}</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t.closeLabel}
              className="flex h-7 w-7 items-center justify-center rounded-md text-[#5A6562] hover:bg-[#F2F1EC]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-2">
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#5A6562]">
              <Globe className="h-3.5 w-3.5 text-[#134E4A]" /> {t.languageLabel}
            </p>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#F2F1EC] p-1">
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => setLanguage(l.code)}
                  className={`rounded-md px-2 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    language === l.code
                      ? 'bg-white text-[#1C2423] shadow-xs'
                      : 'text-[#5A6562] hover:text-[#1C2423]'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#5A6562]">
              <Palette className="h-3.5 w-3.5 text-[#134E4A]" /> {t.themeLabel}
            </p>
            <div className="grid grid-cols-2 gap-2">
              {THEME_OPTIONS.map((opt) => {
                const active = theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTheme(opt.id)}
                    className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-start transition-colors ${
                      active
                        ? 'border-[#134E4A] bg-[#E6EFED]/50'
                        : 'border-[#E4E2DA] hover:border-[#134E4A]/50'
                    }`}
                  >
                    <span
                      className="h-5 w-5 shrink-0 rounded-full border border-black/15"
                      style={{
                        background: `linear-gradient(135deg, ${opt.swatch} 50%, ${opt.canvas} 50%)`,
                      }}
                    />
                    <span className="text-[11px] font-medium text-[#1C2423] leading-tight">
                      {language === 'ar' ? opt.labelAr : opt.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="inline-flex items-center gap-2 rounded-full border border-[#E4E2DA] bg-[#134E4A] px-4 py-2.5 text-xs font-medium text-white shadow-lg hover:bg-[#0F3D3A] transition-colors whitespace-nowrap"
      >
        <Globe className="h-3.5 w-3.5" />
        <span>{language === 'ar' ? 'العربية' : language === 'fr' ? 'Français' : 'EN'}</span>
        <span aria-hidden="true" className="opacity-60">·</span>
        <Palette className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

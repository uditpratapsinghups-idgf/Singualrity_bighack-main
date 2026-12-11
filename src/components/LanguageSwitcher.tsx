import { ChevronDown, Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES, SupportedLanguage } from '../i18n';

interface LanguageSwitcherProps {
  compact?: boolean;
}

export function LanguageSwitcher({ compact = false }: LanguageSwitcherProps) {
  const { i18n, t } = useTranslation();
  const currentLang = (i18n.resolvedLanguage || i18n.language || 'en').slice(0, 2) as SupportedLanguage;

  const handleChange = (nextLang: string) => {
    void i18n.changeLanguage(nextLang);
  };

  return (
    <div className="relative inline-flex items-center">
      <Globe
        className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#8B5CF6]"
        aria-hidden="true"
      />
      <select
        value={SUPPORTED_LANGUAGES.some((l) => l.code === currentLang) ? currentLang : 'en'}
        onChange={(e) => handleChange(e.target.value)}
        aria-label={t('common.selectLanguage')}
        className={`appearance-none rounded-full border border-[#E8DCC4]/25 bg-[#14291D]/85 font-semibold text-[#E8DCC4] transition-colors hover:border-[#8B5CF6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] ${compact ? 'py-1 pl-7 pr-6 text-[11px]' : 'py-1.5 pl-8 pr-7 text-xs'
          }`}
      >
        {SUPPORTED_LANGUAGES.map((lang) => (
          <option key={lang.code} value={lang.code} className="bg-[#14291D] text-[#E8DCC4]">
            {lang.nativeLabel}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-[#E8DCC4]/75"
        aria-hidden="true"
      />
    </div>
  );
}

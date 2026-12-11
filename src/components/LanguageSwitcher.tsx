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
        className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#1B4D3E]"
        aria-hidden="true"
      />
      <select
        value={SUPPORTED_LANGUAGES.some((l) => l.code === currentLang) ? currentLang : 'en'}
        onChange={(e) => handleChange(e.target.value)}
        aria-label={t('common.selectLanguage')}
        className={`appearance-none rounded-full border border-[#D8D0C1] bg-white font-semibold text-[#14221B] transition-colors hover:border-[#1B4D3E]/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4D3E] ${
          compact
            ? 'py-1 pl-7 pr-6 text-[11px]'
            : 'py-1.5 pl-8 pr-7 text-xs'
        }`}
      >
        {SUPPORTED_LANGUAGES.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {lang.nativeLabel}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-[#5A6B61]"
        aria-hidden="true"
      />
    </div>
  );
}

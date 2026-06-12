/**
 * LanguageSwitcher — dropdown to switch between supported locales.
 */
import { useTranslation } from 'react-i18next';

const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Español' },
  { code: 'fr', name: 'Français' },
  { code: 'de', name: 'Deutsch' },
  { code: 'zh', name: '中文' },
  { code: 'ja', name: '日本語' },
];

export function LanguageSwitcher() {
  const { i18n } = useTranslation();

  return (
    <select
      value={i18n.language}
      onChange={(e) => i18n.changeLanguage(e.target.value)}
      aria-label="Select language"
      style={{
        padding: '6px 10px',
        borderRadius: '8px',
        border: '1px solid var(--color-border)',
        background: 'var(--color-card-background)',
        color: 'var(--color-text-primary)',
        fontSize: '13px',
        cursor: 'pointer',
      }}
    >
      {LANGUAGES.map((lang) => (
        <option key={lang.code} value={lang.code}>
          {lang.name}
        </option>
      ))}
    </select>
  );
}

/**
 * ThemeToggle — light/dark mode button using CSS :hover instead of
 * inline onMouseEnter/onMouseLeave handlers.
 */
import { useTheme } from '../contexts/ThemeContext';
import { useTranslation } from 'react-i18next';

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const { t } = useTranslation();
  const isDark = theme === 'dark';

  return (
    <>
      <style>{`
        .theme-toggle-btn:hover {
          border-color: var(--color-primary) !important;
          background: var(--color-hover) !important;
        }
      `}</style>
      <button
        className="theme-toggle-btn"
        onClick={toggleTheme}
        aria-label={isDark ? t('app.switchToLightMode') : t('app.switchToDarkMode')}
        title={isDark ? t('app.switchToLightMode') : t('app.switchToDarkMode')}
        style={{
          background: 'var(--color-card-background)',
          border: '1px solid var(--color-border)',
          borderRadius: '8px',
          padding: '7px',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--color-text-primary)',
          transition: 'border-color var(--transition-speed) ease, background var(--transition-speed) ease',
        }}
      >
        {isDark ? (
          /* Sun */
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="5"/>
            <line x1="12" y1="1" x2="12" y2="3"/>
            <line x1="12" y1="21" x2="12" y2="23"/>
            <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
            <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
            <line x1="1" y1="12" x2="3" y2="12"/>
            <line x1="21" y1="12" x2="23" y2="12"/>
            <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
            <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
          </svg>
        ) : (
          /* Moon */
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
          </svg>
        )}
      </button>
    </>
  );
}

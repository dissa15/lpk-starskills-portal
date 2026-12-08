import { useState, useEffect } from 'react';

const THEME_STORAGE_KEY = 'lpk_admin_sidebar_theme';

/**
 * Mengelola variasi tema sidebar Admin CMS ('dark' | 'brown')
 * dan menyimpan preferensi ke localStorage.
 */
export function useAdminTheme() {
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      return saved === 'brown' ? 'brown' : 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Abaikan jika localStorage diblokir
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'brown' ? 'dark' : 'brown'));
  };

  return {
    theme,
    isBrownSidebar: theme === 'brown',
    toggleTheme,
  };
}

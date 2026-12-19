import { useEffect, useState } from 'react';

const THEME_STORAGE_KEY = 'lpk_admin_theme';
const DARK_QUERY = '(prefers-color-scheme: dark)';

function readSavedTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'dark' || saved === 'light' ? saved : null;
  } catch {
    return null;
  }
}

function systemTheme() {
  return typeof window !== 'undefined' && window.matchMedia?.(DARK_QUERY).matches ? 'dark' : 'light';
}

/**
 * Mode tampilan Admin CMS: 'light' | 'dark'.
 * Bawaan mengikuti prefers-color-scheme; setelah admin memilih lewat tombol,
 * pilihan disimpan di localStorage dan dipakai seterusnya.
 */
export function useAdminTheme() {
  const [saved, setSaved] = useState(readSavedTheme);
  const [system, setSystem] = useState(systemTheme);

  // Ikuti perubahan tema sistem selama admin belum memilih sendiri
  useEffect(() => {
    const mq = window.matchMedia?.(DARK_QUERY);
    if (!mq) return undefined;
    const onChange = (event) => setSystem(event.matches ? 'dark' : 'light');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const theme = saved || system;

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setSaved(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Abaikan jika localStorage diblokir
    }
  };

  return { theme, isDark: theme === 'dark', toggleTheme };
}

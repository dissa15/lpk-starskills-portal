import { useEffect } from 'react';
import { useBlocker } from 'react-router-dom';

/**
 * Mencegah kehilangan perubahan formulir yang belum disimpan,
 * baik saat menutup/refresh tab maupun saat berpindah route internal.
 */
export function useUnsavedChanges(isDirty) {
  useEffect(() => {
    if (!isDirty) return undefined;
    const handleBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isDirty && currentLocation.pathname !== nextLocation.pathname
  );

  return blocker;
}

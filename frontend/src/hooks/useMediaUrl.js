import { useState, useEffect } from 'react';
import { loadMediaBlobFromIdb } from '../services/adminStorage';

/**
 * Mengubah URI gambar (`idb://...` dari IndexedDB atau URL biasa)
 * menjadi sumber `<img>` yang aman dirender dan otomatis membersihkan object URL sementara.
 */
export function useMediaUrl(uri) {
  const [idbLoaded, setIdbLoaded] = useState({ uri: '', url: '' });

  useEffect(() => {
    if (!uri || !uri.startsWith('idb://')) {
      return undefined;
    }

    let active = true;
    let tempObjectUrl = '';

    loadMediaBlobFromIdb(uri)
      .then((blob) => {
        if (!active || !blob) return;
        tempObjectUrl = URL.createObjectURL(blob);
        setIdbLoaded({ uri, url: tempObjectUrl });
      })
      .catch(() => {
        if (active) setIdbLoaded({ uri, url: '' });
      });

    return () => {
      active = false;
      if (tempObjectUrl) {
        URL.revokeObjectURL(tempObjectUrl);
      }
    };
  }, [uri]);

  if (!uri) return '';
  if (!uri.startsWith('idb://')) return uri;
  return idbLoaded.uri === uri ? idbLoaded.url : '';
}

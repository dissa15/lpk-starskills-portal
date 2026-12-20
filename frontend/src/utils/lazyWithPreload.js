import { lazy } from 'react';

/**
 * React.lazy yang bisa dipra-muat. Setelah modulnya terunduh, komponen langsung
 * tersedia saat dirender (thenable sinkron), jadi tidak ada fallback "memuat" yang
 * berkedip saat versi tampilan berganti di dalam View Transition.
 */
export function lazyWithPreload(loader) {
  let loaded = null;
  let promise = null;
  const preload = () => {
    if (!promise) {
      promise = loader().then((mod) => {
        loaded = mod;
        return mod;
      });
    }
    return promise;
  };
  const Component = lazy(() => (loaded ? { then: (resolve) => resolve(loaded) } : preload()));
  Component.preload = preload;
  return Component;
}

'use client';

import { useEffect } from 'react';

export function ServiceWorkerRegister() {
  useEffect(() => {
    const repoBase = '/your-repo-name'; // Replace with your actual GitHub repo name

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register(`${repoBase}/sw.js`, { scope: `${repoBase}/` })
        .catch((err) => console.error('SW registration failed:', err));
    }
  }, []);

  return null;
}

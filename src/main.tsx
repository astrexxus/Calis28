import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Register PWA service worker with automatic updates
registerSW({ immediate: true });
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const baseUrl = import.meta.env.BASE_URL; // Automatically uses your repo base path
    navigator.serviceWorker
      .register(`${baseUrl}sw.js`, { scope: baseUrl })
      .catch((err) => console.error('Service worker registration failed:', err));
  });
}

createRoot(document.getElementById('root')!).render(<App />);

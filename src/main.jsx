import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles/index.css';
import { initializeStore, reloadFromStorage } from './store/trackerStore.js';
import { KEYS } from './lib/storage.js';

initializeStore();

// Keep other open tabs in sync when a different tab writes.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key && Object.values(KEYS).includes(event.key)) {
      reloadFromStorage();
    }
  });
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
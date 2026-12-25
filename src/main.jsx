import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import './index.css';
import { WaterStoreProvider } from './context/WaterStoreContext.jsx';
import App from './App.jsx';

// Register precaching service worker for instant offline reload after first visit.
registerSW({ immediate: true });

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <WaterStoreProvider>
      <App />
    </WaterStoreProvider>
  </StrictMode>
);

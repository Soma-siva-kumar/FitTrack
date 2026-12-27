import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { FitnessProvider } from './context/FitnessContext';
import { AuthProvider } from './context/AuthContext';
import { App } from './App';
import { registerMessagingServiceWorker } from './services/firebase';
import './index.css';

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    registerMessagingServiceWorker().catch(() => {
      // Service worker registration optional if blocked by browser privacy settings
    });
  });
}

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <FitnessProvider>
          <App />
        </FitnessProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);

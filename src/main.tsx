import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { FitnessProvider } from './context/FitnessContext';
import { AuthProvider } from './context/AuthContext';
import { App } from './App';
import './index.css';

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

import React from 'react';
import ReactDOM from 'react-dom/client';
import '7.css/dist/7.css';
import App from './app/App';
import { prepararIdioma } from './i18n';
import './app/styles.css';
import './app/mobile.css';

// Com outro idioma salvo, espera o catálogo para a interface não abrir em português.
void prepararIdioma().finally(() => {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
});

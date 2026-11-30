import React from 'react';
import ReactDOM from 'react-dom/client';
import '7.css/dist/7.css';
import App from './app/App';
import './app/styles.css';
import './app/mobile.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

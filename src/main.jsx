import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './styles.css';\n\nif ('serviceWorker' in navigator) {\n  window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}); });\n}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode><App /></React.StrictMode>
);
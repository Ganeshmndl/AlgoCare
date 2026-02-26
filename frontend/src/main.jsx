import React, { useMemo, useState, useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider, CssBaseline } from '@mui/material';
import App from './App.jsx';
import makeTheme from './theme.js';

function Root() {
  const [mode, setMode] = useState(localStorage.getItem('theme_mode') || 'light');
  const [module, setModule] = useState(localStorage.getItem('theme_module') || 'patient');
  const theme = useMemo(() => makeTheme(mode, module), [mode, module]);
  const toggleMode = () => {
    const next = mode === 'light' ? 'dark' : 'light';
    setMode(next);
    localStorage.setItem('theme_mode', next);
  };
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'theme_mode') setMode(e.newValue || 'light');
    };
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  }, []);
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <App toggleMode={toggleMode} mode={mode} setModule={setModule} module={module} />
      </BrowserRouter>
    </ThemeProvider>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>
);

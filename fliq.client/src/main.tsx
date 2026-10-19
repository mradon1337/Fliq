import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/fonts.css';
import './styles/theme.css';
import './styles/global.css';
import { App } from './App';

const root = document.getElementById('root');
if (!root) {
  throw new Error('Brak elementu #root w index.html.');
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

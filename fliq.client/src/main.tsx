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

// Tytuł z index.html jest dla wyszukiwarek bez JavaScriptu — dalej każda strona ustawia własny <title>,
// a dwa tytuły w <head> to błąd dla wyszukiwarek (React nie usuwa tego z HTML-a sam)
document.head.querySelectorAll('title').forEach((title) => title.remove());

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

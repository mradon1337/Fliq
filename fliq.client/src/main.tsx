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

// Tytuł, opis i adres kanoniczny z HTML-a (index.html albo strona statyczna z build/seoFiles.ts) są dla wyszukiwarek
// bez JavaScriptu. Dalej ustawia je aplikacja — przy każdej zmianie strony — a podwójne znaczniki to błąd dla
// wyszukiwarek (React nie usuwa tych z HTML-a sam). Treść statyczną w #root React podmienia sam.
document.head
  .querySelectorAll('title, meta[name="description"], link[rel="canonical"], style[data-seo-static]')
  .forEach((element) => element.remove());

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

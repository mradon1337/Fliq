import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/fonts.css';
import './styles/theme.css';
import './styles/global.css';
import { App } from './App';
import { loadWordDetails } from './data/wordDetails';
import { loadWords } from './data/words';
import { findWordBySlug } from './lib/words';

const root = document.getElementById('root');
if (!root) {
  throw new Error('Brak elementu #root w index.html.');
}

function start(container: HTMLElement) {
  // Tytuł, opis i adres kanoniczny z HTML-a (index.html albo strona statyczna z build/seoFiles.ts) są dla wyszukiwarek
  // bez JavaScriptu. Dalej ustawia je aplikacja — przy każdej zmianie strony — a podwójne znaczniki to błąd dla
  // wyszukiwarek (React nie usuwa tych z HTML-a sam). Treść statyczną w #root React podmienia sam; jej style
  // (<style data-seo-static>, tylko klasa .seo-static) zostają, bo usunięte przed podmianą dałyby klatkę bez stylów.
  document.head
    .querySelectorAll('title, meta[name="description"], link[rel="canonical"]')
    .forEach((element) => element.remove());

  createRoot(container).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

// Strona statyczna zostaje na ekranie, aż wczyta się słownik (a na stronie słowa — też jego wymowa i przykłady),
// bez mignięcia „Ładuję słówka…” między nią a aplikacją. Błąd wczytywania pokaże już aplikacja.
if (root.childElementCount > 0) {
  const slug = /^\/slowka\/([^/]+)\/?$/.exec(location.pathname)?.[1];
  loadWords()
    .then((words) => {
      const word = slug === undefined ? undefined : findWordBySlug(words, decodeURIComponent(slug));
      return word && loadWordDetails(word.id);
    })
    .then(
      () => start(root),
      () => start(root),
    );
} else {
  start(root);
}

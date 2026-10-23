import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/fonts.css';
import './styles/theme.css';
import './styles/global.css';
import { App } from './App';
import { loadManyDetails, loadWordDetails } from './data/wordDetails';
import { loadWords } from './data/words';
import { POLISH_WORDS_SHOWN } from './lib/seo';
import { findPolish, findWordBySlug } from './lib/words';
import type { Word } from './types/models';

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

/** Wymowa i przykłady, których strona potrzebuje od razu: słowa (/slowka/good) albo słów z tłumaczeniem (/po-angielsku/pokój). */
function pageDetails(words: readonly Word[], pathname: string): Promise<unknown> | undefined {
  const [, section, slug] = /^\/(slowka|po-angielsku)\/([^/]+)\/?$/.exec(pathname) ?? [];
  if (!slug) return undefined;
  const decoded = decodeURIComponent(slug);
  if (section === 'slowka') {
    const word = findWordBySlug(words, decoded);
    return word && loadWordDetails(word.id);
  }
  const entry = findPolish(words, decoded);
  return entry && loadManyDetails(entry.words.slice(0, POLISH_WORDS_SHOWN).map((word) => word.id));
}

// Strona statyczna zostaje na ekranie, aż wczyta się słownik (a na stronie słowa — też wymowa i przykłady),
// bez mignięcia „Ładuję słówka…” między nią a aplikacją. Błąd wczytywania pokaże już aplikacja.
if (root.childElementCount > 0) {
  loadWords()
    .then((words) => pageDetails(words, location.pathname))
    .then(
      () => start(root),
      () => start(root),
    );
} else {
  start(root);
}

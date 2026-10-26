import { formatNumber, plural } from '@/lib/format';
import { deckGuides } from '@/data/deckGuides';
import type { WordDetails } from '@/data/wordDetails';
import { deckDefinitions } from '@/lib/decks';
import { cefrLevel, partOfSpeechLabel, polishPath, polishRoutes, polishSlug, wordPath, type PolishEntry } from '@/lib/words';
import type { Word } from '@/types/models';

/*
 * Wyszukiwarki: adres kanoniczny, strony do indeksu (sitemap.xml, generowany przy budowaniu przez build/seoFiles.ts)
 * i strony wyłączone z indeksu. Znane trasy zna też serwer (Fliq.Server/Program.cs) — nieznane dostają 404.
 */

export const SITE_URL = 'https://fliq.fun';

/** Kontakt na stronie „O Fliq” i w polityce prywatności. */
export const CONTACT_EMAIL = 'mradon1337@gmail.com';

/**
 * Strony słów w indeksie: na razie najczęstsze i tylko z przykładami (samo tłumaczenie to za mało treści).
 * Reszta zostaje z `noindex`, dopóki nie zobaczymy w Search Console, jak Google przyjmuje pierwszą partię.
 */
export const INDEXED_WORD_RANK = 2000;

export function isIndexedWord(word: Word, details: WordDetails): boolean {
  return word.rank <= INDEXED_WORD_RANK && details.examples.length > 0;
}

/** Tyle angielskich słów pokazuje strona „pokój po angielsku” (z wymową i przykładem). */
export const POLISH_WORDS_SHOWN = 6;

/**
 * Strona „pokój po angielsku” w indeksie, gdy ma co porównać (co najmniej dwa angielskie słowa — z jednym byłaby
 * kopią strony tego słowa) i gdy to główne tłumaczenie słowa z indeksu (isIndexedWord). `details` — szczegóły
 * pokazanych słów, w tej samej kolejności.
 */
export function isIndexedPolish(entry: PolishEntry, details: readonly WordDetails[]): boolean {
  return (
    entry.words.length >= 2 &&
    entry.words
      .slice(0, POLISH_WORDS_SHOWN)
      .some((word, i) => polishSlug(word.pl) === entry.slug && details[i] !== undefined && isIndexedWord(word, details[i]))
  );
}

/**
 * Strony z treścią dla każdego — trafiają do sitemap.xml. `indexedWords` — słowa, dla których isIndexedWord,
 * `indexedPolish` — polskie słowa, dla których isIndexedPolish.
 */
export function publicPaths(indexedWords: readonly Word[], indexedPolish: readonly PolishEntry[] = []): string[] {
  return [
    '/',
    '/slowka',
    '/talie',
    ...deckDefinitions.map((deck) => `/talie/${deck.id}`),
    '/o-fliq',
    '/prywatnosc',
    ...indexedWords.map(wordPath),
    ...indexedPolish.map((entry) => polishPath(entry.pl)),
  ];
}

/** Ćwiczenia i strony zależne od konta: bez treści dla kogoś z wyszukiwarki, więc poza indeksem. */
const privatePaths = ['/quiz', '/wpisz', '/fiszki', '/trudne', '/statystyki', '/liga', '/logowanie'];

/**
 * Strony poza indeksem (po samym adresie): prywatne. O stronie słowa decyduje WordPage (isIndexedWord), bo zależy
 * to od słowa i jego przykładów — 10 000 podobnych stron naraz, wiele bez przykładów, Google mógłby uznać za
 * „cienką” treść i gorzej ocenić całą domenę.
 */
export function isNoindexPath(pathname: string): boolean {
  return privatePaths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

/**
 * Znane adresy dla serwera (Fliq.Server/SpaRoutes): słowa (numer → słowo, do przekierowań), talie i polskie słowa
 * (z zapisem bez polskich znaków, też do przekierowań).
 */
export function spaRoutes(words: readonly Word[]): {
  words: Record<string, string>;
  decks: string[];
  polish: string[];
  polishAscii: Record<string, string>;
} {
  const polish = polishRoutes(words);
  return {
    words: Object.fromEntries(words.map((word) => [word.id, wordPath(word).slice('/slowka/'.length)])),
    decks: deckDefinitions.map((deck) => deck.id),
    polish: polish.slugs,
    polishAscii: polish.ascii,
  };
}

/** Ścieżka z polskimi znakami zakodowanymi jak w adresie (/po-angielsku/pok%C3%B3j); już zakodowana zostaje bez zmian. */
function encodePath(path: string): string {
  try {
    return encodeURI(decodeURI(path));
  } catch {
    return encodeURI(path);
  }
}

/** Adres kanoniczny: zawsze https://fliq.fun, bez parametrów i końcowego ukośnika. */
export function canonicalUrl(pathname: string): string {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : '/';
  return SITE_URL + encodePath(path === '' ? '/' : path);
}

const escapeXml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** `lastModified` — dzień ostatniej zmiany treści strony (RRRR-MM-DD), nie dzień budowania. */
export function sitemapXml(pages: ReadonlyArray<{ path: string; lastModified: string }>): string {
  const urls = pages.map(
    (page) => `  <url>\n    <loc>${escapeXml(canonicalUrl(page.path))}</loc>\n    <lastmod>${page.lastModified}</lastmod>\n  </url>`,
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

export interface PageMeta {
  title: string;
  description: string;
}

/* Tytuły i opisy stron w indeksie — te same w aplikacji (React) i w statycznym HTML-u (src/seo/staticPages.tsx). */

export const homeMeta: PageMeta = {
  title: 'Fliq — 10 000 angielskich słówek za darmo',
  description:
    'Naucz się 10 000 najczęstszych angielskich słówek w krótkich codziennych rundach: quiz, fiszki i wpisywanie. Za darmo, bez rejestracji, po polsku.',
};

export const wordsMeta: PageMeta = {
  title: 'Słownik: 10 000 najczęstszych angielskich słów z tłumaczeniem · Fliq',
  description:
    'Najczęstsze angielskie słowa z polskim tłumaczeniem, częścią mowy i poziomem od A2 do C1. Wyszukaj słowo i dodaj je do nauki.',
};

export const decksMeta: PageMeta = {
  title: 'Talie angielskich słówek: poziomy, części mowy i tematy · Fliq',
  description:
    'Talie słówek od podstaw A2 do zaawansowanych C1, rzeczowniki i czasowniki oraz tematy: jedzenie, podróże, praca, zdrowie. Ucz się za darmo.',
};

export const aboutMeta: PageMeta = {
  title: 'O Fliq — darmowa nauka angielskich słówek · Fliq',
  description: 'Czym jest Fliq, skąd pochodzi lista 10 000 słów, jak liczymy poziomy A2–C1, jak działa nauka i odpowiedzi na najczęstsze pytania.',
};

export const privacyMeta: PageMeta = {
  title: 'Polityka prywatności · Fliq',
  description: 'Jakie dane zapisuje Fliq bez logowania i po zalogowaniu kontem Google, i jak je usunąć.',
};

/** Strona słowa: pod zapytania „kitchen po polsku”, „kitchen tłumaczenie”, „kitchen wymowa”. */
export function wordMeta(word: Word, details: WordDetails): PageMeta {
  const intro = `„${word.en}” po polsku to ${word.plAll.join(', ')} (${partOfSpeechLabel(word)}, poziom ${cefrLevel(word)}).`;
  const ipa = details.ipa ? ` Wymowa ${details.ipa}.` : '';
  // Przykład zamiast stałego zdania na końcu — każdy opis inny, a od razu widać słowo w użyciu
  const example = details.examples[0];
  const withTranslation = example && ` Przykład: „${example.en}” — ${example.pl}`;
  const exampleOnly = example && ` Przykład: „${example.en}”`;
  const ending =
    [withTranslation, exampleOnly].find((text) => text && (intro + ipa + text).length <= DESCRIPTION_LIMIT) ??
    ' Naucz się tego słowa za darmo we Fliq.';
  return {
    title: `${word.en} po polsku — ${word.plAll.slice(0, 2).join(', ')}: tłumaczenie, wymowa · Fliq`,
    description: intro + ipa + ending,
  };
}

/** „pokój” → „Pokój” (na początek tytułu). */
const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** „room, peace albo chamber”. */
function alternatives(items: readonly string[]): string {
  return items.length > 1 ? `${items.slice(0, -1).join(', ')} albo ${items.at(-1)}` : (items[0] ?? '');
}

/**
 * Strona polskiego słowa: pod zapytania „pokój po angielsku”, „jak jest pokój po angielsku”. Opis wymienia
 * angielskie słowa z wymową i znaczeniami, ile się zmieści.
 */
export function polishMeta(entry: PolishEntry, details: readonly WordDetails[]): PageMeta {
  const shown = entry.words.slice(0, POLISH_WORDS_SHOWN);
  const intro = `„${entry.pl}” po angielsku to ${alternatives(shown.slice(0, 4).map((word) => word.en))}.`;
  let description = intro;
  for (const [i, word] of shown.entries()) {
    const ipa = details[i]?.ipa ? ` ${details[i].ipa}` : '';
    const part = ` ${word.en}${ipa}: ${word.plAll.join(', ')}.`;
    if ((description + part).length > DESCRIPTION_LIMIT) break;
    description += part;
  }
  if (description === intro) description += ' Wymowa, przykłady i inne znaczenia każdego słowa.';
  return {
    title: `${capitalize(entry.pl)} po angielsku — ${shown.slice(0, 3).map((word) => word.en).join(', ')}: tłumaczenie, wymowa · Fliq`,
    description,
  };
}

/** Mniej więcej tyle znaków opisu pokazuje Google w wynikach. */
const DESCRIPTION_LIMIT = 170;

export function deckMeta(deck: { id: string; name: string; description: string }, wordCount: number): PageMeta {
  const count = formatNumber(wordCount);
  const words = plural(wordCount, 'angielskie słówko', 'angielskie słówka', 'angielskich słówek');
  return {
    title: deckGuides[deck.id]?.seoTitle ?? `${deck.name}: ${count} ${words} z tłumaczeniem · Fliq`,
    description: `${deck.description} ${count} ${plural(wordCount, 'słowo', 'słowa', 'słów')} z polskim tłumaczeniem — ucz się ich za darmo w quizie, na fiszkach i wpisując.`,
  };
}

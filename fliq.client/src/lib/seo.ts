import { formatNumber } from '@/lib/format';
import { deckGuides } from '@/data/deckGuides';
import type { WordDetails } from '@/data/wordDetails';
import { deckDefinitions } from '@/lib/decks';
import { cefrLevel, partOfSpeechLabel } from '@/lib/words';
import type { Word } from '@/types/models';

/*
 * Wyszukiwarki: adres kanoniczny, strony do indeksu (sitemap.xml, generowany przy budowaniu przez build/seoFiles.ts)
 * i strony wyłączone z indeksu. Znane trasy zna też serwer (Fliq.Server/Program.cs) — nieznane dostają 404.
 */

export const SITE_URL = 'https://fliq.fun';

/** Kontakt na stronie „O Fliq” i w polityce prywatności. */
export const CONTACT_EMAIL = 'mradon1337@gmail.com';

/**
 * Strony słów w indeksie: na razie najczęstsze, z wymową i przykładami. Reszta zostaje z `noindex`, dopóki nie
 * zobaczymy w Search Console, jak Google przyjmuje pierwszą partię — wtedy podniesiemy próg.
 */
export const INDEXED_WORD_RANK = 1000;

/** Strony z treścią dla każdego — trafiają do sitemap.xml. */
export function publicPaths(words: readonly Word[]): string[] {
  return [
    '/',
    '/slowka',
    '/talie',
    ...deckDefinitions.map((deck) => `/talie/${deck.id}`),
    '/o-fliq',
    '/prywatnosc',
    ...words.filter((word) => word.rank <= INDEXED_WORD_RANK).map((word) => `/slowka/${word.id}`),
  ];
}

/** Ćwiczenia i strony zależne od konta: bez treści dla kogoś z wyszukiwarki, więc poza indeksem. */
const privatePaths = ['/quiz', '/wpisz', '/fiszki', '/trudne', '/statystyki', '/liga', '/logowanie'];

/**
 * Strony poza indeksem: prywatne oraz strony słówek spoza pierwszej partii (INDEXED_WORD_RANK). 10 000 podobnych
 * stron naraz, wiele bez przykładów, Google mógłby uznać za „cienką” treść i gorzej ocenić całą domenę.
 */
export function isNoindexPath(pathname: string): boolean {
  if (privatePaths.some((path) => pathname === path || pathname.startsWith(`${path}/`))) return true;
  if (!pathname.startsWith('/slowka/')) return false;
  const rank = /^\/slowka\/(\d+)$/.exec(pathname)?.[1];
  return rank === undefined || Number(rank) > INDEXED_WORD_RANK;
}

/** Adres kanoniczny: zawsze https://fliq.fun, bez parametrów i końcowego ukośnika. */
export function canonicalUrl(pathname: string): string {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : '/';
  return SITE_URL + (path === '' ? '/' : path);
}

const escapeXml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function sitemapXml(paths: readonly string[], lastModified: string): string {
  const urls = paths.map((path) => `  <url>\n    <loc>${escapeXml(canonicalUrl(path))}</loc>\n    <lastmod>${lastModified}</lastmod>\n  </url>`);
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
  description: 'Czym jest Fliq, skąd pochodzi lista 10 000 słów, jak działa nauka i jak się z nami skontaktować.',
};

export const privacyMeta: PageMeta = {
  title: 'Polityka prywatności · Fliq',
  description: 'Jakie dane zapisuje Fliq bez logowania i po zalogowaniu kontem Google, i jak je usunąć.',
};

/** Strona słowa: pod zapytania „kitchen po polsku”, „kitchen tłumaczenie”, „kitchen wymowa”. */
export function wordMeta(word: Word, details: WordDetails): PageMeta {
  const extras = [details.ipa && `Wymowa ${details.ipa}`, details.examples.length > 0 && 'przykładowe zdania z tłumaczeniem']
    .filter(Boolean)
    .join(', ');
  return {
    title: `${word.en} po polsku — ${word.plAll.slice(0, 2).join(', ')}: tłumaczenie, wymowa · Fliq`,
    description:
      `„${word.en}” po polsku to ${word.plAll.join(', ')} (${partOfSpeechLabel(word)}, poziom ${cefrLevel(word)}). ` +
      (extras ? `${extras.charAt(0).toUpperCase()}${extras.slice(1)}. ` : '') +
      'Naucz się tego słowa za darmo we Fliq.',
  };
}

export function deckMeta(deck: { id: string; name: string; description: string }, wordCount: number): PageMeta {
  const count = formatNumber(wordCount);
  return {
    title: deckGuides[deck.id]?.seoTitle ?? `${deck.name}: ${count} angielskich słówek z tłumaczeniem · Fliq`,
    description: `${deck.description} ${count} słów z polskim tłumaczeniem — ucz się ich za darmo w quizie, na fiszkach i wpisując.`,
  };
}

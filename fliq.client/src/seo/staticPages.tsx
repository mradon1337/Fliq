/* eslint-disable react-refresh/only-export-components -- plik nie trafia do przeglądarki: generuje HTML przy budowaniu */
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { fitText } from '@/lib/fitText';
import { emptyProgress } from '@/lib/mastery';
import { deckDefinitions, deckGroups, deckWords, decksWith } from '@/lib/decks';
import { formatNumber, plural } from '@/lib/format';
import {
  aboutMeta,
  canonicalUrl,
  CONTACT_EMAIL,
  deckMeta,
  decksMeta,
  homeMeta,
  INDEXED_WORD_RANK,
  isIndexedPolish,
  isIndexedWord,
  POLISH_WORDS_SHOWN,
  polishMeta,
  privacyMeta,
  wordMeta,
  wordsMeta,
  SITE_URL,
  type PageMeta,
} from '@/lib/seo';
import {
  cefrLevel,
  neighborWords,
  partOfSpeechLabel,
  polishEntries,
  polishPath,
  polishSlug,
  relatedWords,
  translationGroups,
  wordPath,
  type PolishEntry,
} from '@/lib/words';
import { exampleWith } from '@/lib/examples';
import { detailsFile, loadManyDetails, loadWordDetails, type WordDetails } from '@/data/wordDetails';
import { XP_REWARD } from '@/lib/xp';
import { DeckGuide } from '@/components/DeckGuide';
import { ExampleSource, FliqMark } from '@/components/ExampleSource';
import { PolishSummary } from '@/components/PolishSummary';
import { aboutFaq } from '@/data/aboutFaq';
import { deckGuides } from '@/data/deckGuides';
import { AboutPage } from '@/pages/AboutPage';
import { PrivacyPage } from '@/pages/PrivacyPage';
import type { Word } from '@/types/models';

/*
 * Statyczny HTML stron w indeksie, generowany przy budowaniu (build/seoFiles.ts) — dla wyszukiwarek i botów AI,
 * które nie uruchamiają JavaScriptu, i na pierwszy widok, zanim wczyta się aplikacja. React po starcie podmienia
 * zawartość #root na aplikację, więc treść musi mówić to samo co strony w aplikacji, tylko prościej.
 */

export interface StaticPage extends PageMeta {
  path: string;
  /** Treść do wstawienia w #root. */
  html: string;
  /** Dodatkowe dane strukturalne (WebSite i WebApplication są w index.html). */
  jsonLd: object[];
  /** Moduły z src/data, które strona wczyta od razu (np. „./details/01.tsv”) — w HTML-u jako modulepreload. */
  preload?: string[];
  /**
   * Słowa (id), z których danych powstaje treść strony — datę zmiany do sitemap.xml liczymy z ich wierszy
   * w słowniku i plikach szczegółów, nie z całych plików. Bez tego pola: z całych plików danych.
   */
  wordIds?: string[];
}

/** Tyle słów pokazujemy w tabeli talii — resztę zobaczy w aplikacji. */
const TABLE_LIMIT = 300;

const byRank = (words: readonly Word[]) => [...words].sort((a, b) => a.rank - b.rank);

function breadcrumbs(items: ReadonlyArray<{ name: string; path: string }>): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({ '@type': 'ListItem', position: i + 1, name: item.name, item: canonicalUrl(item.path) })),
  };
}

function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="seo-static">
      <nav aria-label="Główna nawigacja">
        <a href="/" className="seo-logo">
          fliq.
        </a>{' '}
        <a href="/talie">Talie</a> <a href="/slowka">Słówka</a> <a href="/quiz">Quiz</a> <a href="/fiszki">Fiszki</a>
      </nav>
      <main>{children}</main>
      <footer>
        <a href="/o-fliq">O Fliq</a> · <a href="/prywatnosc">Polityka prywatności</a>
      </footer>
    </div>
  );
}

function WordTable({ words, caption }: { words: readonly Word[]; caption: string }) {
  return (
    <table>
      <caption>{caption}</caption>
      <thead>
        <tr>
          <th scope="col">Angielski</th>
          <th scope="col">Polski</th>
          <th scope="col">Część mowy</th>
          <th scope="col">Poziom</th>
        </tr>
      </thead>
      <tbody>
        {words.map((word) => (
          <tr key={word.id}>
            <td lang="en">
              <a href={wordPath(word)}>{word.en}</a>
            </td>
            <td>{word.plAll.join(', ')}</td>
            <td>{partOfSpeechLabel(word)}</td>
            <td>{cefrLevel(word)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function HowItWorks() {
  return (
    <>
      <h2>Jak to działa</h2>
      <ol>
        <li>Grasz krótką rundę: wybierasz tłumaczenie z czterech, wpisujesz je sam albo przeglądasz fiszki.</li>
        <li>Słowo jest zaliczone, gdy trafisz je 3 razy z rzędu — błąd zeruje licznik, więc zostaje tylko to, co umiesz.</li>
        <li>
          Zaczynasz od najczęstszych słów i idziesz w górę listy, od poziomu A2 do C1. Cel dnia, seria dni i statystyki
          pilnują regularności.
        </li>
      </ol>
    </>
  );
}

function deckCount(deck: (typeof deckDefinitions)[number], words: readonly Word[]) {
  return deckWords(deck, words, emptyProgress).length;
}

function DeckLinks({ words }: { words: readonly Word[] }) {
  return (
    <>
      {deckGroups.map((group) => (
        <section key={group.id}>
          <h3>{group.title}</h3>
          <ul>
            {deckDefinitions
              .filter((deck) => deck.group === group.id)
              .map((deck) => (
                <li key={deck.id}>
                  <a href={`/talie/${deck.id}`}>{deck.name}</a> ({deck.levelLabel}, {formatNumber(deckCount(deck, words))}{' '}
                  {plural(deckCount(deck, words), 'słowo', 'słowa', 'słów')}) —{' '}
                  {deck.description}
                </li>
              ))}
          </ul>
        </section>
      ))}
    </>
  );
}

function homePage(words: readonly Word[]): StaticPage {
  const html = (
    <Layout>
      <h1>10 000 angielskich słówek za darmo</h1>
      <p>
        Fliq to darmowa aplikacja do nauki {formatNumber(words.length)} najczęstszych angielskich słów, po polsku. Krótkie
        codzienne rundy, bez rejestracji — postęp zapisuje się w przeglądarce, a po zalogowaniu kontem Google także na
        koncie.
      </p>
      <p>
        <a href="/quiz" className="seo-cta">
          Zacznij — bez rejestracji
        </a>
      </p>
      <HowItWorks />
      <h2>Tryby nauki</h2>
      <ul>
        <li>
          <a href="/quiz">Szybki wybór</a> — cztery odpowiedzi, {XP_REWARD.quiz} XP za trafienie.
        </li>
        <li>
          <a href="/wpisz">Wpisz sam</a> — tłumaczenie wpisujesz z klawiatury, {XP_REWARD.type} XP za trafienie.
        </li>
        <li>
          <a href="/fiszki">Fiszki</a> — szybki przegląd słów bez oceniania.
        </li>
      </ul>
      <h2>Talie słówek</h2>
      <DeckLinks words={words} />
      <p>
        Całą listę przejrzysz w <a href="/slowka">słowniku</a>.
      </p>
    </Layout>
  );
  return { path: '/', ...homeMeta, html: renderToStaticMarkup(html), jsonLd: [] };
}

function wordsPage(words: readonly Word[]): StaticPage {
  // Cała pierwsza partia stron słów — inaczej część z nich byłaby osiągalna tylko z mapy strony
  const top = byRank(words).filter((word) => word.rank <= INDEXED_WORD_RANK);
  const html = (
    <Layout>
      <h1>Słówka — {formatNumber(words.length)} najczęstszych angielskich słów z tłumaczeniem</h1>
      <p>
        {formatNumber(words.length)} najczęstszych angielskich słów z polskim tłumaczeniem, częścią mowy i poziomem. W
        aplikacji wyszukasz każde z nich po angielsku albo po polsku i dodasz do nauki.
      </p>
      <WordTable words={top} caption={`${formatNumber(INDEXED_WORD_RANK)} najczęstszych angielskich słów`} />
    </Layout>
  );
  return {
    path: '/slowka',
    ...wordsMeta,
    html: renderToStaticMarkup(html),
    jsonLd: [breadcrumbs([{ name: 'Fliq', path: '/' }, { name: 'Słówka', path: '/slowka' }])],
  };
}

function decksPage(words: readonly Word[]): StaticPage {
  const html = (
    <Layout>
      <h1>Talie — angielskie słówka według poziomu, części mowy i tematu</h1>
      <p>
        Talia to wycinek słownika: poziom trudności, część mowy albo temat. Każdą możesz ćwiczyć osobno w quizie, na
        fiszkach i wpisując tłumaczenia.
      </p>
      <DeckLinks words={words} />
    </Layout>
  );
  return {
    path: '/talie',
    ...decksMeta,
    html: renderToStaticMarkup(html),
    jsonLd: [breadcrumbs([{ name: 'Fliq', path: '/' }, { name: 'Talie', path: '/talie' }])],
  };
}

function deckPage(deck: (typeof deckDefinitions)[number], words: readonly Word[]): StaticPage {
  const list = byRank(deckWords(deck, words, emptyProgress));
  const shown = list.slice(0, TABLE_LIMIT);
  const meta = deckMeta(deck, list.length);
  const path = `/talie/${deck.id}`;
  const html = (
    <Layout>
      <p>
        <a href="/talie">← Wszystkie talie</a>
      </p>
      <h1>{deck.name}</h1>
      <p>{deck.description}</p>
      <p>
        Talia ma {formatNumber(list.length)} {plural(list.length, 'angielskie słowo', 'angielskie słowa', 'angielskich słów')} (
        {deck.levelLabel}). Ćwiczysz je w quizie, wpisując
        tłumaczenie albo na fiszkach — słowo jest zaliczone po trzech dobrych odpowiedziach z rzędu.{' '}
        <a href={`/quiz?talia=${deck.id}`}>Ucz się tej talii</a>
      </p>
      {/* Opis przed tabelą: treść do przeczytania (i zacytowania) od razu, a nie pod 300 wierszami */}
      {deckGuides[deck.id] && <DeckGuide name={deck.name} guide={deckGuides[deck.id]!} />}
      <WordTable
        words={shown}
        caption={
          list.length > shown.length
            ? `${shown.length} najczęstszych z ${formatNumber(list.length)} słów talii`
            : `Wszystkie słowa talii (${list.length})`
        }
      />
    </Layout>
  );
  return {
    path,
    ...meta,
    html: renderToStaticMarkup(html),
    jsonLd: [
      breadcrumbs([
        { name: 'Fliq', path: '/' },
        { name: 'Talie', path: '/talie' },
        { name: deck.name, path },
      ]),
      {
        '@context': 'https://schema.org',
        '@type': 'DefinedTermSet',
        '@id': `${SITE_URL}${path}#slowa`,
        name: `${deck.name} — angielskie słówka`,
        url: canonicalUrl(path),
        inLanguage: 'pl-PL',
        hasDefinedTerm: shown.slice(0, 50).map((word) => ({
          '@type': 'DefinedTerm',
          name: word.en,
          inLanguage: 'en',
          description: word.plAll.join(', '),
        })),
      },
    ],
  };
}

/** Ta sama strona co w aplikacji; jej tytuł i opis trafiają do <head> osobno. */
function appPage(path: string, meta: PageMeta, page: ReactNode, jsonLd: object[] = []): StaticPage {
  const html = renderToStaticMarkup(<Layout>{page}</Layout>)
    .replace(/<title>.*?<\/title>/, '')
    .replace(/<meta name="description"[^>]*>/, '');
  return { path, ...meta, html, jsonLd };
}

/** Wszystkie strony statyczne — te same adresy co w sitemap.xml. */
function WordLinks({ words }: { words: readonly Word[] }) {
  return (
    <ul>
      {words.map((word) => (
        <li key={word.id}>
          <a href={wordPath(word)} lang="en">
            {word.en}
          </a>{' '}
          — {word.pl}
        </li>
      ))}
    </ul>
  );
}

function wordPage(word: Word, details: WordDetails, words: readonly Word[]): StaticPage {
  const path = wordPath(word);
  const groups = translationGroups(word, words);
  const related = relatedWords(word, words, groups.flatMap((group) => group.words));
  const decks = decksWith(word);
  const { previous, next } = neighborWords(word, words);
  const html = (
    <Layout>
      <p>
        <a href="/slowka">← Wszystkie słówka</a>
      </p>
      {/* Rozmiar jak w aplikacji (WordPage) — gdyby słowo w aplikacji było większe, Google liczyłby LCP od jej startu */}
      <h1 lang="en" className="seo-word" style={fitText(word.en)}>
        {word.en}
      </h1>
      <p>
        <strong>Po polsku:</strong>{' '}
        {word.plAll.map((pl, i) => (
          <span key={pl}>
            {i > 0 && ', '}
            <a href={polishPath(pl)}>{pl}</a>
          </span>
        ))}
      </p>
      <p>
        {partOfSpeechLabel(word)} · poziom {cefrLevel(word)} · {formatNumber(word.rank)}. miejsce na liście częstości
        {details.ipa && <> · wymowa (US): {details.ipa}</>}
      </p>
      {details.examples.length > 0 && (
        <>
          <h2>Przykłady</h2>
          <ul>
            {details.examples.map((example) => (
              <li key={example.en}>
                <span lang="en">{example.en}</span> — {example.pl}
                <FliqMark example={example} among={details.examples} />
              </li>
            ))}
          </ul>
          <ExampleSource examples={details.examples} />
        </>
      )}
      {groups.map((group) => (
        <section key={group.pl}>
          <h2>Inne słowa z tłumaczeniem „{group.pl}”</h2>
          <WordLinks words={group.words} />
          <p>
            <a href={polishPath(group.pl)}>{group.pl} po angielsku — porównanie słów</a>
          </p>
        </section>
      ))}
      {related.length > 0 && (
        <>
          <h2>Podobne słowa</h2>
          <WordLinks words={related} />
        </>
      )}
      {decks.length > 0 && (
        <>
          <h2>W taliach</h2>
          <ul>
            {decks.map((deck) => (
              <li key={deck.id}>
                <a href={`/talie/${deck.id}`}>{deck.name}</a> ({deck.levelLabel})
              </li>
            ))}
          </ul>
        </>
      )}
      <p>
        {previous && (
          <>
            Poprzednie słowo: <a href={wordPath(previous)}>{previous.en}</a> ({previous.pl}).{' '}
          </>
        )}
        {next && (
          <>
            Następne słowo: <a href={wordPath(next)}>{next.en}</a> ({next.pl}).
          </>
        )}
      </p>
      <p>
        <a href="/quiz" className="seo-cta">
          Ucz się słówek za darmo
        </a>
      </p>
    </Layout>
  );
  return {
    path,
    ...wordMeta(word, details),
    html: renderToStaticMarkup(html),
    preload: [detailsFile(word.rank)],
    wordIds: [word, previous, next].flatMap((item) => (item ? [item.id] : [])),
    jsonLd: [
      breadcrumbs([
        { name: 'Fliq', path: '/' },
        { name: 'Słówka', path: '/slowka' },
        { name: word.en, path },
      ]),
      {
        '@context': 'https://schema.org',
        '@type': 'DefinedTerm',
        '@id': `${SITE_URL}${path}#haslo`,
        name: word.en,
        inLanguage: 'en',
        description: `Po polsku: ${word.plAll.join(', ')}`,
        url: canonicalUrl(path),
        inDefinedTermSet: {
          '@type': 'DefinedTermSet',
          name: '10 000 najczęstszych angielskich słów',
          url: canonicalUrl('/slowka'),
        },
      },
    ],
  };
}

function polishPage(entry: PolishEntry, details: readonly WordDetails[]): StaticPage {
  const path = polishPath(entry.pl);
  const shown = entry.words.slice(0, POLISH_WORDS_SHOWN);
  const main = shown.filter((word) => polishSlug(word.pl) === entry.slug);
  const examples = shown.map((_, i) => exampleWith(details[i]?.examples ?? [], entry.pl));
  const html = (
    <Layout>
      <p>
        <a href="/slowka">← Wszystkie słówka</a>
      </p>
      <h1>
        <span lang="pl" className="seo-word" style={fitText(entry.pl)}>
          {entry.pl}
        </span>{' '}
        po angielsku
      </h1>
      <p>
        <PolishSummary pl={entry.pl} main={main} others={shown.filter((word) => !main.includes(word))} /> Które wybrać,
        zależy od znaczenia — porównaj inne tłumaczenia i przykłady każdego słowa.
      </p>
      {shown.map((word, i) => {
        const example = examples[i];
        return (
          <section key={word.id}>
            <h2 lang="en">
              <a href={wordPath(word)}>{word.en}</a>
            </h2>
            <p>
              {partOfSpeechLabel(word)} · poziom {cefrLevel(word)}
              {details[i]?.ipa && <> · wymowa (US): {details[i].ipa}</>}
            </p>
            <p>Znaczenia: {word.plAll.join(', ')}</p>
            {example && (
              <p>
                Przykład: <span lang="en">{example.en}</span> — {example.pl}
                <FliqMark example={example} among={examples.filter((other) => other !== undefined)} />
              </p>
            )}
          </section>
        );
      })}
      <ExampleSource examples={examples.filter((example) => example !== undefined)} />
      <p>
        <a href="/quiz" className="seo-cta">
          Ucz się słówek za darmo
        </a>
      </p>
    </Layout>
  );
  return {
    path,
    ...polishMeta(entry, details),
    html: renderToStaticMarkup(html),
    preload: [...new Set(shown.map((word) => detailsFile(word.rank)))],
    wordIds: shown.map((word) => word.id),
    jsonLd: [
      breadcrumbs([
        { name: 'Fliq', path: '/' },
        { name: 'Słówka', path: '/slowka' },
        { name: `${entry.pl} po angielsku`, path },
      ]),
    ],
  };
}

/**
 * llms.txt (https://llmstxt.org): krótki opis serwisu i najważniejsze adresy dla asystentów AI (ChatGPT, Perplexity,
 * Claude), w Markdownie. Te same dane co strony statyczne, więc lista talii i liczby same się aktualizują.
 */
export function llmsTxt(words: readonly Word[]): string {
  const count = formatNumber(words.length);
  const link = (name: string, path: string, description: string) => `- [${name}](${canonicalUrl(path)}): ${description}`;
  return [
    '# Fliq',
    '',
    `> Darmowa aplikacja po polsku do nauki ${count} najczęstszych angielskich słów — w krótkich rundach: quiz, fiszki i wpisywanie tłumaczeń. Bez rejestracji, w przeglądarce na komputerze i telefonie.`,
    '',
    `Słowa są ułożone według częstości użycia i podzielone na poziomy A2–C1. Każde ma polskie tłumaczenia, część mowy i poziom, większość także wymowę (IPA) i przykładowe zdania z tłumaczeniem. Słowo jest zaliczone po trzech dobrych odpowiedziach z rzędu. Kontakt: ${CONTACT_EMAIL}.`,
    '',
    '## Najważniejsze strony',
    '',
    link('Słownik', '/slowka', `${count} najczęstszych angielskich słów z polskim tłumaczeniem, częścią mowy i poziomem.`),
    link('Talie', '/talie', 'wycinki słownika według poziomu, części mowy i tematu.'),
    link('O Fliq', '/o-fliq', 'skąd jest lista słów, jak działa nauka, źródła wymowy i przykładów.'),
    '',
    '## Strony słów',
    '',
    `- Angielskie słowo: ${SITE_URL}/slowka/<słowo>, np. ${link('good', '/slowka/good', 'tłumaczenia, wymowa, przykłady, słowa o tym samym znaczeniu i z tej samej rodziny.').slice(2)}`,
    `- Polskie słowo: ${SITE_URL}/po-angielsku/<słowo>, np. ${link('pokój po angielsku', '/po-angielsku/pokój', 'angielskie odpowiedniki (room, peace) z wymową, znaczeniami i przykładem — które wybrać.').slice(2)}`,
    '',
    '## Talie',
    '',
    ...deckDefinitions.map((deck) => {
      const n = deckCount(deck, words);
      return link(deck.name, `/talie/${deck.id}`, `${deck.description} ${deck.levelLabel}, ${formatNumber(n)} ${plural(n, 'słowo', 'słowa', 'słów')}.`);
    }),
    '',
    '## Źródła danych',
    '',
    '- Przykładowe zdania: Tatoeba (https://tatoeba.org), licencja CC BY 2.0 FR; dla słów, których Tatoeba nie ma — przygotowane przez Fliq.',
    '- Wymowa: CMU Pronouncing Dictionary (https://github.com/cmusphinx/cmudict).',
    '',
    '## Optional',
    '',
    link('Polityka prywatności', '/prywatnosc', 'jakie dane zapisuje Fliq i jak je usunąć.'),
    '',
  ].join('\n');
}

/** Polskie słowa w indeksie (isIndexedPolish) ze szczegółami pokazanych angielskich słów. */
export async function indexedPolish(words: readonly Word[]): Promise<Array<{ entry: PolishEntry; details: WordDetails[] }>> {
  // Najpierw tanie warunki: co najmniej dwa słowa, w tym słowo z indeksu z tym głównym tłumaczeniem
  const candidates = polishEntries(words)
    .filter(
      (entry) =>
        entry.words.length >= 2 &&
        entry.words.slice(0, POLISH_WORDS_SHOWN).some((word) => word.rank <= INDEXED_WORD_RANK && polishSlug(word.pl) === entry.slug),
    )
    .sort((a, b) => a.words[0]!.rank - b.words[0]!.rank);
  const details = await Promise.all(candidates.map((entry) => loadManyDetails(entry.words.slice(0, POLISH_WORDS_SHOWN).map((w) => w.id))));
  return candidates.map((entry, i) => ({ entry, details: details[i]! })).filter((item) => isIndexedPolish(item.entry, item.details));
}

/** Słowa w indeksie (isIndexedWord) z wymową i przykładami, od najczęstszego. */
export async function indexedWords(words: readonly Word[]): Promise<Array<{ word: Word; details: WordDetails }>> {
  const candidates = byRank(words).filter((word) => word.rank <= INDEXED_WORD_RANK);
  const details = await Promise.all(candidates.map((word) => loadWordDetails(word.id)));
  return candidates.map((word, i) => ({ word, details: details[i]! })).filter((entry) => isIndexedWord(entry.word, entry.details));
}

export async function staticPages(words: readonly Word[]): Promise<StaticPage[]> {
  const indexed = await indexedWords(words);
  const polish = await indexedPolish(words);
  return [
    homePage(words),
    wordsPage(words),
    decksPage(words),
    ...deckDefinitions.map((deck) => deckPage(deck, words)),
    appPage('/o-fliq', aboutMeta, <AboutPage />, [
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: aboutFaq.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: { '@type': 'Answer', text: item.answer },
        })),
      },
    ]),
    appPage('/prywatnosc', privacyMeta, <PrivacyPage />),
    ...indexed.map(({ word, details }) => wordPage(word, details, words)),
    ...polish.map(({ entry, details }) => polishPage(entry, details)),
  ];
}

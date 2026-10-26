import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import plugin from '@vitejs/plugin-react';
import { createServer, type Plugin } from 'vite';
import { compactWordsCsv } from './compactWordsCsv.ts';

/* Moduły aplikacji wczytywane przy budowaniu — opisane tu, bo ten projekt TS nie zna aliasu `@` (bez importu typów). */

interface StaticPage {
  path: string;
  title: string;
  description: string;
  html: string;
  jsonLd: object[];
  preload?: string[];
  wordIds?: string[];
}

interface SeoModule {
  publicPaths: (indexedWords: unknown[], indexedPolish: unknown[]) => string[];
  spaRoutes: (words: unknown) => object;
  sitemapXml: (pages: ReadonlyArray<{ path: string; lastModified: string }>) => string;
  canonicalUrl: (pathname: string) => string;
}

/** Szablon stron statycznych — jego zmiana zmienia wygląd i treść wszystkich stron. */
const TEMPLATE_SOURCES = [
  'index.html',
  'src/seo',
  'src/lib/seo.ts',
  'src/lib/examples.ts',
  'src/lib/format.ts',
  'src/components/ExampleSource.tsx',
  'src/components/PolishSummary.tsx',
];
/** Dane stron bez `wordIds` (listy słów, talie, strona główna) — liczą się całe pliki. */
const DATA_SOURCES = ['src/data/words.csv', 'src/data/categories.ts', 'src/data/deckGuides.ts', 'src/lib/decks.ts'];

/**
 * Data ostatniej zmiany treści strony do <lastmod> w sitemap.xml: dzień ostatniego commita w jej źródłach.
 * Strona słowa (i polska) bierze daty tylko swoich wierszy w słowniku i pliku szczegółów (`git blame`) — inaczej
 * poprawka jednego tłumaczenia „zmieniałaby” wszystkie strony naraz, a takie daty Google pomija.
 * Bez historii gita (np. katalog bez repozytorium) — dzisiejsza data.
 */
function lastCommitDays(root: string): (page: { preload?: string[]; wordIds?: string[] }) => string {
  const today = new Date().toISOString().slice(0, 10);
  const git = (args: string[]) => {
    try {
      return execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
    } catch {
      return '';
    }
  };
  const fileDays = new Map<string, string>();
  const dayOf = (files: readonly string[]) => {
    const key = files.join('|');
    let day = fileDays.get(key);
    if (day === undefined) {
      day = git(['log', '-1', '--format=%cs', '--', ...files]).trim() || today;
      fileDays.set(key, day);
    }
    return day;
  };
  // Dzień ostatniej zmiany każdego wiersza pliku, po id z pierwszej kolumny (CSV albo TSV)
  const rowDays = new Map<string, Map<string, string>>();
  const rowsOf = (file: string) => {
    let rows = rowDays.get(file);
    if (!rows) {
      rows = new Map();
      let time = 0;
      let zone = '+0000';
      for (const line of git(['blame', '--line-porcelain', '--', file]).split('\n')) {
        if (line.startsWith('committer-time ')) time = Number(line.slice(15));
        else if (line.startsWith('committer-tz ')) zone = line.slice(13);
        else if (line.startsWith('\t')) {
          const offset = (zone.startsWith('-') ? -1 : 1) * (Number(zone.slice(1, 3)) * 60 + Number(zone.slice(3, 5))) * 60;
          rows.set(line.slice(1).split(/[,\t]/, 1)[0], new Date((time + offset) * 1000).toISOString().slice(0, 10));
        }
      }
      rowDays.set(file, rows);
    }
    return rows;
  };
  const latest = (days: string[]) => days.sort().at(-1)!;
  return (page) => {
    const dataFiles = (page.preload ?? []).map((module) => path.posix.join('src/data', module));
    if (!page.wordIds) return latest([dayOf(TEMPLATE_SOURCES), dayOf(DATA_SOURCES), ...dataFiles.map((file) => dayOf([file]))]);
    const days = [dayOf(TEMPLATE_SOURCES)];
    for (const file of ['src/data/words.csv', ...dataFiles]) {
      const rows = rowsOf(file);
      for (const id of page.wordIds) days.push(rows.get(id) ?? today);
    }
    return latest(days);
  };
}

/** Wygląd treści statycznej, zanim aplikacja ją podmieni (zmienne z theme.css są już w arkuszu aplikacji). */
const STATIC_CSS = `
.seo-static{max-width:960px;margin:0 auto;padding:24px 20px 48px;font-family:var(--font);color:var(--tx);line-height:1.55}
.seo-static nav{display:flex;flex-wrap:wrap;align-items:baseline;gap:16px;margin-bottom:20px}
.seo-static a{color:var(--acc)}
.seo-static .seo-logo{font-weight:900;font-size:26px;color:var(--tx);text-decoration:none}
.seo-static h1{font-weight:900;font-size:clamp(30px,5vw,44px);letter-spacing:-1px;line-height:1.1;margin:8px 0 12px}
.seo-static .seo-word{font-size:clamp(26px,calc(110vw / var(--chars,6)),64px);letter-spacing:-1.5px;line-height:1.05;overflow-wrap:break-word}
.seo-static h2{font-weight:900;font-size:24px;margin:28px 0 8px}
.seo-static h3{font-weight:900;font-size:18px;margin:16px 0 6px}
.seo-static p,.seo-static li{margin:6px 0}
.seo-static ul{list-style:disc;padding-left:22px}
.seo-static ol{list-style:decimal;padding-left:22px}
.seo-static table{border-collapse:collapse;width:100%;margin:12px 0;font-size:15px}
.seo-static caption{text-align:left;font-weight:800;margin-bottom:6px}
.seo-static th,.seo-static td{border-bottom:1px solid var(--br);padding:6px 8px;text-align:left;vertical-align:top}
.seo-static .seo-cta{display:inline-block;padding:12px 22px;border-radius:999px;background:var(--cta);color:var(--cta-fg);font-weight:900;text-decoration:none}
.seo-static footer{margin-top:32px;font-size:14px}`;

const escapeAttr = (text: string) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// JSON w <script>: bez „</script>” w środku
const jsonScript = (data: object) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

/** Zamienia dokładnie jedno wystąpienie — zmiana w index.html, której to nie przewiduje, zatrzymuje budowanie. */
function replaceOnce(html: string, pattern: RegExp, replacement: string, what: string): string {
  const matches = html.match(new RegExp(pattern.source, 'g'));
  if (matches?.length !== 1) throw new Error(`seoFiles: w index.html ${what} występuje ${matches?.length ?? 0} razy zamiast raz.`);
  return html.replace(pattern, () => replacement);
}

/** `preload` — pliki JS, których strona potrzebuje od razu (np. wymowa i przykłady na stronie słowa). */
export function renderStaticPage(template: string, page: StaticPage, canonical: string, preload: readonly string[] = []): string {
  let html = template;
  html = replaceOnce(html, /<title>[^<]*<\/title>/, `<title>${escapeAttr(page.title)}</title>`, '<title>');
  html = replaceOnce(html, /<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${escapeAttr(page.description)}" />`, 'opis');
  html = replaceOnce(html, /<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${escapeAttr(page.title)}" />`, 'og:title');
  html = replaceOnce(
    html,
    /<meta property="og:description" content="[^"]*" \/>/,
    `<meta property="og:description" content="${escapeAttr(page.description)}" />`,
    'og:description',
  );
  const head = [
    `<link rel="canonical" href="${escapeAttr(canonical)}" />`,
    `<meta property="og:url" content="${escapeAttr(canonical)}" />`,
    ...page.jsonLd.map(jsonScript),
    ...preload.map((href) => `<link rel="modulepreload" crossorigin href="${escapeAttr(href)}" />`),
    `<style data-seo-static>${STATIC_CSS}</style>`,
  ].join('\n    ');
  html = replaceOnce(html, /<\/head>/, `    ${head}\n  </head>`, '</head>');
  return replaceOnce(html, /<div id="root"><\/div>/, `<div id="root">${page.html}</div>`, '#root');
}

/**
 * Po zbudowaniu aplikacji:
 * - sitemap.xml z listą stron z kodu aplikacji (src/lib/seo.ts) — nowa talia trafia do mapy strony sama,
 * - statyczny HTML stron w indeksie (src/seo/staticPages.tsx): dist/talie/jedzenie/index.html itd.,
 *   a dist/index.html staje się stroną główną; pustą powłokę dla pozostałych tras serwer bierze z dist/app.html.
 * Kod aplikacji wczytuje Vite w trybie SSR.
 */
export function seoFiles(): Plugin {
  let root = '';
  let outDir = '';
  let base = '/';
  // Moduł z src/data (np. „./details/01.tsv”) → plik JS w buildzie, do modulepreload na stronach statycznych
  const dataChunks = new Map<string, string>();
  return {
    name: 'fliq-seo-files',
    apply: 'build',
    configResolved(config) {
      root = config.root;
      outDir = path.resolve(config.root, config.build.outDir);
      base = config.base;
    },
    generateBundle(_options, bundle) {
      for (const file of Object.values(bundle)) {
        if (file.type !== 'chunk') continue;
        for (const id of file.moduleIds) {
          const data = /[\\/]src[\\/]data[\\/]([^?]+)/.exec(id)?.[1];
          if (data) dataChunks.set(`./${data.replace(/\\/g, '/')}`, base + file.fileName);
        }
      }
    },
    async closeBundle() {
      // Własny katalog podręczny i bez optymalizacji zależności dla przeglądarki: build działa w trybie produkcyjnym,
      // więc ten serwer nadpisałby wspólne node_modules/.vite produkcyjnym Reactem, a działający `vite` (np. z VS)
      // podałby go przeglądarce — „_jsxDEV is not a function” na każdej stronie.
      const server = await createServer({
        configFile: false,
        root,
        cacheDir: path.join(root, 'node_modules/.vite-seo'),
        optimizeDeps: { noDiscovery: true, include: [] },
        logLevel: 'error',
        appType: 'custom',
        server: { middlewareMode: true, hmr: false, ws: false },
        resolve: { alias: { '@': path.join(root, 'src') } },
        plugins: [compactWordsCsv(), plugin()],
      });
      try {
        const seo = (await server.ssrLoadModule('/src/lib/seo.ts')) as SeoModule;
        const { loadWords } = (await server.ssrLoadModule('/src/data/words.ts')) as { loadWords: () => Promise<unknown> };
        const { staticPages, indexedWords, indexedPolish, llmsTxt } = (await server.ssrLoadModule('/src/seo/staticPages.tsx')) as {
          staticPages: (words: unknown) => Promise<StaticPage[]>;
          llmsTxt: (words: unknown) => string;
          indexedWords: (words: unknown) => Promise<Array<{ word: unknown }>>;
          indexedPolish: (words: unknown) => Promise<Array<{ entry: unknown }>>;
        };

        const words = await loadWords();
        const publicPaths = seo.publicPaths(
          (await indexedWords(words)).map((item) => item.word),
          (await indexedPolish(words)).map((item) => item.entry),
        );
        // Dla serwera: nieznane słowo albo talia to 404, a stary adres z numerem słowa — przekierowanie
        writeFileSync(path.join(outDir, 'spa-routes.json'), JSON.stringify(seo.spaRoutes(words)));
        writeFileSync(path.join(outDir, 'llms.txt'), llmsTxt(words));
        const indexFile = path.join(outDir, 'index.html');
        const template = readFileSync(indexFile, 'utf8');
        copyFileSync(indexFile, path.join(outDir, 'app.html'));
        const pages = await staticPages(words);
        const missing = publicPaths.filter((p) => !pages.some((page) => page.path === p));
        if (missing.length > 0) throw new Error(`seoFiles: brak statycznej strony dla ${missing.join(', ')}.`);
        const lastModified = lastCommitDays(root);
        const pageDays = new Map(pages.map((page) => [page.path, lastModified(page)]));
        writeFileSync(
          path.join(outDir, 'sitemap.xml'),
          seo.sitemapXml(publicPaths.map((p) => ({ path: p, lastModified: pageDays.get(p)! }))),
        );
        for (const page of pages) {
          const dir = path.join(outDir, page.path);
          mkdirSync(dir, { recursive: true });
          const preload = (page.preload ?? []).map((module) => {
            const chunk = dataChunks.get(module);
            if (!chunk) throw new Error(`seoFiles: ${page.path} potrzebuje ${module}, a nie ma go w buildzie.`);
            return chunk;
          });
          writeFileSync(path.join(dir, 'index.html'), renderStaticPage(template, page, seo.canonicalUrl(page.path), preload));
        }
      } finally {
        await server.close();
      }
    },
  };
}

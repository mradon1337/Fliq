# Fliq

Nauka 10 000 angielskich słówek (UI po polsku). `fliq.client`: React 19 + Vite 8 + TS, CSS Modules. `Fliq.Server`: ASP.NET Core 10.

## Komendy
- Po każdej zmianie (w `fliq.client`): `npx tsc -b && npx eslint . && npm test`; build: `npm run build`.
- Testy: Vitest (`vitest.config.ts`), pliki `src/**/*.test.ts`, pomocnik `src/test/fixtures.ts`.
- VS uruchamia Vite (:2360, proxy `/api` → serwer) i Fliq.Server (:7111). Nie zatrzymuj ich procesów.
- Własne testy: Vite `DEV_SERVER_PORT=5199 npx vite --port 5199 --strictPort` w tle (+ `ASPNETCORE_HTTPS_PORT=7211`, gdy potrzebny serwer);
  serwer: `dotnet build -o <katalog tymczasowy>` (VS blokuje `bin/`), potem `dotnet Fliq.Server.dll --urls https://localhost:7211`.
  Po testach zabij swoje procesy po porcie.

## Mapa
- `src/data/words.csv` — słownik (źródło, edytowalny); wtyczka `build/compactWordsCsv.ts` kompaktuje go przy imporcie `?compact`.
  `src/data/categories.ts` — słowa kategorii talii. `src/data/deckGuides.ts` — opisy talii (zwroty, pułapki); każda talia musi mieć opis (test).
  `src/data/details/NN.tsv` — wymowa (IPA z CMUdict) i przykłady EN–PL (Tatoeba, CC BY — źródło przy przykładach), po 250 słów
  w pliku, wczytywane leniwie przez `src/data/wordDetails.ts`. Generuje je `tools/word_details.py` (nie edytuj ręcznie);
  nasze przykłady dla słów bez zdań z Tatoeby: `tools/examples/NN.tsv` (id, EN, PL; źródło, edytowalne — generator je sprawdza).
- SEO: `src/lib/seo` (adres kanoniczny, strony w indeksie i z `noindex`, tytuły i opisy stron — komponent `SeoMeta`;
  strony słów w indeksie do miejsca `INDEXED_WORD_RANK`, dalsze z `noindex` — próg podnosimy partiami);
  `src/seo/staticPages.tsx` — statyczny HTML stron z mapy (strona główna, słownik, talie, słowa, polityka): `build/seoFiles.ts` zapisuje go
  przy buildzie jako `dist/<trasa>/index.html` razem z `sitemap.xml`, a pustą powłokę dla reszty tras jako `dist/app.html`.
  `<lastmod>` to dzień ostatniego commita w źródłach strony; strony słów i polskie (`wordIds`) — z `git blame` swoich wierszy
  w słowniku i plikach szczegółów, nie z całych plików.
  Ogólne meta i JSON-LD w `index.html`; `main.tsx` usuwa statyczne `<title>`/opis/canonical, React podmienia treść `#root`.
  `public/robots.txt`; `llms.txt` (opis dla asystentów AI) generuje build z `llmsTxt` w `staticPages.tsx`.
  IndexNow: klucz w `public/<klucz>.txt`, po wdrożeniu CI zgłasza strony zmienione od poprzedniego tagu (`deploy/indexnow.py`). Serwer podaje stronę statyczną, gdy jest, inaczej `app.html` z `X-Robots-Tag: noindex` (nieznana trasa: 404).
  Adres słowa to samo słowo (`wordPath`: /slowka/good); stary z numerem przekierowuje 301.
  Strony „pokój po angielsku” (`PolishPage`, `polishPath`: /po-angielsku/pokój, z polskimi znakami; bez nich — 301):
  angielskie słowa z danym tłumaczeniem; w indeksie, gdy są co najmniej dwa i to główne tłumaczenie słowa z indeksu
  (`isIndexedPolish`). Tłumaczenia na stronie słowa prowadzą do nich.
  `build/preloadAssets.ts` dopisuje do HTML-a preload fontów i słownika; `main.tsx` czeka ze startem na słownik, gdy
  w `#root` jest strona statyczna (bez mignięcia). Font zastępczy dopasowany do Nunito w `styles/fonts.css` (mniej CLS).
- `src/lib/` — logika bez Reacta: `words` (pytania, kolejność nauki), `mastery` (postęp, zaliczanie 3× z rzędu, `mergeProgress`),
  `streak`, `goal` (cel dnia), `stats`, `decks`, `search`, `speech`, `xp` (XP za tryby), `league` (nazwy lig, strefy),
  `accountApi` (`/api/auth`, `/api/progress`), `leagueApi` (`/api/league`; hook `hooks/useLeague`).
- Układ: `layout/Sidebar` (≥ 900px) i `layout/MobileNav` (telefon: górny pasek, zakładki na dole, arkusz „Więcej”); wspólne `layout/Settings`.
- Konteksty: `theme/`, `direction/`, `speech/`, `progress/` (localStorage `fliq-progress-v2`), `account/` (logowanie + synchronizacja).
  Wzorzec: `xContext.ts` + `XProvider.tsx` + `useX.ts`.
- `Fliq.Server`: `Auth/GoogleLogin.cs` (ciasteczko + Google), `Controllers/AccountController` (`/api/auth`),
  `ProgressController` (`/api/progress`), `LeagueController` (`/api/league`). `Data/`: `FliqDatabase` (SQLite `fliq.db`), `ProgressStore`,
  `SpaRoutes` (znane trasy Reacta — nieznane dostają 404; dopisz tu nową trasę z `App.tsx`; słowa, talie i polskie słowa z `spa-routes.json`
  z builda klienta), przekierowanie na `Seo:CanonicalHost`, bez końcowego `/` i `/index.html` (301).
  `LeagueStore` + `LeagueRules` (tydzień pn–nd czasu PL, grupy po 30, awanse/spadki rozliczane leniwie; XP liczone z `xp` w postępie).
  Klucze Google: user-secrets `Google:ClientId/ClientSecret`.

## Zasady
- Teksty, komentarze i commity po polsku; kod w stylu otoczenia (zmienne z `src/styles/theme.css`).
- Commit po każdym zakończonym etapie, krótki opis po polsku. **Bez push bez zgody.**
- Przy działającym Vite zmieniaj pliki narzędziami Edit/Write, nie `cat >` (Vite łapie pusty moduł → biała strona).
- Weryfikacja: tsc + eslint + testy, logika przez `vite.ssrLoadModule` w skrypcie Node, UI przez headless Chrome/Edge (CDP).
  Wyniki testów wypisuj zwięźle; zrzuty ekranu tylko do oceny wyglądu.

# Logowanie przez Google w Fliq

Bez logowania Fliq zapisuje postęp w przeglądarce (localStorage). Po zalogowaniu przez Google postęp trafia do
**bazy Fliq.Server** (SQLite, plik `fliq.db`) — i jest ten sam na każdym urządzeniu, na którym zalogujesz się tym
samym kontem. Google służy tylko do logowania: bierzemy imię, e-mail i zdjęcie, bez dostępu do Dysku czy innych danych.

Logujesz się raz na urządzeniu — sesję trzyma ciasteczko serwera (do 180 dni, przedłuża się przy korzystaniu).

Bez konfiguracji z kroków 1–2 przycisk „Zaloguj przez Google” na stronie `/logowanie` jest nieaktywny
(„Logowanie jest chwilowo niedostępne”), a reszta aplikacji działa normalnie. Konfigurację można zrobić dopiero
przy wdrożeniu — lokalnie potrzebna jest tylko do sprawdzenia samego logowania.

---

## 1. Google Cloud — jednorazowo (ok. 5 minut)

1. <https://console.cloud.google.com/> → utwórz projekt **Fliq**. Żadnego API nie trzeba włączać.
2. **Google Auth Platform**:
   - **Branding** — nazwa aplikacji „Fliq”, e-mail pomocy i kontaktowy: Twój.
   - **Audience** — typ użytkowników **External**, potem **Publish app** (status „In production”).
     W trybie „Testing” logować mogą się tylko konta z listy „Test users”.
   - **Data Access** — wystarczą domyślne `openid`, `.../auth/userinfo.email`, `.../auth/userinfo.profile`
     (nieczułe, bez weryfikacji aplikacji przez Google).
3. **Clients → Create client**:
   - Application type: **Web application**.
   - **Authorized redirect URIs**:
     - `https://localhost:2360/api/auth/google/callback` — lokalnie z Visual Studio (strona z Vite),
     - `https://twoja-domena.pl/api/auth/google/callback` — produkcja (gdy będzie adres).
   - **Authorized JavaScript origins** — puste (logowanie idzie przez serwer).
4. Skopiuj **Client ID** (`…apps.googleusercontent.com`) i **Client secret** (`GOCSPX-…`).

## 2. Klucze w Fliq.Server

Klucze **nie trafiają do repozytorium**.

**Lokalnie** — user-secrets (projekt ma już `UserSecretsId`). Visual Studio: prawy klik na
**Fliq.Server → Manage User Secrets**:

```json
{
  "Google": {
    "ClientId": "1234567890-abc123.apps.googleusercontent.com",
    "ClientSecret": "GOCSPX-..."
  }
}
```

albo w terminalu, w folderze `Fliq.Server`:

```
dotnet user-secrets set "Google:ClientId" "1234567890-abc123.apps.googleusercontent.com"
dotnet user-secrets set "Google:ClientSecret" "GOCSPX-..."
```

**Na serwerze** — zmienne środowiskowe `Google__ClientId` i `Google__ClientSecret`.

Potem uruchom serwer ponownie. `/api/auth/config` zwraca wtedy `{"enabled":true}`, a przycisk staje się aktywny.

---

## Jak to działa u nas

```
Przeglądarka (fliq.client)             Fliq.Server                                   Google
──────────────────────────             ───────────                                   ──────
„Zaloguj przez Google”  ───────────▶   GET /api/auth/login?returnTo=…  ─ przekier. ─▶ zgoda użytkownika
                                       /api/auth/google/callback  ◀──── kod ────────
                                          kod → profil (imię, e-mail, zdjęcie) ─────▶ Google
                                          konto w tabeli users, ciasteczko fliq_auth
wraca na tę samą stronę  ◀─────────    …?logowanie=ok
GET/PUT /api/progress  ────────────▶   postęp w tabeli progress (JSON na konto)
```

- Logowanie to standardowy handler ASP.NET Core (`AddGoogle`) + ciasteczko `fliq_auth` (HttpOnly, Secure,
  SameSite=Lax, zaszyfrowane kluczami Data Protection). Tokenów Google nie przechowujemy.
- Konto w bazie ma id `google:<identyfikator Google>` — stały, nawet gdy ktoś zmieni e-mail.
- Postęp to jeden dokument JSON na konto (ten sam format co `fliq-progress-v2` w przeglądarce), maks. 2 MB.

### Zachowanie aplikacji

| Sytuacja | Co się dzieje |
|---|---|
| Bez logowania | Postęp w tej przeglądarce, jak dotąd. W panelu bocznym (na dole) „Zaloguj się” prowadzi do `/logowanie`. |
| Logowanie | Postęp z przeglądarki łączy się z tym z konta i zapisuje na serwerze. Nic nie przepada: zaliczone słowa się sumują (z wcześniejszą datą), liczniki, aktywność dnia i pomyłki biorą wyższą wartość. Po zalogowaniu wracasz na stronę, z której przyszedłeś. |
| Inne konto niż ostatnio na tym urządzeniu | Postęp z przeglądarki nie jest dołączany (należy do poprzedniego konta). |
| Kolejne wizyty | Konto łączy się samo przy starcie; bez nowych postępów nic nie jest zapisywane. |
| Nauka | Zmiany trafiają na serwer ok. 2 s po ostatniej odpowiedzi (kilka szybkich odpowiedzi = jeden zapis), a od razu przy zamknięciu karty. |
| Serwer chwilowo nie odpowiada | Postęp czeka w przeglądarce, zapis i łączenie ponawiają się same co 30 s. |
| Sesja wygasła | Komunikat „Sesja wygasła — zaloguj się ponownie”, postęp zostaje w przeglądarce. |
| Wylogowanie | Zaległe zmiany zapisują się na koncie, ciasteczko jest usuwane, a postęp znika z tej przeglądarki (kolejna osoba przy komputerze nie zaczyna z cudzym). |
| Anulowanie na ekranie Google / błąd | Komunikat na stronie, postęp dalej w przeglądarce. |

### Pliki

**Fliq.Server**
- `Auth/GoogleLogin.cs` — ciasteczko sesji + Google; po zalogowaniu zapis konta, adres powrotu tylko w obrębie aplikacji.
- `Controllers/AccountController.cs` — `/api/auth`: `GET config`, `GET login?returnTo=…`, `GET me`, `POST logout`.
- `Controllers/ProgressController.cs` — `/api/progress`: `GET` i `PUT` postępu zalogowanego konta.
- `Data/ProgressStore.cs` — SQLite: tabele `users` i `progress`; ścieżka bazy z `ConnectionStrings:Fliq`
  (domyślnie `fliq.db` obok aplikacji).

**fliq.client**
- `vite.config.ts` — proxy `^/api` → Fliq.Server (ciasteczko jest „własne” dla strony).
- `src/lib/accountApi.ts` — wywołania `/api/auth` i `/api/progress`.
- `src/account/AccountProvider.tsx` — łączenie przy starcie, scalanie, zapis z opóźnieniem, ponowienia, wylogowanie.
- `src/components/AccountCard.tsx` — karta konta w panelu bocznym; `src/pages/LoginPage.tsx` — strona `/logowanie`.
- `src/lib/mastery.ts` → `mergeProgress` — zasady scalania postępu.

---

## Gdy coś nie działa

- **Przycisk nieaktywny** — `/api/auth/config` zwraca `{"enabled":false}`: brak kluczy albo serwer nie był
  uruchomiony ponownie.
- **„Error 400: redirect_uri_mismatch”** — dodaj w kliencie OAuth dokładnie adres z błędu (liczy się port i `https`).
- **„Access blocked” / logować może się tylko część kont** — aplikacja jest w trybie „Testing”: opublikuj ją.

## Wdrożenie (później)

- `Google__ClientId`, `Google__ClientSecret` w zmiennych środowiskowych; adres powrotu produkcji w kliencie OAuth.
- **Za reverse proxy** (nginx, Caddy…) włącz `UseForwardedHeaders` — inaczej serwer poda Google adres `http://…`
  zamiast publicznego `https://…` i wyjdzie `redirect_uri_mismatch`.
- **Klucze Data Protection trwale** (`PersistKeysToFileSystem` na trwałym dysku) — inaczej po restarcie wszyscy
  zostaną wylogowani.
- **`fliq.db` na trwałym dysku i w kopii zapasowej** — tam jest cały postęp użytkowników
  (ścieżka przez `ConnectionStrings__Fliq`, np. `Data Source=/var/lib/fliq/fliq.db`).

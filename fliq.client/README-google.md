# Logowanie przez Google w Fliq

Bez logowania Fliq zapisuje postęp w przeglądarce (localStorage). Po zalogowaniu przez Google postęp trafia też na
**Dysk Google użytkownika** — do ukrytego folderu aplikacji (`appDataFolder`), którego nie widać w Dysku i do którego
ma dostęp tylko Fliq. Ten sam postęp jest wtedy na każdym urządzeniu, na którym zalogujesz się tym samym kontem.

Logujesz się raz na urządzeniu — potem konto łączy się samo (po odświeżeniu, na drugi dzień), aż do wylogowania.

Bez konfiguracji z kroków 1–2 przycisk „Zaloguj przez Google” jest ukryty, a reszta aplikacji działa normalnie.

---

## 1. Google Cloud — jednorazowo (ok. 5 minut)

1. <https://console.cloud.google.com/> → utwórz projekt **Fliq**.
2. **APIs & Services → Library** → **Google Drive API** → **Enable**.
3. **Google Auth Platform**:
   - **Branding** — nazwa aplikacji „Fliq”, e-mail pomocy i kontaktowy: Twój.
   - **Audience** — typ użytkowników **External**, potem **Publish app** (status „In production”).
     W trybie „Testing” Google wylogowuje co 7 dni, a logować mogą się tylko konta z listy „Test users”.
   - **Data Access → Add or remove scopes** — zaznacz:
     `openid`, `.../auth/userinfo.email`, `.../auth/userinfo.profile`, `.../auth/drive.appdata`.
     Wszystkie są „nieczułe”, więc Google nie wymaga weryfikacji aplikacji.
4. **Clients → Create client**:
   - Application type: **Web application**, nazwa np. „Fliq (lokalnie)”.
   - **Authorized redirect URIs** — dodaj oba:
     - `https://localhost:2360/api/auth/google/callback` — gdy uruchamiasz z Visual Studio (strona z Vite),
     - `https://localhost:7111/api/auth/google/callback` — gdy otwierasz sam Fliq.Server.
   - **Authorized JavaScript origins** — zostaw puste (logowanie idzie przez serwer, nie przez okienko w JS).
5. Skopiuj **Client ID** (`…apps.googleusercontent.com`) i **Client secret** (`GOCSPX-…`).

## 2. Klucze w Fliq.Server — jednorazowo na komputer

Klucze **nie trafiają do repozytorium** — trzymamy je w user-secrets (projekt ma już `UserSecretsId`).

**Visual Studio:** prawy klik na **Fliq.Server → Manage User Secrets** i wklej:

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

Potem **uruchom projekt ponownie** (F5). W panelu bocznym, pod „Tryb ciemny”, pojawi się „Zaloguj przez Google”.

---

## Jak to działa u nas

```
Przeglądarka (fliq.client)            Fliq.Server (/api/auth)                 Google
──────────────────────────            ───────────────────────                 ──────
„Zaloguj przez Google”  ──────────▶   /google/start  ── przekierowanie ─────▶ zgoda użytkownika
                                      /google/callback ◀── kod ─────────────
                                         wymiana kodu na refresh token  ────▶ oauth2.googleapis.com
                                         refresh token → ciasteczko fliq_session (zaszyfrowane, HttpOnly)
wraca na tę samą stronę  ◀────────    ?logowanie=ok
POST /token  ─────────────────────▶   refresh token → token dostępu (~1 h) ─▶ oauth2.googleapis.com
profil + Dysk (z tokenem)  ─────────────────────────────────────────────────▶ googleapis.com
```

- **Serwer nie ma bazy danych.** Jedyne, co przechowuje, to refresh token — w ciasteczku `fliq_session`
  w przeglądarce użytkownika, zaszyfrowanym kluczami ASP.NET Data Protection i niedostępnym dla JavaScriptu.
- **Postęp czyta i zapisuje przeglądarka**, bezpośrednio na Dysku, tokenem dostępu od serwera
  (plik `fliq-progress.json` w `appDataFolder`). Serwer postępu nie widzi.
- **Logowanie przez przekierowanie, nie okienko** — tylko tak (z `access_type=offline` i `prompt=consent`)
  Google za każdym razem daje refresh token, także przy logowaniu na kolejnym urządzeniu.

### Zachowanie aplikacji

| Sytuacja | Co się dzieje |
|---|---|
| Bez logowania | Postęp w tej przeglądarce (`fliq-progress-v2` w localStorage), jak dotąd. |
| Logowanie | Postęp z przeglądarki łączy się z tym z konta i od razu zapisuje na Dysku. Nic nie przepada: zaliczone słowa się sumują (z wcześniejszą datą), liczniki, aktywność dnia i pomyłki biorą wyższą wartość. |
| Inne konto niż ostatnio na tym urządzeniu | Postęp z przeglądarki nie jest dołączany (należy do poprzedniego konta) — widać postęp nowego konta. |
| Kolejne wizyty | Konto łączy się samo przy starcie. Jeśli od ostatniego zapisu nic się nie zmieniło, nic nie jest zapisywane. |
| Nauka | Zmiany trafiają na Dysk ok. 2 s po ostatniej odpowiedzi (kilka szybkich odpowiedzi = jeden zapis), a od razu przy zamknięciu karty. |
| Token wygasł (~1 h) | Przeglądarka po cichu bierze nowy z `/api/auth/token`. Użytkownik nic nie zauważa. |
| Serwer albo Google chwilowo nie odpowiadają | Postęp czeka w przeglądarce, zapis i łączenie ponawiają się same co 30 s („Spróbuj teraz” przyspiesza). |
| Dostęp cofnięty w ustawieniach konta Google / sesja starsza niż 180 dni | Komunikat „Sesja Google wygasła — zaloguj się ponownie”, postęp zostaje w przeglądarce. |
| Wylogowanie | Zaległe zmiany zapisują się na koncie, serwer cofa dostęp w Google i usuwa ciasteczko, a postęp znika z tej przeglądarki (żeby kolejna osoba przy komputerze nie zaczynała z cudzym). |
| Anulowanie zgody / brak zgody na Dysk | Komunikat w panelu; bez zgody na Dysk serwer od razu cofa dostęp, bo nie byłoby gdzie zapisać postępu. |

### Pliki

**Fliq.Server**
- `Controllers/AuthController.cs` — endpointy `/api/auth/*`:
  - `GET config` — czy logowanie jest skonfigurowane (front pokazuje wtedy przycisk),
  - `GET google/start?returnTo=…` — przekierowanie do Google; `state` w ciasteczku `fliq_oauth_state` chroni przed CSRF,
  - `GET google/callback` — wymiana kodu, zapis ciasteczka sesji, powrót z `?logowanie=ok|anulowano|blad|brak-dysku`,
  - `POST token` — świeży token dostępu (401 = brak sesji),
  - `POST logout` — cofnięcie dostępu w Google i usunięcie ciasteczka.
- `Auth/GoogleAuthOptions.cs` — sekcja konfiguracji `Google` (ClientId, ClientSecret, opcjonalnie RedirectUri
  i adresy endpointów Google — można je podmienić np. na atrapę w testach).
- `Program.cs` — rejestracja opcji, Data Protection i `HttpClient`.

**fliq.client**
- `vite.config.ts` — proxy `^/api` → Fliq.Server, dzięki czemu ciasteczko sesji jest „własne” dla strony.
- `src/lib/googleAuth.ts` — rozmowa z `/api/auth` i pobranie profilu Google.
- `src/lib/googleDrive.ts` — odczyt i zapis `fliq-progress.json` na Dysku.
- `src/account/AccountProvider.tsx` — łączenie przy starcie, scalanie postępu, zapis z opóźnieniem, ponowienia, wylogowanie.
- `src/components/AccountCard.tsx` — karta konta w panelu bocznym.
- `src/progress/progressFormat.ts` — sprawdzanie zapisanego postępu (z przeglądarki i z Dysku).
- `src/lib/mastery.ts` → `mergeProgress` — zasady scalania postępu.

---

## Gdy coś nie działa

- **Nie ma przycisku „Zaloguj przez Google”** — `https://localhost:2360/api/auth/config` zwraca `{"enabled":false}`
  (brak kluczy w user-secrets albo serwer nie został uruchomiony ponownie) lub nie odpowiada (Fliq.Server nie działa).
- **Google pokazuje „Error 400: redirect_uri_mismatch”** — dodaj w kliencie OAuth dokładnie ten adres powrotu,
  który Google podaje w szczegółach błędu (liczy się port i `https`).
- **„Access blocked” / logować może się tylko część kont** — aplikacja jest w trybie „Testing”: opublikuj ją (krok 1.3)
  albo dodaj konta w „Test users”.
- **Wylogowuje co tydzień** — to też tryb „Testing”; po opublikowaniu sesja trwa do 180 dni.
- **„Bez zgody na dostęp do Dysku Google…”** — na ekranie zgody trzeba zostawić zaznaczony dostęp do danych aplikacji na Dysku.

## Wdrożenie (później)

- Zmienne środowiskowe na serwerze: `Google__ClientId`, `Google__ClientSecret`.
- W kliencie OAuth dodaj adres powrotu produkcji, np. `https://fliq.example.com/api/auth/google/callback`.
  Gdy serwer stoi za reverse proxy i nie zna swojego publicznego adresu, ustaw też `Google__RedirectUri`.
- **Klucze Data Protection trzeba przechowywać trwale** (np. `PersistKeysToFileSystem` na trwałym dysku) —
  inaczej po każdym restarcie lub przeniesieniu serwera ciasteczka przestaną się odszyfrowywać i wszyscy zostaną wylogowani.

# Logowanie przez Google — konfiguracja

Fliq zapisuje postęp w przeglądarce. Po zalogowaniu przez Google postęp trafia też do **ukrytego folderu aplikacji
na Dysku Google** użytkownika (`appDataFolder`) — nie widać go w Dysku, ma do niego dostęp tylko Fliq, a nie
potrzeba do tego żadnego serwera ani bazy danych.

Żeby logowanie działało, aplikacja potrzebuje **Client ID OAuth** z Google Cloud. Bez niego przycisk logowania
jest ukryty, a wszystko inne działa normalnie.

## 1. Projekt w Google Cloud (ok. 5 minut)

1. Wejdź na <https://console.cloud.google.com/> i utwórz projekt, np. „Fliq”.
2. **APIs & Services → Library** → wyszukaj **Google Drive API** → **Enable**.
3. **APIs & Services → OAuth consent screen** (Google Auth Platform):
   - typ użytkowników: **External**,
   - nazwa aplikacji: „Fliq”, e-mail pomocy i kontaktowy: Twój,
   - zakresy (Data Access → Add scopes): `openid`, `.../auth/userinfo.email`, `.../auth/userinfo.profile`,
     `.../auth/drive.appdata` — wszystkie są „nieczułe”, więc Google nie wymaga weryfikacji aplikacji,
   - dopóki aplikacja jest w trybie **Testing**, dodaj w **Audience → Test users** konta Google, które mają się
     logować (np. swoje). Po kliknięciu **Publish app** może się logować każdy.
4. **APIs & Services → Credentials → Create credentials → OAuth client ID**:
   - typ: **Web application**,
   - **Authorized JavaScript origins** — dodaj adresy, pod którymi otwierasz Fliq:
     - `https://localhost:2360` (serwer Vite z Visual Studio),
     - `https://localhost:7111` (Fliq.Server),
     - później docelowy adres strony, np. `https://fliq.example.com`,
   - **Authorized redirect URIs** — zostaw puste (logowanie odbywa się w okienku).
5. Skopiuj **Client ID** (kończy się na `.apps.googleusercontent.com`). Client secret nie jest potrzebny.

## 2. Client ID w projekcie

W folderze `fliq.client` skopiuj `.env.example` jako `.env.local` i wklej Client ID:

```
VITE_GOOGLE_CLIENT_ID=1234567890-abc123.apps.googleusercontent.com
```

`.env.local` jest w `.gitignore`, więc nie trafi do repozytorium. Client ID nie jest tajny (i tak trafia do
przeglądarki), ale każde środowisko może mieć swój. Po zmianie `.env.local` uruchom aplikację ponownie.

## Jak to działa

- **Bez logowania** — postęp w tej przeglądarce (localStorage), jak dotąd.
- **Logowanie** — postęp z przeglądarki łączy się z tym z konta (nic nie przepada: zaliczone słowa się sumują,
  liczniki biorą wyższą wartość) i od razu zapisuje się na Dysku. Na innym urządzeniu po zalogowaniu widać to samo.
- **W trakcie nauki** — każda zmiana trafia na konto ok. 2 s po ostatniej odpowiedzi, a od razu przy zamknięciu karty.
- **Sesja Google wygasa po ok. godzinie** (tak działa logowanie bez własnego serwera). Postęp dalej zapisuje się
  w przeglądarce, a w panelu pojawia się „Połącz ponownie” — po kliknięciu zaległe zmiany trafiają na konto.
- **Wylogowanie** — najpierw zapisuje zaległe zmiany na koncie, potem czyści postęp z tej przeglądarki, żeby
  kolejna osoba przy tym komputerze nie zaczynała z cudzym postępem.

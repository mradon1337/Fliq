# Logowanie przez Google — konfiguracja

Fliq zapisuje postęp w przeglądarce. Po zalogowaniu przez Google postęp trafia też do **ukrytego folderu aplikacji
na Dysku Google** użytkownika (`appDataFolder`) — nie widać go w Dysku i ma do niego dostęp tylko Fliq.

Logowaniem zajmuje się **Fliq.Server** (`Controllers/AuthController.cs`): trzyma refresh token Google w zaszyfrowanym
ciasteczku HttpOnly (niedostępnym dla JavaScriptu) i wydaje przeglądarce krótkie tokeny dostępu. Dzięki temu sesja
trwa — po odświeżeniu strony czy na drugi dzień konto łączy się samo. Nie ma bazy danych: postęp jest na Dysku
użytkownika, a serwer nie przechowuje nic poza ciasteczkiem w przeglądarce.

Bez konfiguracji opisanej niżej przycisk logowania jest ukryty, a wszystko inne działa normalnie.

## 1. Projekt w Google Cloud (ok. 5 minut)

1. Wejdź na <https://console.cloud.google.com/> i utwórz projekt, np. „Fliq”.
2. **APIs & Services → Library** → wyszukaj **Google Drive API** → **Enable**.
3. **Google Auth Platform → Branding / Audience / Data Access** (dawniej „OAuth consent screen”):
   - typ użytkowników: **External**, nazwa aplikacji „Fliq”, e-mail pomocy i kontaktowy: Twój,
   - zakresy (**Data Access → Add or remove scopes**): `openid`, `.../auth/userinfo.email`,
     `.../auth/userinfo.profile`, `.../auth/drive.appdata` — wszystkie są „nieczułe”, więc Google nie wymaga weryfikacji,
   - **Audience → Publish app** (status „In production”). Uwaga: w trybie **Testing** Google unieważnia sesje
     po 7 dniach i trzeba logować się ponownie; do tego logować mogą się tylko konta dodane jako „Test users”.
4. **Clients → Create client** (OAuth client ID):
   - typ: **Web application**,
   - **Authorized redirect URIs** — adres powrotu z Google dla każdego miejsca, z którego uruchamiasz Fliq:
     - `https://localhost:2360/api/auth/google/callback` (Visual Studio — frontend przez Vite),
     - `https://localhost:7111/api/auth/google/callback` (sam Fliq.Server),
     - później docelowy adres, np. `https://fliq.example.com/api/auth/google/callback`,
   - **Authorized JavaScript origins** — nie są potrzebne.
5. Zapisz **Client ID** i **Client secret**.

## 2. Klucze w Fliq.Server

Klucze nie trafiają do repozytorium. Lokalnie zapisz je w **user-secrets** (w folderze `Fliq.Server`):

```
dotnet user-secrets set "Google:ClientId" "1234567890-abc123.apps.googleusercontent.com"
dotnet user-secrets set "Google:ClientSecret" "GOCSPX-…"
```

(albo w Visual Studio: prawy klik na Fliq.Server → **Manage User Secrets** i wklej:
`{ "Google": { "ClientId": "…", "ClientSecret": "…" } }`). Potem uruchom projekt ponownie.

Na serwerze produkcyjnym ustaw zmienne środowiskowe `Google__ClientId` i `Google__ClientSecret`. Jeśli aplikacja stoi
za reverse proxy i nie zna swojego publicznego adresu, ustaw też `Google__RedirectUri` na pełny adres powrotu.
Ciasteczka sesji są szyfrowane kluczami ASP.NET Data Protection — na produkcji trzeba je trwale przechowywać
(np. `PersistKeysToFileSystem`), inaczej po restarcie serwera wszyscy zostaną wylogowani.

## Jak to działa

- **Bez logowania** — postęp w tej przeglądarce (localStorage), jak dotąd.
- **Logowanie** — przejście do Google i z powrotem na tę samą stronę. Postęp z przeglądarki łączy się z tym z konta
  (nic nie przepada: zaliczone słowa się sumują, liczniki biorą wyższą wartość) i zapisuje na Dysku.
- **Kolejne wizyty** — konto łączy się samo, bez klikania. Sesja trwa do wylogowania (najdłużej 180 dni).
- **W trakcie nauki** — każda zmiana trafia na konto ok. 2 s po ostatniej odpowiedzi, a od razu przy zamknięciu karty.
  Gdy serwer albo Google chwilowo nie odpowiadają, postęp czeka w przeglądarce, a zapis ponawia się sam.
- **Wylogowanie** — zapisuje zaległe zmiany, cofa dostęp w Google i czyści postęp z tej przeglądarki, żeby kolejna
  osoba przy tym komputerze nie zaczynała z cudzym postępem.
- **Drugie urządzenie** — wystarczy zalogować się tym samym kontem Google.

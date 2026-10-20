# Wdrożenie Fliq na serwer

Jeden mały serwer VPS z Linuksem. Działa na nim:
- **Fliq.Server**: API i strona w jednym programie, uruchomiony jako usługa systemd na `127.0.0.1:5000`;
- **Caddy**: HTTPS z automatycznym certyfikatem, przekazuje ruch do Fliq.Server;
- **SQLite**: jeden plik `/var/lib/fliq/fliq.db` z kontami i postępem, z codzienną kopią zapasową.

```
Internet ──https──▶ Caddy (:443) ──http──▶ Fliq.Server (127.0.0.1:5000) ──▶ /var/lib/fliq/fliq.db
```

| Na serwerze | Co to |
|---|---|
| `/opt/fliq/releases/<wersja>/` | wgrane wersje aplikacji (5 ostatnich) |
| `/opt/fliq/app` | dowiązanie do aktualnej wersji |
| `/var/lib/fliq/` | baza `fliq.db` i klucze sesji `keys/` — **przetrwają każdą aktualizację** |
| `/var/backups/fliq/` | kopie bazy z 30 dni |
| `/etc/fliq/fliq.env` | klucze Google i domena (tylko na serwerze) |

---

## 1. Serwer i domena

- VPS z **Ubuntu 24.04**, wystarczy 1 vCPU i 1–2 GB RAM (np. Hetzner CX22, OVH VPS — ok. 20–25 zł/mies.).
- Domena z rekordem **A** (i AAAA, jeśli jest IPv6) wskazującym na adres serwera.

## 2. Pierwsza konfiguracja (raz, jako root)

```bash
apt update && apt install -y caddy sqlite3 rsync curl

# Użytkownik usługi (bez logowania) i użytkownik do wgrywania wersji
useradd --system --home /var/lib/fliq --shell /usr/sbin/nologin fliq
adduser --disabled-password --gecos "" deploy
# Klucz publiczny SSH (Twój i ten dla GitHub Actions) do /home/deploy/.ssh/authorized_keys

mkdir -p /opt/fliq/releases /var/lib/fliq /var/backups/fliq /etc/fliq
chown -R deploy:deploy /opt/fliq
chown fliq:fliq /var/lib/fliq /var/backups/fliq
chmod 750 /var/lib/fliq /var/backups/fliq

# deploy może tylko zrestartować usługę — nic więcej jako root
echo 'deploy ALL=(root) NOPASSWD: /usr/bin/systemctl restart fliq' > /etc/sudoers.d/fliq-deploy
chmod 440 /etc/sudoers.d/fliq-deploy

# Zapora: SSH i strona
ufw allow OpenSSH && ufw allow 80 && ufw allow 443 && ufw enable
```

Pliki z tego folderu (`deploy/`) skopiuj na serwer:

```bash
cp fliq.service fliq-backup.service fliq-backup.timer /etc/systemd/system/
install -m 755 backup.sh /opt/fliq/backup.sh
cp Caddyfile /etc/caddy/Caddyfile            # wpisz swoją domenę
cp fliq.env.example /etc/fliq/fliq.env        # uzupełnij klucze Google i domenę
chown root:fliq /etc/fliq/fliq.env && chmod 640 /etc/fliq/fliq.env

systemctl daemon-reload
systemctl enable fliq fliq-backup.timer
systemctl start fliq-backup.timer
systemctl reload caddy
```

`fliq` wystartuje przy pierwszym wdrożeniu (krok 4).

## 3. Google

W kliencie OAuth (fliq.client/README-google.md) dodaj adres powrotu produkcji:
`https://twoja-domena.pl/api/auth/google/callback`. Aplikacja musi być w stanie **In production** (Publish app).

## 4. Pierwsze wdrożenie

**Przez GitHub (polecane)** — po ustawieniu sekretów z kroku 6:

```bash
git tag v1.0.0
git push origin v1.0.0
```

GitHub Actions uruchomi testy, zbuduje wersję dla Linuksa, wgra ją i przełączy. Postęp: zakładka **Actions**.

**Ręcznie z komputera** (wymaga `rsync`, np. w WSL lub na Linuksie/macOS):

```bash
DEPLOY_HOST=twoja-domena.pl ./deploy/deploy.sh
```

Sprawdzenie: `https://twoja-domena.pl/api/health` → `{"status":"ok"}`.

## 5. Kolejne wersje

Każda nowa wersja to nowy tag (`v1.0.1`, `v1.1.0`…) i jego push. Wgranie trwa ok. 2 minut, a przerwa w działaniu — kilka sekund (restart usługi; postęp czeka w przeglądarce i zapisze się sam).

`deploy/activate.sh` po restarcie sprawdza `/api/health`. Jeśli nowa wersja nie odpowiada — **sam wraca do poprzedniej**, a wdrożenie w Actions kończy się błędem.

Ręczne cofnięcie do starszej wersji:

```bash
ssh deploy@twoja-domena.pl ls /opt/fliq/releases
ssh deploy@twoja-domena.pl 'bash -s -- 20261020-101500-abc1234' < deploy/activate.sh
```

## 6. Sekrety GitHub Actions

Repozytorium → **Settings → Environments → New environment** `production`, w nim sekrety:

| Sekret | Wartość |
|---|---|
| `DEPLOY_HOST` | domena albo IP serwera |
| `DEPLOY_USER` | `deploy` |
| `DEPLOY_SSH_KEY` | **osobny** klucz prywatny (`ssh-keygen -t ed25519 -f fliq-deploy`), publiczny do `authorized_keys` użytkownika deploy |
| `DEPLOY_KNOWN_HOSTS` | wynik `ssh-keyscan twoja-domena.pl` |

W ustawieniach środowiska można włączyć **Required reviewers** — wtedy każde wdrożenie czeka na Twoje kliknięcie.

## 7. Kopie zapasowe

Codziennie o 3:30 `fliq-backup.timer` robi kopię bazy do `/var/backups/fliq` (30 dni). Kopia na tym samym serwerze nie chroni przed jego utratą — warto ją wysyłać dalej (np. `rclone` do chmury albo pobierać `scp` na własny komputer).

Przywrócenie kopii:

```bash
systemctl stop fliq
rm -f /var/lib/fliq/fliq.db-wal /var/lib/fliq/fliq.db-shm
gunzip -c /var/backups/fliq/fliq-2026-10-20.db.gz > /var/lib/fliq/fliq.db
chown fliq:fliq /var/lib/fliq/fliq.db
systemctl start fliq
```

## 8. Na co dzień

- Logi: `journalctl -u fliq -f` (aplikacja), `journalctl -u caddy -f` (HTTPS).
- Stan: `systemctl status fliq`.
- Monitoring: dowolna usługa „uptime” (np. UptimeRobot) sprawdzająca `https://twoja-domena.pl/api/health`.
- Aktualizacje systemu: `apt upgrade` co jakiś czas (wersja aplikacji jest samowystarczalna — .NET aktualizuje się razem z nią).

## Uwagi

- **Zmiany w bazie.** Tabele powstają same przy starcie (Data/ProgressStore.cs). Gdy dojdą nowe kolumny, trzeba dopisać krok dodający je do istniejącej bazy (ALTER TABLE) — nigdy nie kasujemy pliku bazy.
- **Konto testowe** działa tylko w trybie deweloperskim; na serwerze (`Production`) jest wyłączone.
- **Pamięć podręczna.** Pliki z `/assets` mają w nazwie skrót treści i są cache'owane na rok, `index.html` — zawsze sprawdzany, więc po wdrożeniu użytkownicy od razu dostają nową wersję.

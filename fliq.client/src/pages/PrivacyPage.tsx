import { SeoMeta } from '@/components/SeoMeta';
import { Card } from '@/components/ui';
import { CONTACT_EMAIL, privacyMeta } from '@/lib/seo';
import styles from './PrivacyPage.module.css';

const UPDATED = '20 października 2026';

/** Polityka prywatności — link wymagany przez Google przy logowaniu kontem Google (i obowiązek z RODO). */
export function PrivacyPage() {
  return (
    <Card as="article" enter="cardIn" className={styles.card}>
      <SeoMeta meta={privacyMeta} />
      <h1 className={styles.title}>Polityka prywatności</h1>
      <p className={styles.muted}>Ostatnia zmiana: {UPDATED}</p>

      <section className={styles.section}>
        <h2>Bez logowania</h2>
        <p>
          Fliq działa bez konta. Twój postęp (zaliczone słowa, seria dni, pomyłki, cel dnia) i ustawienia (motyw, kierunek
          nauki, wymowa) zapisują się wyłącznie w pamięci tej przeglądarki (localStorage). Nie trafiają na serwer.
        </p>
      </section>

      <section className={styles.section}>
        <h2>Po zalogowaniu kontem Google</h2>
        <p>Żeby ten sam postęp był na każdym urządzeniu, zapisujemy na serwerze Fliq:</p>
        <ul className={styles.list}>
          <li>z konta Google: identyfikator konta, imię i nazwisko, adres e-mail i zdjęcie profilowe,</li>
          <li>Twój postęp nauki (jak wyżej) oraz datę założenia konta i ostatniego logowania,</li>
          <li>Twoją ligę i wyniki z kolejnych tygodni (XP, miejsce w grupie).</li>
        </ul>
        <p>
          W lidze pozostałe osoby z Twojej grupy widzą tylko Twoje imię z inicjałem nazwiska (np. „Anna K.”) i XP
          z bieżącego tygodnia — nigdy adresu e-mail ani zdjęcia. Do grupy trafiasz po pierwszej dobrej odpowiedzi
          w danym tygodniu.
        </p>
        <p>
          Nie mamy dostępu do Twojego hasła, poczty, Dysku ani innych danych w Google — logowanie prosi tylko o podstawowe
          informacje o profilu. Dane służą wyłącznie do działania aplikacji: nie sprzedajemy ich, nie wyświetlamy reklam
          i nie używamy narzędzi śledzących.
        </p>
        <p>
          Ruch na stronie liczymy przez Cloudflare Web Analytics: zbiorcze statystyki odwiedzin (które strony, skąd wejście,
          kraj, rodzaj urządzenia, szybkość ładowania) bez ciasteczek i bez rozpoznawania konkretnych osób.
        </p>
      </section>

      <section className={styles.section}>
        <h2>Ciasteczka</h2>
        <p>
          Po zalogowaniu przeglądarka dostaje jedno ciasteczko sesji (<code>fliq_auth</code>), które utrzymuje zalogowanie do
          180 dni. Bez logowania Fliq nie zapisuje ciasteczek.
        </p>
      </section>

      <section className={styles.section}>
        <h2>Gdzie są dane</h2>
        <p>
          Dane konta i postępu przechowujemy w bazie na serwerze w Unii Europejskiej. Ruch do strony przechodzi przez
          Cloudflare, który zapewnia szyfrowane połączenie (HTTPS) i ochronę przed atakami.
        </p>
      </section>

      <section className={styles.section}>
        <h2>Usunięcie danych</h2>
        <p>
          Wylogowanie usuwa postęp z tej przeglądarki. Jeśli chcesz usunąć konto i wszystkie dane z serwera, napisz na{' '}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> z adresu powiązanego z kontem — usuniemy je bez zbędnej
          zwłoki. Dostęp Fliq do konta Google możesz też w każdej
          chwili cofnąć w ustawieniach konta Google (Bezpieczeństwo → Połączenia z aplikacjami i usługami).
        </p>
      </section>
    </Card>
  );
}

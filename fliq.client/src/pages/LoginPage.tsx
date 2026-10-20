import { Link, useLocation } from 'react-router';
import { useAccount } from '@/account/useAccount';
import { GoogleButton } from '@/components/GoogleButton';
import { Button, Card, Icon, type IconName } from '@/components/ui';
import { cx } from '@/lib/cx';
import anim from '@/styles/animations.module.css';
import styles from './LoginPage.module.css';

const benefits: ReadonlyArray<{ icon: IconName; title: string; text: string }> = [
  { icon: 'flame', title: 'Postęp zawsze przy Tobie', text: 'Zaliczone słowa, seria dni i trudne słowa zapisują się na koncie.' },
  { icon: 'swap', title: 'Telefon i komputer', text: 'Zaloguj się na drugim urządzeniu i ucz się dalej od tego samego miejsca.' },
  { icon: 'home', title: 'Bez nowego hasła', text: 'Logujesz się kontem Google — nie trzeba niczego zakładać.' },
];

/** Ścieżka, z której przyszedł użytkownik (przycisk w panelu przekazuje ją w stanie nawigacji). */
function readFrom(state: unknown): string {
  return typeof state === 'object' && state !== null && 'from' in state && typeof state.from === 'string' && state.from.startsWith('/') ? state.from : '/';
}

export function LoginPage() {
  const { enabled, testMode, status, user, error, signOut } = useAccount();
  const location = useLocation();
  const from = readFrom(location.state);
  const signedIn = user !== null && status !== 'signed-out';

  return (
    <div className={styles.page}>
      <title>Logowanie · Fliq</title>

      <Card tone="p4" enter="cardIn" className={styles.hero}>
        <span className={styles.eyebrow}>Konto Fliq</span>
        <h1 className={styles.title}>{signedIn ? `Cześć, ${user.name.split(' ')[0]}!` : 'Zaloguj się'}</h1>
        <p className={styles.lead}>
          {signedIn ? 'Jesteś zalogowany — postęp zapisuje się na Twoim koncie.' : 'Twój postęp na każdym urządzeniu.'}
        </p>
      </Card>

      {signedIn ? (
        <Card enter="rise" delay={0.1} className={styles.panel}>
          <p className={styles.account}>
            Zalogowano jako <b>{user.email || user.name}</b>
          </p>
          <div className={styles.actions}>
            <Button to={from}>Wróć do nauki</Button>
            <Button variant="outline" onClick={signOut}>
              Wyloguj
            </Button>
          </div>
        </Card>
      ) : (
        <Card enter="rise" delay={0.1} className={styles.panel}>
          <ul className={styles.benefits}>
            {benefits.map(({ icon, title, text }, i) => (
              <li key={title} className={cx(styles.benefit, anim.rise)} style={{ animationDelay: `${0.15 + i * 0.05}s` }}>
                <span className={styles.benefitIcon}>
                  <Icon name={icon} size={20} />
                </span>
                <span>
                  <b className={styles.benefitTitle}>{title}</b>
                  <span className={styles.benefitText}>{text}</span>
                </span>
              </li>
            ))}
          </ul>

          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}

          <div className={styles.google}>
            <GoogleButton returnTo={from} disabled={!enabled} />
            {!enabled && <span className={styles.note}>Logowanie jest chwilowo niedostępne.</span>}
            {testMode && <span className={styles.note}>Tryb testowy: zalogujesz się na konto testowe, bez Google.</span>}
          </div>

          <p className={styles.footnote}>
            Bez logowania postęp zapisuje się tylko w tej przeglądarce. Z konta Google zapisujemy wyłącznie imię, e-mail
            i zdjęcie profilowe — do tego Twój postęp nauki. <Link to="/prywatnosc">Polityka prywatności</Link>
          </p>
        </Card>
      )}
    </div>
  );
}

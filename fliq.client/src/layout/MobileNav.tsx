import { useEffect, useRef } from 'react';
import { Link, NavLink, matchPath, useLocation } from 'react-router';
import { AccountCard } from '@/components/AccountCard';
import { StreakCard } from '@/components/StreakCard';
import { Icon } from '@/components/ui';
import { cx } from '@/lib/cx';
import { plural } from '@/lib/format';
import { currentStreak } from '@/lib/streak';
import { useWordProgress } from '@/progress/useWordProgress';
import tones from '@/styles/tones.module.css';
import { navItems } from './navItems';
import { FooterLinks } from './FooterLinks';
import { DirectionButton, Settings } from './Settings';
import styles from './MobileNav.module.css';

const tabs = navItems.filter((item) => item.tab);
const moreItems = navItems.filter((item) => !item.tab);

/**
 * Nawigacja na telefonie: górny pasek (logo, seria, kierunek) i zakładki na dole ekranu, w zasięgu kciuka.
 * Reszta stron, seria tygodnia, ustawienia i konto są w arkuszu „Więcej”.
 */
export function MobileNav() {
  const sheetRef = useRef<HTMLDialogElement>(null);
  const { pathname } = useLocation();
  const days = currentStreak(useWordProgress().progress.activity);
  const moreActive = moreItems.some((item) => matchPath({ path: item.to, end: false }, pathname));

  // Przejście na inną stronę (link w arkuszu, „Zaloguj się”) zamyka arkusz
  useEffect(() => {
    sheetRef.current?.close();
  }, [pathname]);

  return (
    <>
      <header className={styles.topbar}>
        <Link to="/" className={styles.logo} aria-label="Fliq — strona główna">
          fliq<span className={styles.logoDot}>.</span>
        </Link>
        <Link
          to="/statystyki"
          className={cx(styles.streak, days > 0 && styles.streakOn)}
          aria-label={`Seria: ${days} ${plural(days, 'dzień', 'dni', 'dni')}. Statystyki`}
        >
          <Icon name="flame" size={16} />
          {days}
        </Link>
        <DirectionButton className={styles.direction} />
      </header>

      <nav aria-label="Główna nawigacja" className={styles.tabbar}>
        {tabs.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.to === '/'} className={({ isActive }) => cx(styles.tab, isActive && styles.tabOn)}>
            <span className={styles.tabIcon}>
              <Icon name={item.icon} size={20} />
            </span>
            {item.label}
          </NavLink>
        ))}
        <button
          type="button"
          className={cx(styles.tab, moreActive && styles.tabOn)}
          aria-haspopup="dialog"
          onClick={() => sheetRef.current?.showModal()}
        >
          <span className={styles.tabIcon}>
            <Icon name="more" size={20} />
          </span>
          Więcej
        </button>
      </nav>

      <dialog
        ref={sheetRef}
        className={styles.sheet}
        aria-labelledby="wiecej-tytul"
        // Kliknięcie w przyciemnione tło (poza arkuszem) zamyka arkusz
        onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
      >
        <div className={styles.sheetBody}>
          <div className={styles.sheetHeader}>
            <h2 id="wiecej-tytul" className={styles.sheetTitle}>
              Więcej
            </h2>
            <button type="button" className={styles.close} onClick={() => sheetRef.current?.close()}>
              <Icon name="close" label="Zamknij" />
            </button>
          </div>

          <nav aria-label="Pozostałe strony">
            <ul className={styles.moreLinks}>
              {moreItems.map((item) => (
                <li key={item.to}>
                  <NavLink to={item.to} className={({ isActive }) => cx(styles.moreLink, isActive && styles.moreLinkOn)}>
                    <span className={cx(styles.dot, tones[item.tone])}>
                      <Icon name={item.icon} size={16} />
                    </span>
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <StreakCard />
          <Settings />
          <AccountCard />
          <FooterLinks />
        </div>
      </dialog>
    </>
  );
}

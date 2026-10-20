import { Link, NavLink } from 'react-router';
import { AccountCard } from '@/components/AccountCard';
import { StreakCard } from '@/components/StreakCard';
import { Icon } from '@/components/ui';
import { cx } from '@/lib/cx';
import tones from '@/styles/tones.module.css';
import { FooterLinks } from './FooterLinks';
import { navItems } from './navItems';
import { Settings } from './Settings';
import styles from './Sidebar.module.css';

/** Panel boczny na szerokim ekranie. Na telefonie zastępuje go MobileNav (górny pasek + zakładki na dole). */
export function Sidebar() {
  return (
    <aside className={styles.aside}>
      <Link to="/" className={styles.logo} aria-label="Fliq — strona główna">
        fliq<span className={styles.logoDot}>.</span>
      </Link>

      <nav aria-label="Główna nawigacja" className={styles.nav}>
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) => cx(styles.link, isActive && styles.active)}
          >
            <span className={cx(styles.dot, tones[item.tone])}>
              <Icon name={item.icon} size={16} />
            </span>
            {item.label}
          </NavLink>
        ))}
      </nav>

      <StreakCard />
      <Settings />
      <AccountCard />
      <FooterLinks />
    </aside>
  );
}

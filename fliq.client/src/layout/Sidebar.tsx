import { Link, NavLink } from 'react-router';
import { StreakCard } from '@/components/StreakCard';
import { Icon, Toggle } from '@/components/ui';
import { userStats } from '@/data/mock';
import { cx } from '@/lib/cx';
import { useTheme } from '@/theme/useTheme';
import tones from '@/styles/tones.module.css';
import { navItems } from './navItems';
import styles from './Sidebar.module.css';

export function Sidebar() {
  const { theme, setTheme } = useTheme();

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

      <StreakCard days={userStats.streakDays} />

      <div className={styles.themeRow}>
        <span className={styles.themeLabel}>
          <Icon name="moon" />
          Tryb ciemny
        </span>
        <Toggle label="Tryb ciemny" checked={theme === 'dark'} onChange={(on) => setTheme(on ? 'dark' : 'light')} />
      </div>
    </aside>
  );
}

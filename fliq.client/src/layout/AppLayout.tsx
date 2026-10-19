import { Suspense } from 'react';
import { Outlet, ScrollRestoration } from 'react-router';
import { cx } from '@/lib/cx';
import anim from '@/styles/animations.module.css';
import { MobileNav } from './MobileNav';
import { Sidebar } from './Sidebar';
import styles from './AppLayout.module.css';

export function AppLayout() {
  return (
    <div className={styles.app}>
      <a href="#tresc" className={styles.skip}>
        Przejdź do treści
      </a>
      <div className={cx(styles.blob, styles.blob1, anim.float)} aria-hidden="true" />
      <div className={cx(styles.blob, styles.blob2, anim.float)} style={{ animationDelay: '-5s' }} aria-hidden="true" />
      <MobileNav />
      <div className={styles.shell}>
        <Sidebar />
        <main id="tresc" tabIndex={-1} className={styles.main}>
          <Suspense
            fallback={
              <p role="status" className={styles.loading}>
                Ładuję słówka…
              </p>
            }
          >
            <Outlet />
          </Suspense>
        </main>
      </div>
      {/* Nowa strona od góry, „wstecz” wraca do poprzedniej pozycji; klucz po ścieżce, żeby pisanie w wyszukiwarce (?q=…) nie przewijało */}
      <ScrollRestoration getKey={(location) => location.pathname} />
    </div>
  );
}

import { Suspense } from 'react';
import { Outlet } from 'react-router';
import { cx } from '@/lib/cx';
import anim from '@/styles/animations.module.css';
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
    </div>
  );
}

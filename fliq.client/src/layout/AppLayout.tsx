import { Suspense } from 'react';
import { Outlet, ScrollRestoration, useLocation } from 'react-router';
import { cx } from '@/lib/cx';
import { canonicalUrl, isNoindexPath } from '@/lib/seo';
import anim from '@/styles/animations.module.css';
import { MobileNav } from './MobileNav';
import { Sidebar } from './Sidebar';
import styles from './AppLayout.module.css';

export function AppLayout() {
  const { pathname } = useLocation();
  return (
    <div className={styles.app}>
      {/* React przenosi te znaczniki do <head> */}
      <link rel="canonical" href={canonicalUrl(pathname)} />
      {isNoindexPath(pathname) && <meta name="robots" content="noindex" />}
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

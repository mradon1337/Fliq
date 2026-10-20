import { Link } from 'react-router';
import styles from './FooterLinks.module.css';

/** Linki na dole panelu bocznego i arkusza „Więcej”. */
export function FooterLinks() {
  return (
    <nav aria-label="Informacje" className={styles.links}>
      <Link to="/o-fliq">O Fliq</Link>
      <Link to="/prywatnosc">Prywatność</Link>
    </nav>
  );
}

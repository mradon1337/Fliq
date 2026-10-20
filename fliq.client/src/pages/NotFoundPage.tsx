import { Button, Card } from '@/components/ui';
import styles from './NotFoundPage.module.css';

export function NotFoundPage() {
  return (
    <Card enter="cardIn" className={styles.card}>
      <title>Nie znaleziono · Fliq</title>
      <meta name="robots" content="noindex" />
      <h1 className={styles.title}>Ups, tej strony nie ma</h1>
      <p className={styles.text}>Może to słówko jeszcze nie trafiło do talii? Wróć na start i graj dalej.</p>
      <Button to="/">Wróć na start</Button>
    </Card>
  );
}

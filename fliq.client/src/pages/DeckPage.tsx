import { useParams } from 'react-router';
import { DeckView } from '@/components/DeckView';
import { findDeck } from '@/lib/decks';

export function DeckPage() {
  const { id } = useParams();
  // key: przejście do innej talii zaczyna listę od pierwszej porcji słów
  return <DeckView key={id} deck={findDeck(id)} back={{ to: '/talie', label: 'Wszystkie talie' }} />;
}

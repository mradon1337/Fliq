import { DeckView } from '@/components/DeckView';
import { hardWordsDeck } from '@/lib/decks';

/** Zakładka „Trudne słowa”: słowa z pomyłkami, z ćwiczeniem w quizie i fiszkach. */
export function HardWordsPage() {
  return <DeckView deck={hardWordsDeck} />;
}

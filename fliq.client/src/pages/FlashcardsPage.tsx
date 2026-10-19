import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { SpeakButton } from '@/components/SpeakButton';
import { Button, Card, Flashcard } from '@/components/ui';
import { userStats } from '@/data/mock';
import { useDirection } from '@/direction/useDirection';
import { useFlashcardSession } from '@/hooks/useFlashcardSession';
import { useWords } from '@/hooks/useWords';
import { cx } from '@/lib/cx';
import { deckWords, findDeck, type DeckDefinition } from '@/lib/decks';
import { sample } from '@/lib/random';
import { buildFlashcard, learnableWords } from '@/lib/words';
import { useWordProgress } from '@/progress/useWordProgress';
import type { Direction, FlashcardData, FlashcardGrade, Tone } from '@/types/models';
import anim from '@/styles/animations.module.css';
import styles from './FlashcardsPage.module.css';

const grades: ReadonlyArray<{ grade: FlashcardGrade; label: string; tone: Tone }> = [
  { grade: 'again', label: 'Nie wiem', tone: 'pink' },
  { grade: 'hard', label: 'Prawie', tone: 'butter' },
  { grade: 'good', label: 'Umiem', tone: 'sky' },
];

export function FlashcardsPage() {
  const { direction } = useDirection();
  // ?talia=… — fiszki tylko z jednej talii
  const [params] = useSearchParams();
  const deck = findDeck(params.get('talia'));
  return <FlashcardStart key={`${direction}-${deck?.id ?? ''}`} direction={direction} deck={deck} />;
}

/** Losuje fiszki raz na sesję; talia zależna od postępu (trudne słowa) może być pusta. */
function FlashcardStart({ direction, deck }: { direction: Direction; deck: DeckDefinition | undefined }) {
  const words = useWords();
  const { progress } = useWordProgress();
  // Do czasu powtórek z API: losowa porcja słów ze słownika (albo z talii) na sesję
  const [cards] = useState(() =>
    sample(deck ? deckWords(deck, words, progress) : learnableWords(words), userStats.reviewsDue).map((word) =>
      buildFlashcard(word, words, direction),
    ),
  );

  if (cards.length === 0) {
    return (
      <div className={styles.page}>
        <title>Fiszki · Fliq</title>
        <Card enter="cardIn" className={styles.done}>
          <h1 className={styles.doneTitle}>„{deck?.name}” — na razie pusto</h1>
          <p className={styles.doneText}>{deck?.description}</p>
          <Button to="/fiszki">Zwykłe fiszki</Button>
        </Card>
      </div>
    );
  }
  return <FlashcardSession cards={cards} deck={deck} />;
}

function FlashcardSession({ cards, deck }: { cards: readonly FlashcardData[]; deck: DeckDefinition | undefined }) {
  const { card, index, left, flipped, flip, rate } = useFlashcardSession(cards, cards.length);
  const cardRef = useRef<HTMLButtonElement>(null);
  const focusCardOnNext = useRef(false);

  // Przycisk oceny znika po kliknięciu — przenieś fokus na kolejną fiszkę
  useEffect(() => {
    if (focusCardOnNext.current) {
      focusCardOnNext.current = false;
      cardRef.current?.focus();
    }
  }, [index]);

  const handleRate = (grade: FlashcardGrade) => {
    focusCardOnNext.current = true;
    rate(grade);
  };

  return (
    <div className={styles.page}>
      <title>{deck ? `${deck.name} · Fiszki · Fliq` : 'Fiszki · Fliq'}</title>

      <h1 className={styles.title}>
        {deck ? `Fiszki: ${deck.name}` : 'Powtórki na dziś'} <span className={styles.left}>· {left} zostało</span>
      </h1>

      {left > 0 ? (
        <>
          <Flashcard
            key={card.id + index}
            card={card}
            flipped={flipped}
            onFlip={flip}
            buttonRef={cardRef}
            // Wymowa, gdy angielskie słowo jest na widoku: od razu przy EN → PL, po odwróceniu przy PL → EN
            corner={
              (card.lang === 'en' || flipped) && <SpeakButton text={card.lang === 'en' ? card.word : card.translation} />
            }
          />

          {flipped && (
            <div role="group" aria-label="Jak dobrze znasz to słowo?" className={cx(styles.ratings, anim.rise)}>
              {grades.map(({ grade, label, tone }) => (
                <Button key={grade} variant="pastel" tone={tone} size="xl" onClick={() => handleRate(grade)}>
                  {label}
                </Button>
              ))}
            </div>
          )}
        </>
      ) : (
        <Card enter="cardIn" className={styles.done}>
          <h2 className={styles.doneTitle}>Wszystkie powtórki zrobione!</h2>
          <p className={styles.doneText}>Wróć jutro po kolejną porcję albo zagraj szybką rundę.</p>
          <Button to={deck ? `/quiz?talia=${deck.id}` : '/quiz'}>Szybka runda</Button>
        </Card>
      )}
    </div>
  );
}

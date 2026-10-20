import type { UserStats } from '@/types/models';

/* Dane przykładowe z design/project/Web.dc.html — do zastąpienia prawdziwymi (powtórki w czasie).
   Słówka do quizu, trybu „Wpisz sam” i fiszek pochodzą już ze słownika (data/words.ts),
   postęp z localStorage i konta (progress/, account/), a liga z serwera (/api/league). */

export const userStats: UserStats = {
  reviewsDue: 24,
};

export const quizConfig = {
  /** Po tylu pytaniach quiz pokazuje podsumowanie rundy. */
  roundLength: 50,
  startCombo: 0,
};

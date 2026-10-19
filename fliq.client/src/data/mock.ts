import type { LeagueEntry, UserStats } from '@/types/models';

/* Dane przykładowe z design/project/Web.dc.html — w kolejnym etapie zastąpi je API.
   Słówka do quizu, trybu „Wpisz sam” i fiszek pochodzą już ze słownika (data/words.ts),
   a zaliczone słowa i seria dni z localStorage (progress/ProgressProvider.tsx). */

export const userStats: UserStats = {
  dailyGoalTarget: 10,
  reviewsDue: 24,
  league: {
    name: 'Liga Ametystowa',
    endsIn: '2 dni 7 h',
    promotionSpots: 5,
  },
};

export const quizConfig = {
  /** Po tylu pytaniach quiz pokazuje podsumowanie rundy. */
  roundLength: 50,
  startCombo: 0,
  xpPerAnswer: 10,
};

export const typeConfig = {
  xpPerAnswer: 15,
};

export const league: readonly LeagueEntry[] = [
  { position: 1, initials: 'KB', name: 'Kuba', xp: 2210, avatarTone: 'butter', isMe: false },
  { position: 2, initials: 'OL', name: 'Ola', xp: 1840, avatarTone: 'sky', isMe: false },
  { position: 3, initials: 'ZU', name: 'Zuza', xp: 1610, avatarTone: 'pink', isMe: false },
  { position: 4, initials: 'MK', name: 'Maks', xp: 1520, avatarTone: 'mint', isMe: false },
  { position: 5, initials: 'TY', name: 'Ty', xp: 1470, avatarTone: 'lilac', isMe: true },
  { position: 6, initials: 'NA', name: 'Natalia', xp: 1390, avatarTone: 'peach', isMe: false },
  { position: 7, initials: 'FI', name: 'Filip', xp: 1120, avatarTone: 'sky', isMe: false },
];

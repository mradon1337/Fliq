import type { Deck, LeagueEntry, UserStats } from '@/types/models';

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

export const decks: readonly Deck[] = [
  { id: 'daily', name: 'Codzienność', levelLabel: 'A1–A2', wordCount: 640, progress: 0.72, tone: 'butter' },
  { id: 'travel', name: 'Podróże', levelLabel: 'B1', wordCount: 420, progress: 0.45, tone: 'sky' },
  { id: 'emotions', name: 'Emocje', levelLabel: 'B1–B2', wordCount: 310, progress: 0.58, tone: 'pink' },
  { id: 'games', name: 'Gry i internet', levelLabel: 'A2', wordCount: 280, progress: 0.81, tone: 'lilac' },
  { id: 'school', name: 'Szkoła', levelLabel: 'A2', wordCount: 520, progress: 0.33, tone: 'mint' },
  { id: 'science', name: 'Nauka i natura', levelLabel: 'C1', wordCount: 760, progress: 0.12, tone: 'peach' },
];

export const league: readonly LeagueEntry[] = [
  { position: 1, initials: 'KB', name: 'Kuba', xp: 2210, avatarTone: 'butter', isMe: false },
  { position: 2, initials: 'OL', name: 'Ola', xp: 1840, avatarTone: 'sky', isMe: false },
  { position: 3, initials: 'ZU', name: 'Zuza', xp: 1610, avatarTone: 'pink', isMe: false },
  { position: 4, initials: 'MK', name: 'Maks', xp: 1520, avatarTone: 'mint', isMe: false },
  { position: 5, initials: 'TY', name: 'Ty', xp: 1470, avatarTone: 'lilac', isMe: true },
  { position: 6, initials: 'NA', name: 'Natalia', xp: 1390, avatarTone: 'peach', isMe: false },
  { position: 7, initials: 'FI', name: 'Filip', xp: 1120, avatarTone: 'sky', isMe: false },
];

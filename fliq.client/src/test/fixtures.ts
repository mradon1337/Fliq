import type { PartOfSpeech, Word, WordLevel } from '@/types/models';

/** Małe słowo do testów: `word('12', 'room', 'pokój|miejsce')`. Rank = id. */
export function word(id: string, en: string, pl: string, pos: PartOfSpeech = 'noun', level: WordLevel = 1): Word {
  const plAll = pl.split('|');
  return { id, rank: Number(id), level, en, pos, pl: plAll[0] ?? '', plAll };
}

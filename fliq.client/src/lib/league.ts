import { plural } from '@/lib/format';
import type { LeagueEntry, LeagueZone, Tone } from '@/types/models';

/*
 * Liga tygodniowa dla zalogowanych. Ranking, grupy, awanse i spadki liczy serwer (Fliq.Server/Data/LeagueRules.cs)
 * z XP zapisanego w postępie (lib/xp.ts); tu są nazwy lig i to, co z rankingu pokazujemy.
 */

export interface LeagueTier {
  name: string;
  /** Do zdań „Awans do Ligi Srebrnej”, „Zostajesz w Lidze Srebrnej”. */
  genitive: string;
  locative: string;
  tone: Tone;
}

/** Od najniższej do najwyższej — tyle samo co `LeagueRules.TierCount` na serwerze. */
export const leagueTiers: readonly LeagueTier[] = [
  { name: 'Liga Brązowa', genitive: 'Ligi Brązowej', locative: 'Lidze Brązowej', tone: 'peach' },
  { name: 'Liga Srebrna', genitive: 'Ligi Srebrnej', locative: 'Lidze Srebrnej', tone: 'sky' },
  { name: 'Liga Złota', genitive: 'Ligi Złotej', locative: 'Lidze Złotej', tone: 'butter' },
  { name: 'Liga Szmaragdowa', genitive: 'Ligi Szmaragdowej', locative: 'Lidze Szmaragdowej', tone: 'mint' },
  { name: 'Liga Ametystowa', genitive: 'Ligi Ametystowej', locative: 'Lidze Ametystowej', tone: 'lilac' },
  { name: 'Liga Diamentowa', genitive: 'Ligi Diamentowej', locative: 'Lidze Diamentowej', tone: 'pink' },
];

export interface LeagueMember {
  /** Imię i inicjał nazwiska — serwer nie podaje e-maili ani identyfikatorów innych osób. */
  name: string;
  xp: number;
  me: boolean;
}

export interface LeagueResult {
  tier: number;
  position: number;
  /** +1 awans, 0 utrzymanie, −1 spadek. */
  outcome: -1 | 0 | 1;
}

export interface LeagueStanding {
  tier: number;
  /** Koniec tygodnia ligi (ms): północ z niedzieli na poniedziałek. */
  endsAt: number;
  /** Ilu najlepszych awansuje i ilu ostatnich spada w tej grupie. */
  promote: number;
  demote: number;
  /** Grupa od pierwszego miejsca; pusta, dopóki w tym tygodniu nie ma XP. */
  members: readonly LeagueMember[];
  lastWeek: LeagueResult | null;
}

export function tierOf(index: number): LeagueTier {
  const last = leagueTiers.length - 1;
  return leagueTiers[Math.min(Math.max(Math.trunc(index), 0), last)] ?? leagueTiers[0]!;
}

export function zoneOf(position: number, standing: Pick<LeagueStanding, 'promote' | 'demote' | 'members'>): LeagueZone | undefined {
  if (position <= standing.promote) return 'up';
  if (position > standing.members.length - standing.demote) return 'down';
  return undefined;
}

/** „Mateusz R.” → „MR”, „Kuba” → „KU”. */
export function initials(name: string): string {
  const parts = name.replace(/\./g, '').split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? (parts[0]?.[0] ?? '') + (parts.at(-1)?.[0] ?? '') : (parts[0] ?? '?').slice(0, 2);
  return letters.toLocaleUpperCase('pl-PL');
}

const avatarTones: readonly Tone[] = ['lilac', 'butter', 'pink', 'sky', 'mint', 'peach'];

/** Kolor awatara z imienia — ta sama osoba ma zawsze ten sam. */
export function avatarTone(name: string): Tone {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.codePointAt(0)!) >>> 0;
  return avatarTones[hash % avatarTones.length] ?? 'lilac';
}

export function leagueEntries(standing: LeagueStanding): LeagueEntry[] {
  return standing.members.map((member, i) => ({
    position: i + 1,
    initials: initials(member.name),
    name: member.me ? `${member.name} (Ty)` : member.name,
    xp: member.xp,
    avatarTone: avatarTone(member.name),
    isMe: member.me,
    zone: zoneOf(i + 1, standing),
  }));
}

/** `count` miejsc wokół użytkownika (do karty na ekranie Start). */
export function aroundMe(entries: readonly LeagueEntry[], count = 3): LeagueEntry[] {
  const me = entries.findIndex((entry) => entry.isMe);
  if (me < 0) return entries.slice(0, count);
  const start = Math.max(0, Math.min(me - Math.floor(count / 2), entries.length - count));
  return entries.slice(start, start + count);
}

/** Ile zostało do końca tygodnia: „2 dni 7 h”, „5 h 12 min”, „8 min”. */
export function timeLeft(endsAt: number, now = Date.now()): string {
  const minutes = Math.max(0, Math.ceil((endsAt - now) / 60_000));
  const days = Math.floor(minutes / (24 * 60));
  const hours = Math.floor((minutes % (24 * 60)) / 60);
  const mins = minutes % 60;
  if (days > 0) return `${days} ${plural(days, 'dzień', 'dni', 'dni')}${hours > 0 ? ` ${hours} h` : ''}`;
  if (hours > 0) return `${hours} h${mins > 0 ? ` ${mins} min` : ''}`;
  return `${mins} min`;
}

/** Podsumowanie poprzedniego tygodnia, np. „Awans do Ligi Srebrnej! 1. miejsce w Lidze Brązowej.” */
export function lastWeekMessage(result: LeagueResult): { title: string; text: string } {
  const where = `${result.position}. miejsce w poprzednim tygodniu (${tierOf(result.tier).name}).`;
  if (result.outcome > 0) return { title: `Awans do ${tierOf(result.tier + 1).genitive}!`, text: where };
  if (result.outcome < 0) return { title: `Spadek do ${tierOf(result.tier - 1).genitive}`, text: `${where} W tym tygodniu odrobisz!` };
  return { title: `Zostajesz w ${tierOf(result.tier).locative}`, text: where };
}

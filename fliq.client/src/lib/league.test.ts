import { describe, expect, it } from 'vitest';
import { aroundMe, avatarTone, initials, lastWeekMessage, leagueEntries, leagueTiers, tierOf, timeLeft, zoneOf, type LeagueStanding } from '@/lib/league';
import { parseStanding } from '@/lib/leagueApi';

const members = ['Kuba W.', 'Ola', 'Mateusz R.', 'Zuza K.', 'Filip', 'Natalia B.'].map((name, i) => ({ name, xp: 600 - i * 100, me: i === 2 }));
const standing: LeagueStanding = { tier: 1, endsAt: 0, promote: 2, demote: 1, members, lastWeek: null };

describe('liga', () => {
  it('ma 6 lig, jak LeagueRules.TierCount na serwerze, i nie wychodzi poza zakres', () => {
    expect(leagueTiers).toHaveLength(6);
    expect(tierOf(-1).name).toBe('Liga Brązowa');
    expect(tierOf(99).name).toBe('Liga Diamentowa');
  });

  it('wyznacza strefy awansu i spadku', () => {
    expect([1, 2, 3, 5, 6].map((p) => zoneOf(p, standing))).toEqual(['up', 'up', undefined, undefined, 'down']);
    const entries = leagueEntries(standing);
    expect(entries[2]).toMatchObject({ position: 3, isMe: true, name: 'Mateusz R. (Ty)', initials: 'MR' });
  });

  it('pokazuje na Starcie miejsca wokół użytkownika', () => {
    const entries = leagueEntries(standing);
    expect(aroundMe(entries).map((e) => e.position)).toEqual([2, 3, 4]);
    expect(aroundMe(entries.map((e) => ({ ...e, isMe: e.position === 1 }))).map((e) => e.position)).toEqual([1, 2, 3]);
    expect(aroundMe(entries.map((e) => ({ ...e, isMe: e.position === 6 }))).map((e) => e.position)).toEqual([4, 5, 6]);
  });

  it('inicjały i kolor awatara są stałe dla imienia', () => {
    expect(initials('Kuba')).toBe('KU');
    expect(initials('łucja ż.')).toBe('ŁŻ');
    expect(avatarTone('Ola')).toBe(avatarTone('Ola'));
  });

  it('odlicza czas do końca tygodnia', () => {
    const h = 3_600_000;
    expect(timeLeft(55 * h, 0)).toBe('2 dni 7 h');
    expect(timeLeft(24 * h, 0)).toBe('1 dzień');
    expect(timeLeft(5 * h + 12 * 60_000, 0)).toBe('5 h 12 min');
    expect(timeLeft(30_000, 0)).toBe('1 min');
    expect(timeLeft(0, 5)).toBe('0 min');
  });

  it('opisuje wynik poprzedniego tygodnia', () => {
    expect(lastWeekMessage({ tier: 0, position: 1, outcome: 1 }).title).toBe('Awans do Ligi Srebrnej!');
    expect(lastWeekMessage({ tier: 2, position: 9, outcome: -1 }).title).toBe('Spadek do Ligi Srebrnej');
    expect(lastWeekMessage({ tier: 2, position: 4, outcome: 0 }).title).toBe('Zostajesz w Lidze Złotej');
  });
});

describe('parseStanding', () => {
  const valid = { tier: 1, endsAt: '2026-10-25T22:00:00+00:00', promote: 2, demote: 0, members: [{ name: 'Ola', xp: 50, me: true }], lastWeek: null };

  it('przyjmuje odpowiedź serwera', () => {
    expect(parseStanding(valid)).toEqual({ ...valid, endsAt: Date.UTC(2026, 9, 25, 22) });
    expect(parseStanding({ ...valid, lastWeek: { tier: 0, position: 1, outcome: 1 } })?.lastWeek).toEqual({ tier: 0, position: 1, outcome: 1 });
  });

  it('odrzuca nieoczekiwany kształt', () => {
    expect(parseStanding(null)).toBeNull();
    expect(parseStanding({ ...valid, endsAt: 'jutro' })).toBeNull();
    expect(parseStanding({ ...valid, members: [{ name: 'Ola', xp: -5 }] })).toBeNull();
    expect(parseStanding({ ...valid, tier: 1.5 })).toBeNull();
  });
});

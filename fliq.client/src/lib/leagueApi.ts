import { UnauthorizedError } from '@/lib/accountApi';
import type { LeagueMember, LeagueResult, LeagueStanding } from '@/lib/league';

/* Ranking ligi z serwera (/api/league, tylko po zalogowaniu). Odpowiedź sprawdzamy jak każdy JSON z zewnątrz. */

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value >= 0;

function parseMember(value: unknown): LeagueMember | null {
  if (!isObject(value) || typeof value.name !== 'string' || !isCount(value.xp)) return null;
  return { name: value.name, xp: value.xp, me: value.me === true };
}

function parseResult(value: unknown): LeagueResult | null {
  if (!isObject(value) || !isCount(value.tier) || !isCount(value.position)) return null;
  const outcome = value.outcome === 1 || value.outcome === -1 ? value.outcome : 0;
  return { tier: value.tier, position: value.position, outcome };
}

/** Ranking z JSON-a albo `null`, gdy odpowiedź ma nieoczekiwany kształt. */
export function parseStanding(value: unknown): LeagueStanding | null {
  if (!isObject(value) || !isCount(value.tier) || !isCount(value.promote) || !isCount(value.demote) || !Array.isArray(value.members)) {
    return null;
  }
  const endsAt = typeof value.endsAt === 'string' ? Date.parse(value.endsAt) : NaN;
  if (!Number.isFinite(endsAt)) return null;
  const members = value.members.map(parseMember);
  if (members.some((member) => member === null)) return null;
  return {
    tier: value.tier,
    endsAt,
    promote: value.promote,
    demote: value.demote,
    members: members as LeagueMember[],
    lastWeek: parseResult(value.lastWeek),
  };
}

export async function fetchLeague(): Promise<LeagueStanding> {
  const response = await fetch('/api/league');
  if (response.status === 401) throw new UnauthorizedError();
  if (!response.ok) throw new Error(`Serwer odpowiedział błędem ${response.status}.`);
  const standing = parseStanding(await response.json());
  if (!standing) throw new Error('Serwer zwrócił nieoczekiwane dane ligi.');
  return standing;
}

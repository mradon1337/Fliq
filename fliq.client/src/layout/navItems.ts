import type { IconName } from '@/components/ui';
import type { Tone } from '@/types/models';

export interface NavItem {
  to: string;
  label: string;
  icon: IconName;
  tone: Tone;
  /** Zakładka na dolnym pasku na telefonie; pozostałe strony są w arkuszu „Więcej”. */
  tab?: boolean;
}

export const navItems: readonly NavItem[] = [
  { to: '/', label: 'Start', icon: 'home', tone: 'lilac', tab: true },
  { to: '/quiz', label: 'Quiz', icon: 'quiz', tone: 'butter', tab: true },
  { to: '/wpisz', label: 'Wpisz sam', icon: 'type', tone: 'pink' },
  { to: '/fiszki', label: 'Fiszki', icon: 'flip', tone: 'sky', tab: true },
  { to: '/slowka', label: 'Słówka', icon: 'search', tone: 'lilac', tab: true },
  { to: '/trudne', label: 'Trudne słowa', icon: 'target', tone: 'peach' },
  { to: '/talie', label: 'Talie', icon: 'decks', tone: 'mint' },
  { to: '/statystyki', label: 'Statystyki', icon: 'chart', tone: 'sky' },
  { to: '/liga', label: 'Liga', icon: 'league', tone: 'peach' },
];

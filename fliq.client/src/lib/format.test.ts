import { describe, expect, it } from 'vitest';
import { formatNumber, formatPercent, plural } from '@/lib/format';

describe('plural', () => {
  const words = (n: number) => `${n} ${plural(n, 'słowo', 'słowa', 'słów')}`;

  it('odmienia jak po polsku', () => {
    expect([1, 2, 4, 5, 11, 12, 14, 21, 22, 25, 112, 122].map(words)).toEqual([
      '1 słowo',
      '2 słowa',
      '4 słowa',
      '5 słów',
      '11 słów',
      '12 słów',
      '14 słów',
      '21 słów',
      '22 słowa',
      '25 słów',
      '112 słów',
      '122 słowa',
    ]);
    expect(words(0)).toBe('0 słów');
  });
});

describe('formatNumber i formatPercent', () => {
  it('grupuje tysiące twardą spacją i zaokrągla procenty', () => {
    expect(formatNumber(1248)).toBe('1 248');
    expect(formatNumber(10000)).toBe('10 000');
    expect(formatNumber(999)).toBe('999');
    expect(formatPercent(0.456)).toBe('46%');
  });
});

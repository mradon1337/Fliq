import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';

const COMPACT_SUFFIX = '?compact';

/**
 * Słownik: `import words from './words.csv?compact'` daje zwarty tekst „rank,level,en,pos,pl_all” na linię.
 * words.csv zostaje źródłem do edycji, a do bundla nie trafiają powtórzenia (id = rank, pl_main = pierwsze z pl_all)
 * — o ~25% mniej do pobrania. Przy okazji błąd w CSV wychodzi już przy budowaniu, a nie w przeglądarce.
 * Używa go vite.config.ts i vitest.config.ts.
 */
export function compactWordsCsv(): Plugin {
  return {
    name: 'fliq-compact-words-csv',
    enforce: 'pre',
    load(id) {
      if (!id.endsWith(`.csv${COMPACT_SUFFIX}`)) return null;
      const file = id.slice(0, -COMPACT_SUFFIX.length);
      this.addWatchFile(file);
      const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/).filter((line) => line.trim() !== '');
      // Pierwsza linia to nagłówek: id,rank,level,en,pos,pl_main,pl_all
      const compact = lines.slice(1).map((line, i) => {
        const fields = line.split(',');
        const [wordId, rank, level, en, pos, plMain, plAll] = fields;
        if (fields.length !== 7 || wordId !== rank || !plAll || plAll.split('|')[0] !== plMain) {
          throw new Error(`${path.basename(file)}: wiersz ${i + 2} nie pasuje do formatu: „${line}”`);
        }
        return [rank, level, en, pos, plAll].join(',');
      });
      return `export default ${JSON.stringify(compact.join('\n'))};`;
    },
  };
}

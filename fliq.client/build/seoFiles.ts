import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { createServer, type Plugin } from 'vite';
import { compactWordsCsv } from './compactWordsCsv.ts';

/** To, czego potrzebujemy z src/lib/seo.ts (bez importu typów — ten projekt TS nie zna aliasu `@`). */
interface SeoModule {
  publicPaths: () => string[];
  sitemapXml: (paths: readonly string[], lastModified: string) => string;
}

/**
 * Po zbudowaniu aplikacji zapisuje sitemap.xml w folderze wyjściowym. Listę stron bierze z kodu aplikacji
 * (src/lib/seo.ts), wczytanego przez Vite w trybie SSR — nowa talia trafia do mapy strony sama.
 */
export function seoFiles(): Plugin {
  let root = '';
  let outDir = '';
  return {
    name: 'fliq-seo-files',
    apply: 'build',
    configResolved(config) {
      root = config.root;
      outDir = path.resolve(config.root, config.build.outDir);
    },
    async closeBundle() {
      const server = await createServer({
        configFile: false,
        root,
        logLevel: 'error',
        appType: 'custom',
        server: { middlewareMode: true, hmr: false, ws: false },
        resolve: { alias: { '@': path.join(root, 'src') } },
        plugins: [compactWordsCsv()],
      });
      try {
        const seo = (await server.ssrLoadModule('/src/lib/seo.ts')) as SeoModule;
        const today = new Date().toISOString().slice(0, 10);
        writeFileSync(path.join(outDir, 'sitemap.xml'), seo.sitemapXml(seo.publicPaths(), today));
      } finally {
        await server.close();
      }
    },
  };
}

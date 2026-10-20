import type { HtmlTagDescriptor, Plugin } from 'vite';

/**
 * Pliki potrzebne do pierwszego widoku, o których przeglądarka dowiaduje się późno: fonty (dopiero z CSS)
 * i słownik (dynamiczny import, dopiero po starcie aplikacji). `preload` w <head> pobiera je od razu, równolegle
 * z CSS i JS — mniej czekania na treść i mniej przeskoków układu po podmianie fontu.
 * index.html z tymi znacznikami jest też szablonem stron statycznych (build/seoFiles.ts).
 */
export function preloadAssets(): Plugin {
  let base = '/';
  return {
    name: 'fliq-preload-assets',
    apply: 'build',
    configResolved(config) {
      base = config.base;
    },
    transformIndexHtml: {
      order: 'post',
      handler(_html, { bundle }) {
        if (!bundle) return;
        const tags: HtmlTagDescriptor[] = [];
        for (const file of Object.values(bundle)) {
          if (file.type === 'asset' && file.fileName.endsWith('.woff2')) {
            tags.push({
              tag: 'link',
              attrs: { rel: 'preload', as: 'font', type: 'font/woff2', crossorigin: '', href: base + file.fileName },
              injectTo: 'head',
            });
          }
        }
        const words = Object.values(bundle).find(
          (file) => file.type === 'chunk' && file.moduleIds.some((id) => id.includes('words.csv')),
        );
        if (!words) throw new Error('preloadAssets: nie ma w buildzie pliku ze słownikiem (words.csv).');
        tags.push({ tag: 'link', attrs: { rel: 'modulepreload', crossorigin: '', href: base + words.fileName }, injectTo: 'head' });
        return tags;
      },
    },
  };
}

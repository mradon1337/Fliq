import type { PageMeta } from '@/lib/seo';

/** Tytuł i opis strony w indeksie — React przenosi je do <head> (te same teksty ma statyczny HTML z build/seoFiles.ts). */
export function SeoMeta({ meta }: { meta: PageMeta }) {
  return (
    <>
      <title>{meta.title}</title>
      <meta name="description" content={meta.description} />
    </>
  );
}

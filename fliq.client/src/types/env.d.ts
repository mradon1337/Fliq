/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Client ID OAuth z Google Cloud Console (fliq.client/.env.local). Bez niego logowanie przez Google jest ukryte. */
  readonly VITE_GOOGLE_CLIENT_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

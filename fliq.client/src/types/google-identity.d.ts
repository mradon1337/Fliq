/* Minimalne typy Google Identity Services (https://accounts.google.com/gsi/client) — tylko to, czego używamy. */

declare namespace google.accounts.oauth2 {
  interface TokenResponse {
    access_token: string;
    /** W sekundach. */
    expires_in: number;
    scope: string;
    error?: string;
    error_description?: string;
  }

  interface TokenClientConfig {
    client_id: string;
    scope: string;
    callback: (response: TokenResponse) => void;
    /** Zamknięte okno, zablokowany popup itp. */
    error_callback?: (error: { type: string; message?: string }) => void;
  }

  interface TokenClient {
    requestAccessToken(overrides?: { prompt?: '' | 'none' | 'consent' | 'select_account'; hint?: string }): void;
  }

  function initTokenClient(config: TokenClientConfig): TokenClient;
  function revoke(accessToken: string, done?: () => void): void;
}

interface Window {
  google?: { accounts?: { oauth2?: typeof google.accounts.oauth2 } };
}

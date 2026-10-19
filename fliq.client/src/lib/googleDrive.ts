/*
 * Postęp na Dysku Google użytkownika — w ukrytym folderze aplikacji (appDataFolder): niewidoczny w Dysku,
 * dostępny tylko dla Fliq i liczony do miejsca na koncie użytkownika, a nie u nas.
 */

const FILE_NAME = 'fliq-progress.json';
const API = 'https://www.googleapis.com/drive/v3';
const UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3';

/** Token wygasł albo został cofnięty — trzeba połączyć się z Google ponownie. */
export class DriveUnauthorizedError extends Error {
  constructor() {
    super('Sesja Google wygasła.');
    this.name = 'DriveUnauthorizedError';
  }
}

async function driveFetch(accessToken: string, url: string, init: RequestInit = {}): Promise<Response> {
  const response = await fetch(url, { ...init, headers: { ...init.headers, Authorization: `Bearer ${accessToken}` } });
  if (response.status === 401) throw new DriveUnauthorizedError();
  if (!response.ok) throw new Error(`Dysk Google odpowiedział błędem ${response.status}.`);
  return response;
}

/** Id pliku z postępem albo `undefined`, gdy konto nie ma jeszcze zapisu. */
export async function findProgressFile(accessToken: string): Promise<string | undefined> {
  const query = new URLSearchParams({ spaces: 'appDataFolder', q: `name = '${FILE_NAME}' and trashed = false`, fields: 'files(id)' });
  const response = await driveFetch(accessToken, `${API}/files?${query}`);
  const data = (await response.json()) as { files?: Array<{ id?: string }> };
  return data.files?.[0]?.id;
}

export async function readProgressFile(accessToken: string, fileId: string): Promise<unknown> {
  const response = await driveFetch(accessToken, `${API}/files/${encodeURIComponent(fileId)}?alt=media`);
  return response.json();
}

/** Zapisuje postęp; bez `fileId` tworzy plik i zwraca jego id. */
export async function writeProgressFile(accessToken: string, data: unknown, fileId?: string): Promise<string> {
  const body = JSON.stringify(data);
  if (fileId) {
    await driveFetch(accessToken, `${UPLOAD_API}/files/${encodeURIComponent(fileId)}?uploadType=media`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body,
    });
    return fileId;
  }

  // Nowy plik: metadane (nazwa, folder aplikacji) i treść w jednym żądaniu multipart
  const boundary = `fliq-${Date.now().toString(36)}`;
  const metadata = JSON.stringify({ name: FILE_NAME, parents: ['appDataFolder'], mimeType: 'application/json' });
  const multipart = [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    metadata,
    `--${boundary}`,
    'Content-Type: application/json',
    '',
    body,
    `--${boundary}--`,
    '',
  ].join('\r\n');
  const response = await driveFetch(accessToken, `${UPLOAD_API}/files?uploadType=multipart&fields=id`, {
    method: 'POST',
    headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
    body: multipart,
  });
  const created = (await response.json()) as { id?: string };
  if (!created.id) throw new Error('Dysk Google nie zwrócił id zapisanego pliku.');
  return created.id;
}

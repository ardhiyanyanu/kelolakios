const TIME_LIMIT_MS = 20_000;
/** An upload may take long, but not stand still. */
const STALLED_UPLOAD_MS = 60_000;

/** `message` is what the API said, in Indonesian for the errors users meet. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function send<T>(
  method: 'GET' | 'POST' | 'PUT',
  path: string,
  body?: unknown,
): Promise<T> {
  // The web server passes /api to the API, so the session cookie goes along.
  const response = await fetch(`/api${path}`, {
    method,
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(TIME_LIMIT_MS),
  });
  const text = await response.text();
  if (!response.ok) {
    throw new HttpError(response.status, readMessage(text));
  }
  return (text === '' ? undefined : JSON.parse(text)) as T;
}

function readMessage(text: string): string {
  try {
    const { message } = JSON.parse(text) as { message?: unknown };
    return typeof message === 'string' ? message : '';
  } catch {
    return '';
  }
}

/** Sends the file as it is. `fetch` cannot tell how much was sent. */
export function putFile(
  path: string,
  file: Blob,
  onProgress: (sentBytes: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    let timer: number | undefined;
    const waitAgain = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => request.abort(), STALLED_UPLOAD_MS);
    };
    request.upload.onprogress = (event) => {
      waitAgain();
      onProgress(event.loaded);
    };
    request.onload = () => {
      if (request.status >= 200 && request.status < 300) resolve();
      else {
        reject(new HttpError(request.status, readMessage(request.responseText)));
      }
    };
    request.onerror = () => reject(new Error('The upload failed'));
    request.onabort = () => reject(new Error('The upload stood still'));
    request.onloadend = () => window.clearTimeout(timer);
    request.open('PUT', `/api${path}`);
    request.setRequestHeader('Content-Type', 'application/octet-stream');
    waitAgain();
    request.send(file);
  });
}

/** For a link that downloads. The session cookie goes along. */
export const downloadUrl = (path: string) => `/api${path}`;

export const getJson = <T>(path: string) => send<T>('GET', path);
export const postJson = <T>(path: string, body: unknown) =>
  send<T>('POST', path, body);
export const putJson = <T>(path: string, body: unknown) =>
  send<T>('PUT', path, body);

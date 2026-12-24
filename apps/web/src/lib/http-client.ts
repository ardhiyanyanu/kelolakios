import { getToken } from '@clerk/react';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';
const TIME_LIMIT_MS = 20_000;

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
  const token = await getToken();
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(body !== undefined && { 'Content-Type': 'application/json' }),
    },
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

export const getJson = <T>(path: string) => send<T>('GET', path);
export const postJson = <T>(path: string, body: unknown) =>
  send<T>('POST', path, body);
export const putJson = <T>(path: string, body: unknown) =>
  send<T>('PUT', path, body);

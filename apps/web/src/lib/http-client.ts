const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

export class HttpError extends Error {
  constructor(readonly status: number) {
    super(`The API answered ${status}`);
  }
}

export async function getJson<T>(
  path: string,
  token: string | null,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    signal,
  });
  if (!response.ok) {
    throw new HttpError(response.status);
  }
  return (await response.json()) as T;
}

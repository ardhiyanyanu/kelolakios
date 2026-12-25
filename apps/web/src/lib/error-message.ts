import { HttpError } from './http-client';

/** What to tell the user about a failed request. */
export function errorMessage(error: unknown): string {
  if (error instanceof HttpError) {
    if (error.status === 401) {
      return 'Sesi Anda sudah berakhir. Silakan masuk lagi.';
    }
    if (error.status === 403) {
      return 'Anda tidak punya akses untuk melakukan ini.';
    }
    if ([400, 404, 409].includes(error.status) && error.message) {
      return error.message;
    }
    return 'Terjadi kesalahan di server. Coba lagi.';
  }
  return navigator.onLine
    ? 'Server tidak bisa dihubungi. Coba lagi.'
    : 'Tidak ada koneksi internet.';
}

/**
 * `fetch` dengan batas waktu. Tanpa batas, permintaan yang menggantung (jaringan HP lemah,
 * server lambat) membuat tombol tertahan di keadaan "memproses" selamanya.
 */
export const BATAS_FETCH_MS = 12_000;

export async function fetchBatas(
  input: string,
  init: RequestInit = {},
  batasMs: number = BATAS_FETCH_MS,
): Promise<Response> {
  if (init.signal) return fetch(input, init);
  const pengendali = new AbortController();
  const t = setTimeout(() => pengendali.abort(), batasMs);
  try {
    return await fetch(input, { ...init, signal: pengendali.signal });
  } finally {
    clearTimeout(t);
  }
}

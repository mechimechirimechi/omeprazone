import { NextRequest } from "next/server";

export const ASAL = "http://omz.test";

export interface OpsiPermintaan {
  metode?: string;
  badan?: unknown;
  mentah?: string;
  origin?: string | null;
  tipe?: string;
  cookie?: Record<string, string>;
  ip?: string;
}

export function permintaan(jalur: string, o: OpsiPermintaan = {}): NextRequest {
  const h = new Headers({ host: "omz.test", "x-forwarded-for": o.ip ?? "10.0.0.1" });
  if (o.origin !== null) h.set("origin", o.origin ?? ASAL);
  const adaBadan = o.badan !== undefined || o.mentah !== undefined;
  if (adaBadan) h.set("content-type", o.tipe ?? "application/json");
  if (o.cookie) h.set("cookie", Object.entries(o.cookie).map(([k, v]) => `${k}=${v}`).join("; "));
  return new NextRequest(`${ASAL}${jalur}`, {
    method: o.metode ?? (adaBadan ? "POST" : "GET"),
    headers: h,
    body: adaBadan ? (o.mentah ?? JSON.stringify(o.badan)) : undefined,
  });
}

/** Ambil cookie sesi dari Set-Cookie jawaban (nilai saja). */
export function cookieDari(res: Response): Record<string, string> {
  const hasil: Record<string, string> = {};
  for (const baris of res.headers.getSetCookie()) {
    const [pasangan] = baris.split(";");
    const i = pasangan!.indexOf("=");
    const nama = pasangan!.slice(0, i);
    const nilai = pasangan!.slice(i + 1);
    if (nilai) hasil[nama] = nilai;
  }
  return hasil;
}

export async function json(res: Response): Promise<Record<string, unknown>> {
  return (await res.json()) as Record<string, unknown>;
}

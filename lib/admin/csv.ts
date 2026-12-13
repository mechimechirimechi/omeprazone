/**
 * CSV aman untuk dibuka di spreadsheet: setiap sel dikutip, tanda kutip digandakan, dan sel yang
 * diawali = + - @ tab atau CR diberi awalan ' agar tidak dijalankan sebagai rumus (CSV injection).
 */
export function selCsv(nilai: unknown): string {
  let s = nilai === null || nilai === undefined ? "" : String(nilai);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export function barisCsv(nilai: readonly unknown[]): string {
  return nilai.map(selCsv).join(",");
}

/** CRLF sesuai RFC 4180; BOM agar Excel membaca UTF-8 dengan benar. */
export function susunCsv(kepala: readonly string[], baris: readonly (readonly unknown[])[]): string {
  return `﻿${[barisCsv(kepala), ...baris.map(barisCsv)].join("\r\n")}\r\n`;
}

import { describe, expect, it } from "vitest";
import { selCsv, susunCsv } from "@/lib/admin/csv";

describe("CSV aman", () => {
  it("mengutip sel dan menggandakan tanda kutip", () => {
    expect(selCsv('a "b", c')).toBe('"a ""b"", c"');
    expect(selCsv(null)).toBe('""');
    expect(selCsv(12)).toBe('"12"');
  });
  it("menetralkan sel yang bisa dijalankan sebagai rumus", () => {
    for (const awal of ["=", "+", "-", "@", "\t", "\r"]) expect(selCsv(`${awal}1+1`).startsWith(`"'`)).toBe(true);
  });
  it("BOM + CRLF", () => {
    expect(susunCsv(["a", "b"], [[1, 2]])).toBe('﻿"a","b"\r\n"1","2"\r\n');
  });
});

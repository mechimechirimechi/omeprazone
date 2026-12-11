import {
  type Dictionary,
  formatTemplate,
  getDictionary,
  type Locale,
} from "./i18n";
import { idDictionary } from "./i18n/id";

/**
 * Kamus tunggal teks pemain dalam Bahasa Indonesia
 * (istilah medis internasional dan nama sediaan obat tetap dalam Bahasa Inggris).
 */
export const TEKS = idDictionary;

export { type Dictionary, formatTemplate, getDictionary, type Locale };

export function ambilTeks(locale: Locale = "id"): Dictionary {
  return getDictionary(locale);
}

export const formatTeks = formatTemplate;

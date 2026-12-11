import { type Dictionary, idDictionary } from "./id";

export type Locale = "id";
export type { Dictionary };

const DICTIONARIES: Record<Locale, Dictionary> = {
  id: idDictionary,
};

export function getDictionary(locale: Locale = "id"): Dictionary {
  return DICTIONARIES[locale];
}

export function formatTemplate(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => {
    const val = values[key];
    return val !== undefined ? String(val) : `{${key}}`;
  });
}

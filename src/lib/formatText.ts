import { ALIAS_OPZIONI, PARTITO_CANONICO } from "@/lib/aliasCandidati";

/**
 * Porta una variante storica di candidato/partito alla dicitura canonica.
 * Usata per i parametri URL e per i CSV caricati dall'utente: i dati canonici
 * in `public/database_sezioni_chirurgico.csv` sono già normalizzati dal motore.
 */
export function normalizzaOpzione(raw: string): string {
  if (!raw) return "";
  const chiave = raw
    .replace(/^\d+\)\s*/, "")
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase();
  if (chiave === PARTITO_CANONICO.toUpperCase()) return PARTITO_CANONICO;
  return ALIAS_OPZIONI[chiave] ?? formatLabel(raw);
}

/** Dicitura uniforme per il quartiere nei tooltip e nei pannelli. */
export function quartiereLabel(quartiere: number | string): string {
  const n = Math.round(parseFloat(String(quartiere).trim()) || 0);
  return `Quartiere ${cleanInt(n)}`;
}

/**
 * Global text formatter: removes underscores, applies Title Case.
 * Preserves short all-caps abbreviations (e.g. "PD" stays "PD", "VOTI_SI" → "Voti SI").
 */
export function formatLabel(raw: string): string {
  if (!raw) return "";
  return raw
    .replace(/_/g, " ")
    .split(" ")
    .map((word) => {
      if (/^[A-Z]{2,3}$/.test(word)) return word;
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(" ");
}

/** Ensure a number is displayed as integer (strip .0) */
export function cleanInt(value: number): number {
  return Math.round(value);
}

/** Extract the 4-digit year from an election type string (e.g. "Pref. Comunali 2017" → 2017) */
export function extractYear(tipo: string): number {
  const m = tipo.match(/(\d{4})/);
  return m ? parseInt(m[1], 10) : 9999;
}

/** Sub-order for same-year elections: general before preferences */
const SAME_YEAR_ORDER: Record<string, number> = {
  "Regionali 2020": 0,
  "Pref. Regionali 2020": 1,
  "Comunali 2022": 0,
  "Pref. Comunali 2022": 1,
};

/** Sort election types chronologically (oldest first) */
export function sortElectionTypes(types: string[]): string[] {
  return [...types].sort((a, b) => {
    const ya = extractYear(a), yb = extractYear(b);
    if (ya !== yb) return ya - yb;
    return (SAME_YEAR_ORDER[a] ?? 0) - (SAME_YEAR_ORDER[b] ?? 0);
  });
}

import type { ElectionRow, FilterSet, AggregatedSection, TopCandidate } from "@/types/election";
import { extractYear } from "@/lib/formatText";

/**
 * Per ogni sezione trova il candidato più votato.
 * Usa l'elezione con preferenze dello stesso anno del filtro corrente,
 * altrimenti la più recente disponibile.
 */
export function computeTopCandidates(
  data: ElectionRow[],
  tipoElezione: string
): Map<number, TopCandidate> {
  const elezioni = [...new Set(
    data.filter((r) => r.tipoElezione.startsWith("Pref.")).map((r) => r.tipoElezione)
  )];
  if (elezioni.length === 0) return new Map();

  const anno = extractYear(tipoElezione);
  const elezione = elezioni.find((e) => extractYear(e) === anno)
    ?? [...elezioni].sort((a, b) => extractYear(b) - extractYear(a))[0];

  const map = new Map<number, TopCandidate>();
  for (const r of data) {
    if (r.tipoElezione !== elezione) continue;
    const ex = map.get(r.sezione);
    if (
      !ex ||
      r.votiTotali > ex.voti ||
      (r.votiTotali === ex.voti && r.opzioneVotata.localeCompare(ex.nome) < 0)
    ) {
      map.set(r.sezione, { nome: r.opzioneVotata, voti: r.votiTotali, elezione });
    }
  }
  return map;
}

export function aggregateBySezione(
  data: ElectionRow[],
  filter: FilterSet,
  quartiereFilter: string
): Map<number, AggregatedSection> {
  let d = data;
  if (filter.tipoElezione) d = d.filter((r) => r.tipoElezione === filter.tipoElezione);
  if (filter.partito) d = d.filter((r) => r.opzioneVotata === filter.partito);
  if (quartiereFilter) d = d.filter((r) => r.quartiere === parseInt(quartiereFilter));
  const map = new Map<number, AggregatedSection>();
  for (const r of d) {
    const ex = map.get(r.sezione);
    if (ex) ex.voti += r.votiTotali;
    else map.set(r.sezione, { voti: r.votiTotali, quartiere: r.quartiere, opzione: r.opzioneVotata });
  }
  return map;
}

export function aggregateTotalBySezione(
  data: ElectionRow[],
  tipoElezione: string,
  quartiereFilter: string
): Map<number, number> {
  let d = data;
  if (tipoElezione) d = d.filter((r) => r.tipoElezione === tipoElezione);
  if (quartiereFilter) d = d.filter((r) => r.quartiere === parseInt(quartiereFilter));
  const map = new Map<number, number>();
  for (const r of d) map.set(r.sezione, (map.get(r.sezione) ?? 0) + r.votiTotali);
  return map;
}

export function filterData(data: ElectionRow[], filter: FilterSet, quartiere: string): ElectionRow[] {
  let d = data;
  if (filter.tipoElezione) d = d.filter((r) => r.tipoElezione === filter.tipoElezione);
  if (filter.partito) d = d.filter((r) => r.opzioneVotata === filter.partito);
  if (quartiere && quartiere !== "__all__") d = d.filter((r) => r.quartiere === parseInt(quartiere));
  return d;
}

export function getColor(ratio: number): string {
  return `hsl(220,${70 + ratio * 20}%,${95 - ratio * 55}%)`;
}

export function hexLerp(a: string, b: string, t: number): string {
  const ah = a.replace("#", "");
  const bh = b.replace("#", "");
  const ar = parseInt(ah.substring(0, 2), 16), ag = parseInt(ah.substring(2, 4), 16), ab = parseInt(ah.substring(4, 6), 16);
  const br = parseInt(bh.substring(0, 2), 16), bg = parseInt(bh.substring(2, 4), 16), bb = parseInt(bh.substring(4, 6), 16);
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const bl = Math.round(ab + (bb - ab) * t);
  return `rgb(${r},${g},${bl})`;
}

export function getDivergingColor(delta: number, maxAbs: number): string {
  if (maxAbs === 0 || delta === 0) return "#f9fafb";
  const t = Math.min(Math.abs(delta) / maxAbs, 1);
  return delta > 0 ? hexLerp("#dbeafe", "#1d4ed8", t) : hexLerp("#fee2e2", "#b91c1c", t);
}

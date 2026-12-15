import { useState, useEffect, useMemo } from "react";
import type { ElectionRow, FilterSet } from "@/types/election";
import { extractYear } from "@/lib/formatText";
import { aggregateBySezione, aggregateTotalBySezione, filterData, computeTopCandidates } from "@/lib/aggregation";

export function useElectionData(
  filterA: FilterSet,
  filterB: FilterSet,
  quartiere: string,
  comparisonMode: boolean
) {
  const [data, setData] = useState<ElectionRow[]>([]);
  const [geoData, setGeoData] = useState<GeoJSON.FeatureCollection | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      fetch(`${import.meta.env.BASE_URL}mappa_sezioni.geojson`).then((r) => {
        if (!r.ok) throw new Error(`GeoJSON: ${r.status}`);
        return r.json();
      }),
      fetch(`${import.meta.env.BASE_URL}database_sezioni_chirurgico.csv`).then((r) => {
        if (!r.ok) throw new Error(`CSV: ${r.status}`);
        return r.text();
      }),
    ])
      .then(([geo, text]) => {
        setGeoData(geo);
        import("papaparse").then(({ default: Papa }) => {
          Papa.parse(text, {
            header: true,
            skipEmptyLines: true,
            complete(results) {
              const rows = (results.data as Record<string, string>[]).map((r) => ({
                sezione: Math.round(parseFloat(r["SEZIONE"]?.trim() ?? "0")),
                tipoElezione: r["Tipo Elezione"]?.trim() ?? "",
                quartiere: Math.round(parseFloat(r["QUARTIERE"]?.trim() ?? "0")),
                opzioneVotata: r["Opzione Votata"]?.trim() ?? "",
                votiTotali: Math.round(parseFloat(r["Voti Totali"]?.trim() ?? "0")),
              }));
              setData(rows);
              setLoading(false);
            },
          });
        });
      })
      .catch((e) => {
        setError(e.message);
        setLoading(false);
      });
  }, []);

  const qVal = quartiere === "__all__" ? "" : quartiere;

  const aggA = useMemo(() => aggregateBySezione(data, filterA, qVal), [data, filterA, qVal]);
  const aggB = useMemo(() => aggregateBySezione(data, filterB, qVal), [data, filterB, qVal]);
  const totalA = useMemo(() => aggregateTotalBySezione(data, filterA.tipoElezione, qVal), [data, filterA.tipoElezione, qVal]);
  const totalB = useMemo(() => aggregateTotalBySezione(data, filterB.tipoElezione, qVal), [data, filterB.tipoElezione, qVal]);

  const maxVoti = useMemo(() => {
    let m = 0;
    aggA.forEach((v) => { if (v.voti > m) m = v.voti; });
    return m || 1;
  }, [aggA]);

  const aYear = extractYear(filterA.tipoElezione);
  const bYear = extractYear(filterB.tipoElezione);
  const aIsLater = aYear > bYear;

  const rawDeltaMap = useMemo(() => {
    if (!comparisonMode) return new Map<number, number>();
    const m = new Map<number, number>();
    new Set([...aggA.keys(), ...aggB.keys()]).forEach((k) => {
      const vA = aggA.get(k)?.voti ?? 0;
      const vB = aggB.get(k)?.voti ?? 0;
      m.set(k, aIsLater ? vA - vB : vB - vA);
    });
    return m;
  }, [comparisonMode, aggA, aggB, aIsLater]);

  const pctDeltaMap = useMemo(() => {
    if (!comparisonMode) return new Map<number, number>();
    const m = new Map<number, number>();
    new Set([...aggA.keys(), ...aggB.keys()]).forEach((k) => {
      const vA = aggA.get(k)?.voti ?? 0;
      const tA = totalA.get(k) ?? 0;
      const vB = aggB.get(k)?.voti ?? 0;
      const tB = totalB.get(k) ?? 0;
      const pA = tA > 0 ? (vA / tA) * 100 : 0;
      const pB = tB > 0 ? (vB / tB) * 100 : 0;
      m.set(k, aIsLater ? pA - pB : pB - pA);
    });
    return m;
  }, [comparisonMode, aggA, aggB, totalA, totalB, aIsLater]);

  const maxAbsRaw = useMemo(() => {
    let m = 0;
    rawDeltaMap.forEach((v) => { if (Math.abs(v) > m) m = Math.abs(v); });
    return m || 1;
  }, [rawDeltaMap]);

  const maxAbsPct = useMemo(() => {
    let m = 0;
    pctDeltaMap.forEach((v) => { if (Math.abs(v) > m) m = Math.abs(v); });
    return m || 1;
  }, [pctDeltaMap]);

  const topCandidates = useMemo(
    () => computeTopCandidates(data, filterA.tipoElezione),
    [data, filterA.tipoElezione]
  );

  const filteredData = useMemo(
    () => (filter: FilterSet) => filterData(data, filter, quartiere),
    [data, quartiere]
  );

  const totalFilteredA = useMemo(() => filteredData(filterA).reduce((s, r) => s + r.votiTotali, 0), [filteredData, filterA]);
  const totalFilteredB = useMemo(() => filteredData(filterB).reduce((s, r) => s + r.votiTotali, 0), [filteredData, filterB]);

  return {
    data,
    setData,
    geoData,
    loading,
    error,
    aggA,
    aggB,
    totalA,
    totalB,
    maxVoti,
    rawDeltaMap,
    pctDeltaMap,
    topCandidates,
    maxAbsRaw,
    maxAbsPct,
    filteredData,
    totalFilteredA,
    totalFilteredB,
  };
}

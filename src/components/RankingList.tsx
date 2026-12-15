import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { FilterSet, AggregatedSection, TopCandidate } from "@/types/election";
import { formatLabel, cleanInt, extractYear } from "@/lib/formatText";

interface Props {
  aggA: Map<number, AggregatedSection>;
  aggB: Map<number, AggregatedSection>;
  totalA: Map<number, number>;
  totalB: Map<number, number>;
  comparisonMode: boolean;
  dataLength: number;
  filterA: FilterSet;
  filterB: FilterSet;
  selectedSezione: number | null;
  onSectionSelect: (sezione: number) => void;
  topCandidates: Map<number, TopCandidate>;
}

export default function RankingList({ aggA, aggB, totalA, totalB, comparisonMode, dataLength, filterA, filterB, selectedSezione, onSectionSelect, topCandidates }: Props) {
  const [collapsed, setCollapsed] = useState(false);
  const rowRefs = useRef(new Map<number, HTMLDivElement>());

  useEffect(() => {
    if (selectedSezione == null) return;
    rowRefs.current.get(selectedSezione)?.scrollIntoView({ block: "nearest" });
  }, [selectedSezione]);

  const aYear = extractYear(filterA.tipoElezione);
  const bYear = extractYear(filterB.tipoElezione);
  const aIsLater = aYear > bYear;

  const rows = useMemo(() => {
    if (comparisonMode) {
      const allKeys = new Set([...aggA.keys(), ...aggB.keys()]);
      return [...allKeys].map((sez) => {
        const vA = aggA.get(sez)?.voti ?? 0;
        const vB = aggB.get(sez)?.voti ?? 0;
        const tA = totalA.get(sez) ?? 0;
        const tB = totalB.get(sez) ?? 0;
        const pA = tA > 0 ? (vA / tA) * 100 : 0;
        const pB = tB > 0 ? (vB / tB) * 100 : 0;
        const rawDelta = aIsLater ? vA - vB : vB - vA;
        const pctDelta = aIsLater ? pA - pB : pB - pA;
        return {
          sezione: sez,
          quartiere: aggA.get(sez)?.quartiere ?? aggB.get(sez)?.quartiere ?? 0,
          votiA: vA, votiB: vB, rawDelta, pctDelta,
          opzione: aggA.get(sez)?.opzione ?? aggB.get(sez)?.opzione ?? "",
        };
      }).sort((a, b) => Math.abs(b.rawDelta) - Math.abs(a.rawDelta));
    } else {
      return [...aggA.entries()].map(([sez, info]) => ({
        sezione: sez, quartiere: info.quartiere, votiA: info.voti, votiB: 0, rawDelta: 0, pctDelta: 0, opzione: info.opzione,
      })).sort((a, b) => b.votiA - a.votiA);
    }
  }, [aggA, aggB, totalA, totalB, comparisonMode, aIsLater]);

  const maxVal = useMemo(() => {
    if (comparisonMode) {
      const arr = rows.map((r) => Math.abs(r.rawDelta));
      return Math.max(...arr, 1);
    }
    return Math.max(...rows.map((r) => r.votiA), 1);
  }, [rows, comparisonMode]);

  if (dataLength === 0) return null;

  const fmtRaw = (v: number) => `${v > 0 ? "+" : ""}${v.toLocaleString("it-IT")}`;

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <button
        type="button"
        onClick={() => setCollapsed(!collapsed)}
        aria-expanded={!collapsed}
        className="sticky top-0 z-10 flex w-full items-center justify-between gap-2 border-b border-border bg-card/95 px-4 py-3 backdrop-blur transition-colors hover:bg-accent/60"
      >
        <div className="flex items-center gap-2 min-w-0">
          {collapsed
            ? <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
            : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
          <span className="text-xs font-bold uppercase tracking-wider text-foreground">Sezione</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {comparisonMode ? "Differenza voti" : "Voti"}
          </span>
          <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold tabular-nums text-muted-foreground">
            {rows.length}
          </span>
        </div>
      </button>

      {!collapsed && (
        <div className="divide-y divide-border/70">
          {rows.length > 100 && (
            <p className="py-2 text-center text-[11px] text-muted-foreground">
              Mostrate 100 sezioni su {rows.length.toLocaleString("it-IT")}
            </p>
          )}
          {rows.slice(0, 100).map((r, i) => {
            const barValue = comparisonMode ? r.rawDelta : r.votiA;
            const barWidth = Math.min((Math.abs(barValue) / maxVal) * 100, 100);
            const isPositive = barValue >= 0;
            const primary = comparisonMode ? fmtRaw(r.rawDelta) : r.votiA.toLocaleString("it-IT");
            const isSelected = selectedSezione === r.sezione;
            const top = topCandidates.get(r.sezione);
            const etichettaOpzione = top
              ? `${top.nome} (${top.voti.toLocaleString("it-IT")})`
              : r.opzione;

            return (
              <div
                key={r.sezione}
                ref={(el) => {
                  if (el) rowRefs.current.set(r.sezione, el);
                  else rowRefs.current.delete(r.sezione);
                }}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                onClick={() => onSectionSelect(r.sezione)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSectionSelect(r.sezione);
                  }
                }}
                className={`flex flex-col gap-2 px-4 py-3 border-l-[3px] cursor-pointer transition-colors ${
                  isSelected
                    ? "border-primary bg-primary/[0.07]"
                    : "border-transparent hover:bg-accent/60"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-muted text-[11px] font-semibold tabular-nums text-muted-foreground">{i + 1}</span>
                    <span className="truncate text-sm font-semibold text-foreground">Sez. {cleanInt(r.sezione)}</span>
                    <span className="shrink-0 rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary">Quartiere {cleanInt(r.quartiere)}</span>
                    {!comparisonMode && etichettaOpzione && (
                      <span
                        className="truncate text-[11px] text-muted-foreground"
                        title={top ? `Candidato più votato (${top.elezione}): ${top.nome} — ${top.voti.toLocaleString("it-IT")} voti` : undefined}
                      >
                        · {formatLabel(etichettaOpzione)}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {comparisonMode ? (
                      <span className={`flex items-center gap-1 text-sm font-bold tabular-nums ${isPositive ? "text-blue-600" : "text-red-600"}`}>
                        <span className="text-[11px]">{isPositive ? "▲" : "▼"}</span>
                        {primary}
                      </span>
                    ) : (
                      <span className="text-base font-bold tabular-nums text-foreground">{r.votiA.toLocaleString("it-IT")}</span>
                    )}
                  </div>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className={`h-full rounded-full transition-all ${comparisonMode ? (isPositive ? "bg-blue-500" : "bg-red-500") : "bg-primary"}`}
                    style={{ width: `${barWidth}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, X } from "lucide-react";
import type { ElectionRow, FilterSet } from "@/types/election";
import { formatLabel, cleanInt, extractYear } from "@/lib/formatText";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface Props {
  data: ElectionRow[];
  sezione: number;
  filterA: FilterSet;
  filterB: FilterSet;
  comparisonMode: boolean;
  quartiere: string;
  onClose: () => void;
}

export function isPreferenze(tipoElezione: string): boolean {
  return tipoElezione.startsWith("Pref.");
}

function sectionStats(data: ElectionRow[], sezione: number, filter: FilterSet) {
  let d = data.filter((r) => r.sezione === sezione);
  if (filter.tipoElezione) d = d.filter((r) => r.tipoElezione === filter.tipoElezione);
  const cand = filter.partito ? d.filter((r) => r.opzioneVotata === filter.partito) : d;
  const candVotes = cand.reduce((s, r) => s + r.votiTotali, 0);
  const total = d.reduce((s, r) => s + r.votiTotali, 0);
  return { voti: candVotes, tot: total };
}

function CollapseHeader({ label, count, collapsed, onToggle }: { label: string; count?: number; collapsed: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={!collapsed}
      className="-mx-1 flex w-full items-center justify-between gap-2 rounded-lg px-1 py-2 transition-colors hover:bg-accent/60"
    >
      <div className="flex items-center gap-2 min-w-0">
        {collapsed
          ? <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
          : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
        <span className="text-xs font-bold uppercase tracking-wider text-primary truncate">{label}</span>
      </div>
      {count !== undefined && (
        <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold tabular-nums text-muted-foreground">{count}</span>
      )}
    </button>
  );
}

function SectionHeader({ sezione, subtitle, onClose }: { sezione: number; subtitle: string; onClose: () => void }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-border p-4">
      <div className="min-w-0">
        <h3 className="text-base font-bold tracking-tight text-foreground">Sezione {cleanInt(sezione)}</h3>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">{subtitle}</p>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Chiudi dettagli sezione"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

function TimelineSection({ data, sezione }: { data: ElectionRow[]; sezione: number }) {
  const [tab, setTab] = useState<"lista" | "preferenze">("lista");
  const [collapsed, setCollapsed] = useState(false);
  const [expandedElections, setExpandedElections] = useState<Set<string>>(new Set());

  const toggleElection = (elezione: string) => {
    setExpandedElections((prev) => {
      const next = new Set(prev);
      if (next.has(elezione)) next.delete(elezione);
      else next.add(elezione);
      return next;
    });
  };

  const sectionData = useMemo(() => data.filter((r) => r.sezione === sezione), [data, sezione]);

  const timelineLista = useMemo(() => {
    const byElection = new Map<string, number>();
    for (const r of sectionData) {
      if (!isPreferenze(r.tipoElezione)) {
        byElection.set(r.tipoElezione, (byElection.get(r.tipoElezione) ?? 0) + r.votiTotali);
      }
    }
    return [...byElection.entries()]
      .map(([elezione, voti]) => ({ elezione, voti, year: extractYear(elezione) }))
      .sort((a, b) => a.year - b.year);
  }, [sectionData]);

  const timelinePreferenze = useMemo(() => {
    const byElection = new Map<string, Map<string, { voti: number; tot: number }>>();
    for (const r of sectionData) {
      if (isPreferenze(r.tipoElezione)) {
        if (!byElection.has(r.tipoElezione)) byElection.set(r.tipoElezione, new Map());
        const candidates = byElection.get(r.tipoElezione)!;
        const ex = candidates.get(r.opzioneVotata) ?? { voti: 0, tot: 0 };
        ex.voti += r.votiTotali;
        ex.tot += r.votiTotali;
        candidates.set(r.opzioneVotata, ex);
      }
    }
    return [...byElection.entries()]
      .map(([elezione, candidatesMap]) => {
        const candidati = [...candidatesMap.entries()]
          .map(([opzione, stats]) => ({ opzione, voti: stats.voti, pct: stats.tot > 0 ? (stats.voti / stats.tot) * 100 : 0 }))
          .sort((a, b) => b.voti - a.voti);
        const totale = candidati.reduce((s, c) => s + c.voti, 0);
        return { elezione, year: extractYear(elezione), candidati, totale };
      })
      .sort((a, b) => a.year - b.year);
  }, [sectionData]);

  const maxListaVoti = useMemo(() => Math.max(...timelineLista.map((t) => t.voti), 1), [timelineLista]);
  const maxPrefVoti = useMemo(() => {
    let m = 1;
    for (const e of timelinePreferenze) {
      for (const c of e.candidati) {
        if (c.voti > m) m = c.voti;
      }
    }
    return m;
  }, [timelinePreferenze]);

  const hasLista = timelineLista.length > 0;
  const hasPref = timelinePreferenze.length > 0;

  if (!hasLista && !hasPref) return null;

  const totalItems = timelineLista.length + timelinePreferenze.length;

  return (
    <div className="border-t border-border px-4 pb-3 pt-3">
      <CollapseHeader label="Timeline" count={totalItems} collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />
      {!collapsed && (
        <>
          <div className="pb-3 pt-1">
            <Tabs value={tab} onValueChange={(v) => setTab(v as "lista" | "preferenze")}>
              <TabsList className="grid h-9 w-full grid-cols-2 rounded-lg">
                <TabsTrigger value="lista" className="text-xs">
                  Lista {hasLista ? `(${timelineLista.length})` : ""}
                </TabsTrigger>
                <TabsTrigger value="preferenze" className="text-xs">
                  Preferenze {hasPref ? `(${timelinePreferenze.length})` : ""}
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          <div className="max-h-56 overflow-y-auto pb-1">
            {tab === "lista" && (
              hasLista ? (
                <div className="space-y-2.5">
                  {timelineLista.map((t) => (
                    <div key={t.elezione} className="flex items-center gap-2">
                      <span className="w-24 shrink-0 truncate text-[11px] text-muted-foreground">{formatLabel(t.elezione)}</span>
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full bg-primary" style={{ width: `${(t.voti / maxListaVoti) * 100}%` }} />
                      </div>
                      <span className="w-12 shrink-0 text-right text-[11px] font-semibold tabular-nums text-foreground">{t.voti.toLocaleString("it-IT")}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-4 text-center text-xs text-muted-foreground">Nessun dato liste</p>
              )
            )}
            {tab === "preferenze" && (
              hasPref ? (
                <div className="space-y-2">
                  {timelinePreferenze.map((e) => {
                    const isExpanded = expandedElections.has(e.elezione);
                    return (
                      <div key={e.elezione}>
                        <button
                          type="button"
                          onClick={() => toggleElection(e.elezione)}
                          aria-expanded={isExpanded}
                          className="-mx-1 flex w-full items-center justify-between gap-2 rounded-lg px-1 py-2 transition-colors hover:bg-accent/60"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {isExpanded
                              ? <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
                              : <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />}
                            <span className="truncate text-xs font-semibold text-foreground">{formatLabel(e.elezione)}</span>
                          </div>
                          <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">tot {e.totale.toLocaleString("it-IT")}</span>
                        </button>
                        {isExpanded && (
                          <div className="space-y-2 pb-2 pl-6">
                            {e.candidati.map((c, i) => (
                              <div key={c.opzione} className="flex items-center gap-2">
                                <span className="w-4 shrink-0 text-right text-[11px] tabular-nums text-muted-foreground">{i + 1}</span>
                                <span className="w-28 shrink-0 truncate text-[11px] text-foreground">{formatLabel(c.opzione)}</span>
                                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                                  <div className="h-full rounded-full bg-primary" style={{ width: `${(c.voti / maxPrefVoti) * 100}%` }} />
                                </div>
                                <span className="w-12 shrink-0 text-right text-[11px] font-semibold tabular-nums text-foreground">{c.voti.toLocaleString("it-IT")}</span>
                                <span className="w-9 shrink-0 text-right text-[10px] tabular-nums text-muted-foreground">{c.pct.toFixed(0)}%</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="py-4 text-center text-xs text-muted-foreground">Nessuna preferenza per questa sezione</p>
              )
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default function SectionHistoryChart({ data, sezione, filterA, filterB, comparisonMode, quartiere: _quartiere, onClose }: Props) {
  const [collapsedStats, setCollapsedStats] = useState(false);
  const [collapsedCandidates, setCollapsedCandidates] = useState(false);

  const sectionQuartiere = useMemo(() => {
    const row = data.find((r) => r.sezione === sezione);
    return row ? cleanInt(row.quartiere) : "?";
  }, [data, sezione]);

  const candidates = useMemo(() => {
    let d = data.filter((r) => r.sezione === sezione);
    if (filterA.tipoElezione) d = d.filter((r) => r.tipoElezione === filterA.tipoElezione);
    const byOpzione = new Map<string, number>();
    for (const r of d) {
      byOpzione.set(r.opzioneVotata, (byOpzione.get(r.opzioneVotata) ?? 0) + r.votiTotali);
    }
    const total = [...byOpzione.values()].reduce((s, v) => s + v, 0);
    return [...byOpzione.entries()]
      .map(([opzione, voti]) => ({ opzione, voti, percentuale: total > 0 ? (voti / total) * 100 : 0 }))
      .sort((a, b) => b.voti - a.voti);
  }, [data, sezione, filterA.tipoElezione]);

  const maxVoti = useMemo(() => Math.max(...candidates.map((c) => c.voti), 1), [candidates]);

  const comparisonStats = useMemo(() => {
    if (!comparisonMode) return null;
    const sA = sectionStats(data, sezione, filterA);
    const sB = sectionStats(data, sezione, filterB);
    const pctA = sA.tot > 0 ? (sA.voti / sA.tot) * 100 : 0;
    const pctB = sB.tot > 0 ? (sB.voti / sB.tot) * 100 : 0;
    const aIsLater = extractYear(filterA.tipoElezione) > extractYear(filterB.tipoElezione);
    const rawDelta = aIsLater ? sA.voti - sB.voti : sB.voti - sA.voti;
    const pctDelta = aIsLater ? pctA - pctB : pctB - pctA;
    return { votiA: sA.voti, totA: sA.tot, votiB: sB.voti, totB: sB.tot, pctA, pctB, rawDelta, pctDelta };
  }, [comparisonMode, data, sezione, filterA, filterB]);

  if (comparisonStats) {
    const { votiA, votiB, rawDelta } = comparisonStats;
    const rawColor = rawDelta > 0 ? "text-blue-600" : rawDelta < 0 ? "text-red-600" : "text-muted-foreground";
    const rawArrow = rawDelta > 0 ? "▲" : rawDelta < 0 ? "▼" : "–";
    const label = filterA.partito ? formatLabel(filterA.partito) : (filterA.tipoElezione ? formatLabel(filterA.tipoElezione) : "Totale sezione");
    return (
      <div className="border-b border-border">
        <SectionHeader sezione={sezione} subtitle={`Quartiere ${sectionQuartiere} · ${label}`} onClose={onClose} />
        <div className="px-4 pt-3">
          <CollapseHeader label="Confronto" count={2} collapsed={collapsedStats} onToggle={() => setCollapsedStats(!collapsedStats)} />
          {!collapsedStats && (
            <div className="space-y-3 pb-3 pt-1">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-border bg-muted/40 p-3 shadow-sm">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Base (A)</p>
                  <p className="mt-1 text-xl font-bold tabular-nums text-foreground">{votiA.toLocaleString("it-IT")}</p>
                </div>
                <div className="rounded-xl border border-border bg-muted/40 p-3 shadow-sm">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Attuale (B)</p>
                  <p className="mt-1 text-xl font-bold tabular-nums text-foreground">{votiB.toLocaleString("it-IT")}</p>
                </div>
              </div>
              <div className="space-y-2 rounded-xl border border-border p-3 shadow-sm">
                <p className="text-center text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Delta</p>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-muted-foreground">Voti grezzi</span>
                  <span className={`flex items-center gap-1 text-sm font-bold tabular-nums ${rawColor}`}>
                    <span className="text-[11px]">{rawArrow}</span>{rawDelta > 0 ? "+" : ""}{rawDelta.toLocaleString("it-IT")}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
        <TimelineSection data={data} sezione={sezione} />
      </div>
    );
  }

  if (filterA.partito) {
    const candidate = candidates.find((c) => c.opzione === filterA.partito);
    const totalVotes = candidate?.voti ?? 0;
    const totalInSection = candidates.reduce((s, c) => s + c.voti, 0);
    const pct = totalInSection > 0 ? (totalVotes / totalInSection) * 100 : 0;
    return (
      <div className="border-b border-border">
        <SectionHeader sezione={sezione} subtitle={`Quartiere ${sectionQuartiere} · ${formatLabel(filterA.partito)}`} onClose={onClose} />
        <div className="p-6 text-center">
          <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Voti</p>
          <p className="text-3xl font-bold tabular-nums text-foreground">{totalVotes.toLocaleString("it-IT")}</p>
          <p className="mt-1 text-xs text-muted-foreground">{pct.toFixed(1)}% del totale sezione</p>
        </div>
        <TimelineSection data={data} sezione={sezione} />
      </div>
    );
  }

  return (
    <div className="border-b border-border">
      <SectionHeader
        sezione={sezione}
        subtitle={`Quartiere ${sectionQuartiere} · ${filterA.tipoElezione ? formatLabel(filterA.tipoElezione) : "Tutte le elezioni"} — Candidati`}
        onClose={onClose}
      />
      <div className="px-4 pt-3">
        <CollapseHeader label="Candidati" count={candidates.length} collapsed={collapsedCandidates} onToggle={() => setCollapsedCandidates(!collapsedCandidates)} />
        {!collapsedCandidates && (
          <div className="space-y-3 pb-3 pt-1">
            {candidates.length > 0 ? candidates.map((c, i) => {
              const barWidth = (c.voti / maxVoti) * 100;
              return (
                <div key={c.opzione} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-5 shrink-0 text-right text-[11px] font-semibold tabular-nums text-muted-foreground">{i + 1}</span>
                      <span className="truncate text-sm font-medium text-foreground">{formatLabel(c.opzione)}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-bold tabular-nums text-foreground">{c.voti.toLocaleString("it-IT")}</span>
                      <span className="w-12 text-right text-[11px] tabular-nums text-muted-foreground">{c.percentuale.toFixed(1)}%</span>
                    </div>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${barWidth}%` }} />
                  </div>
                </div>
              );
            }) : (
              <p className="py-5 text-center text-sm text-muted-foreground">Nessun dato disponibile</p>
            )}
          </div>
        )}
      </div>
      <TimelineSection data={data} sezione={sezione} />
    </div>
  );
}

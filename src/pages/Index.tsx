import { useState, useCallback, useEffect } from "react";
import { AlertCircle, Menu, ListOrdered, MousePointerClick, RotateCcw } from "lucide-react";
import AppSidebar from "@/components/AppSidebar";
import ElectionMap from "@/components/ElectionMap";
import RankingList from "@/components/RankingList";
import SectionHistoryChart from "@/components/SectionHistoryChart";
import { useElectionData } from "@/hooks/useElectionData";
import { useIsMobile } from "@/hooks/use-mobile";
import { useUrlParams } from "@/lib/urlParams";
import type { FilterSet } from "@/types/election";
import { cleanInt, normalizzaOpzione } from "@/lib/formatText";

export default function Index() {
  const [urlParams, setUrlParams] = useUrlParams({
    q: "",
    fa: "",
    pa: "",
    fb: "",
    pb: "",
    cmp: "",
  });

  const [quartiere, setQuartiere] = useState(urlParams.q);
  const [filterA, setFilterA] = useState<FilterSet>({
    tipoElezione: urlParams.fa,
    partito: normalizzaOpzione(urlParams.pa),
  });
  const [filterB, setFilterB] = useState<FilterSet>({
    tipoElezione: urlParams.fb,
    partito: normalizzaOpzione(urlParams.pb),
  });
  const [comparisonMode, setComparisonMode] = useState(urlParams.cmp === "1");
  const [selectedSection, setSelectedSection] = useState<number | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [asideOpen, setAsideOpen] = useState(false);
  const isMobile = useIsMobile();

  const {
    data, setData, geoData, loading, error,
    aggA, aggB, totalA, totalB, maxVoti,
    rawDeltaMap, topCandidates, maxAbsRaw,
    totalFilteredA, totalFilteredB,
  } = useElectionData(filterA, filterB, quartiere, comparisonMode);

  const qVal = quartiere === "__all__" ? "" : quartiere;

  const handleSectionClick = useCallback((sez: number) => {
    const next = sez === 0 ? null : sez;
    setSelectedSection(next);
    if (next !== null && isMobile) setAsideOpen(true);
  }, [isMobile]);

  useEffect(() => {
    if (isMobile && selectedSection !== null) setAsideOpen(true);
  }, [isMobile, selectedSection]);

  const updateQuartiere = useCallback((v: string) => {
    setQuartiere(v);
    setUrlParams({ q: v });
  }, [setUrlParams]);

  const updateFilterA = useCallback((f: FilterSet) => {
    setFilterA(f);
    setUrlParams({ fa: f.tipoElezione, pa: f.partito });
  }, [setUrlParams]);

  const updateFilterB = useCallback((f: FilterSet) => {
    setFilterB(f);
    setUrlParams({ fb: f.tipoElezione, pb: f.partito });
  }, [setUrlParams]);

  const updateComparison = useCallback((v: boolean) => {
    setComparisonMode(v);
    setUrlParams({ cmp: v ? "1" : "" });
  }, [setUrlParams]);

  const quartiereLabel = quartiere && quartiere !== "__all__"
    ? `Quartiere ${cleanInt(parseInt(quartiere))}`
    : null;

  const scopeLabel = selectedSection
    ? `Sezione ${cleanInt(selectedSection)}`
    : quartiereLabel;
  const scopeTotalA = selectedSection ? (aggA.get(selectedSection)?.voti ?? 0) : totalFilteredA;
  const scopeTotalB = selectedSection ? (aggB.get(selectedSection)?.voti ?? 0) : totalFilteredB;

  if (error) {
    return (
      <div className="flex h-[100dvh] w-full items-center justify-center bg-background p-6">
        <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-8 text-center shadow-md">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h2 className="text-base font-bold text-foreground">Impossibile caricare i dati</h2>
          <p className="mt-2 break-words text-xs leading-relaxed text-muted-foreground">{error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
          >
            <RotateCcw className="h-4 w-4" />
            Riprova
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex h-[100dvh] w-full overflow-hidden bg-background">
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Chiudi menu filtri"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-[2px] md:hidden"
        />
      )}

      <div
        className={`fixed bottom-0 left-0 top-0 z-[60] w-72 max-w-[85vw] shrink-0 transform shadow-xl transition-transform duration-300 ease-out md:static md:z-auto md:w-72 md:max-w-none md:translate-x-0 md:shadow-none ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <AppSidebar
          data={data}
          onDataLoad={setData}
          quartiere={quartiere}
          onQuartiereChange={updateQuartiere}
          filterA={filterA}
          onFilterAChange={updateFilterA}
          filterB={filterB}
          onFilterBChange={updateFilterB}
          comparisonMode={comparisonMode}
          onComparisonModeChange={updateComparison}
          totalA={scopeTotalA}
          totalB={scopeTotalB}
          quartiereLabel={scopeLabel}
          onClose={() => setSidebarOpen(false)}
        />
      </div>

      <main className="relative z-0 min-w-0 flex-1">
        {loading ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 p-6">
            <div className="h-10 w-10 animate-spin rounded-full border-[3px] border-primary/20 border-t-primary" />
            <div className="w-full max-w-xs space-y-2.5">
              <div className="h-3 w-1/2 animate-pulse rounded-full bg-muted" />
              <div className="h-3 w-4/5 animate-pulse rounded-full bg-muted" />
              <div className="h-3 w-2/3 animate-pulse rounded-full bg-muted" />
            </div>
            <p className="text-sm font-medium text-muted-foreground">Caricamento dei dati…</p>
          </div>
        ) : (
          <ElectionMap
            data={data}
            geoData={geoData}
            comparisonMode={comparisonMode}
            quartiere={qVal}
            selectedSezione={selectedSection}
            onSectionClick={handleSectionClick}
            aggA={aggA}
            aggB={aggB}
            maxVoti={maxVoti}
            rawDeltaMap={rawDeltaMap}
            maxAbsRaw={maxAbsRaw}
            isMobile={isMobile}
          />
        )}

      </main>

      <div className="pointer-events-none fixed inset-x-0 top-0 z-40 flex items-start justify-between gap-2 p-3 pt-[calc(0.75rem+env(safe-area-inset-top))] md:hidden">
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          aria-label="Apri menu filtri"
          className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-card/95 text-foreground shadow-md backdrop-blur transition-colors hover:bg-accent"
        >
          <Menu className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => setAsideOpen(true)}
          className="pointer-events-auto flex h-11 items-center gap-2 rounded-xl border border-border bg-card/95 px-4 text-sm font-semibold text-foreground shadow-md backdrop-blur transition-colors hover:bg-accent"
        >
          <ListOrdered className="h-4 w-4" />
          {selectedSection ? `Sez. ${cleanInt(selectedSection)}` : "Classifica"}
        </button>
      </div>

      <aside
        className={`fixed inset-x-0 bottom-0 z-[55] flex max-h-[78dvh] flex-col rounded-t-2xl border-t border-border bg-card shadow-[0_-8px_30px_rgba(15,23,42,0.15)] transition-transform duration-300 ease-out md:static md:z-auto md:h-screen md:max-h-none md:w-80 md:translate-y-0 md:rounded-none md:border-l md:border-t-0 md:shadow-none pb-[env(safe-area-inset-bottom)] md:pb-0 ${
          asideOpen ? "translate-y-0" : "translate-y-full"
        }`}
      >
        <button
          type="button"
          onClick={() => setAsideOpen(false)}
          aria-label="Chiudi pannello"
          className="flex w-full shrink-0 items-center justify-center py-3 md:hidden"
        >
          <span className="h-1.5 w-10 rounded-full bg-muted-foreground/30" />
        </button>

        <div className="max-h-[55%] min-h-0 shrink-0 overflow-y-auto">
          {selectedSection && data.length > 0 ? (
            <SectionHistoryChart
              key={selectedSection}
              data={data}
              sezione={selectedSection}
              filterA={filterA}
              filterB={filterB}
              comparisonMode={comparisonMode}
              quartiere={qVal}
              onClose={() => setSelectedSection(null)}
            />
          ) : (
            <div className="flex flex-col items-center px-6 py-10 text-center">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <MousePointerClick className="h-6 w-6" />
              </div>
              <p className="text-sm font-semibold text-foreground">Nessuna sezione selezionata</p>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                Clicca una sezione sulla mappa o nella classifica per esplorare lo storico e i candidati.
              </p>
            </div>
          )}
        </div>

        {data.length > 0 && (
          <>
            <div className="border-b border-border px-4 py-3.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-foreground">Classifica sezioni</h2>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {comparisonMode ? "Ordinate per differenza assoluta" : "Ordinate per voti"}
              </p>
            </div>
            <RankingList aggA={aggA} aggB={aggB} totalA={totalA} totalB={totalB} comparisonMode={comparisonMode} dataLength={data.length} filterA={filterA} filterB={filterB} selectedSezione={selectedSection} onSectionSelect={handleSectionClick} topCandidates={topCandidates} />
          </>
        )}
      </aside>
    </div>
  );
}

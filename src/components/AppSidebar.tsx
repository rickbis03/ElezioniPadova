import { useRef, useMemo, useState } from "react";
import { Upload, BarChart3, Download, ChevronDown, ChevronRight, AlertCircle, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import type { ElectionRow, FilterSet } from "@/types/election";
import { formatLabel, cleanInt, sortElectionTypes, normalizzaOpzione } from "@/lib/formatText";
import { exportCsv } from "@/lib/exportCsv";

interface Props {
  data: ElectionRow[];
  onDataLoad: (rows: ElectionRow[]) => void;
  quartiere: string;
  onQuartiereChange: (v: string) => void;
  filterA: FilterSet;
  onFilterAChange: (f: FilterSet) => void;
  filterB: FilterSet;
  onFilterBChange: (f: FilterSet) => void;
  comparisonMode: boolean;
  onComparisonModeChange: (v: boolean) => void;
  totalA: number;
  totalB: number;
  quartiereLabel?: string | null;
  onClose?: () => void;
}

export default function AppSidebar({
  data, onDataLoad, quartiere, onQuartiereChange,
  filterA, onFilterAChange, filterB, onFilterBChange,
  comparisonMode, onComparisonModeChange,
  totalA, totalB, quartiereLabel, onClose,
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [collapsedFiltersA, setCollapsedFiltersA] = useState(false);
  const [collapsedFiltersB, setCollapsedFiltersB] = useState(false);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.endsWith(".csv")) {
      toast.error("Formato non valido", { description: "Seleziona un file .csv" });
      return;
    }
    import("papaparse").then(({ default: Papa }) => {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete(results) {
          const requiredCols = ["SEZIONE", "Tipo Elezione", "QUARTIERE", "Opzione Votata", "Voti Totali"];
          const meta = results.meta?.fields ?? [];
          const missing = requiredCols.filter((c) => !meta.includes(c));
          if (missing.length > 0) {
            toast.error("Colonne mancanti", { description: `Mancano: ${missing.join(", ")}` });
            return;
          }
          const rows = (results.data as Record<string, string>[]).map((r) => ({
            sezione: Math.round(parseFloat(r["SEZIONE"]?.trim() ?? "0")),
            tipoElezione: r["Tipo Elezione"]?.trim() ?? "",
            quartiere: Math.round(parseFloat(r["QUARTIERE"]?.trim() ?? "0")),
            opzioneVotata: normalizzaOpzione(r["Opzione Votata"] ?? ""),
            votiTotali: Math.round(parseFloat(r["Voti Totali"]?.trim() ?? "0")),
          }));
          onDataLoad(rows);
          toast.success("Dati caricati", { description: `${rows.length.toLocaleString("it-IT")} righe importate` });
        },
      });
    });
    e.target.value = "";
  };

  const tipi = useMemo(() => sortElectionTypes([...new Set(data.map((d) => d.tipoElezione))]), [data]);
  const quartieri = useMemo(() => [...new Set(data.map((d) => d.quartiere))].sort((a, b) => a - b), [data]);

  const partitiForFilter = (tipo: string) => {
    let d = data;
    if (tipo && tipo !== "__all__") d = d.filter((r) => r.tipoElezione === tipo);
    if (quartiere && quartiere !== "__all__") d = d.filter((r) => r.quartiere === parseInt(quartiere));
    return [...new Set(d.map((r) => r.opzioneVotata))].sort();
  };

  const comparisonWarning = comparisonMode && filterA.tipoElezione && filterA.tipoElezione === filterB.tipoElezione
    ? "Seleziona elezioni diverse per A e B"
    : null;

  const renderFilterGroup = (
    label: string,
    filter: FilterSet,
    onChange: (f: FilterSet) => void,
    collapsed: boolean,
    onToggleCollapse: () => void,
  ) => {
    const partiti = partitiForFilter(filter.tipoElezione);
    return (
      <div className="space-y-3">
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-expanded={!collapsed}
          className="w-full flex items-center justify-between gap-2 rounded-lg px-2 py-2 -mx-2 hover:bg-accent transition-colors"
        >
          <div className="flex items-center gap-2 min-w-0">
            {collapsed
              ? <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
            <span className="text-xs font-bold text-primary uppercase tracking-wider truncate">{label}</span>
          </div>
          {filter.tipoElezione && (
            <span className="text-[11px] text-muted-foreground truncate max-w-[110px]">{formatLabel(filter.tipoElezione)}</span>
          )}
        </button>
        {!collapsed && (
          <div className="space-y-3 pl-1">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Tipo Elezione</label>
              <Select value={filter.tipoElezione || "__all__"} onValueChange={(v) => onChange({ ...filter, tipoElezione: v === "__all__" ? "" : v, partito: "" })}>
                <SelectTrigger className="h-10 text-sm rounded-lg"><SelectValue placeholder="Tutti" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">Tutti</SelectItem>
                  {tipi.map((t) => <SelectItem key={t} value={t}>{formatLabel(t)}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Opzione Votata</label>
              <Select value={filter.partito || "__all__"} onValueChange={(v) => onChange({ ...filter, partito: v === "__all__" ? "" : v })}>
                <SelectTrigger className="h-10 text-sm rounded-lg"><SelectValue placeholder="Tutti" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">Tutti</SelectItem>
                  {partiti.map((p) => <SelectItem key={p} value={p}>{formatLabel(p)}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <aside className="flex h-full w-full shrink-0 flex-col overflow-y-auto border-r border-border bg-card">
      <div className="border-b border-border bg-gradient-to-b from-primary/[0.04] to-transparent p-5 pt-[calc(1.25rem+env(safe-area-inset-top))] md:pt-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-base font-bold tracking-tight text-foreground">Elezioni Padova</h1>
            <p className="text-xs text-muted-foreground">Dashboard analisi elettorale</p>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Chiudi menu filtri"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground md:hidden"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>

      <div className="p-4 space-y-5 flex-1">
        <input ref={fileRef} type="file" accept=".csv" className="hidden" onChange={handleFile} />
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="h-10 flex-1 gap-2 rounded-lg text-sm shadow-sm" onClick={() => fileRef.current?.click()}>
            <Upload className="h-4 w-4" />
            Carica CSV
          </Button>
          {data.length > 0 && (
            <Button variant="outline" size="sm" className="h-10 gap-2 rounded-lg text-sm shadow-sm" onClick={() => exportCsv(data)}>
              <Download className="h-4 w-4" />
              Esporta
            </Button>
          )}
        </div>

        {data.length > 0 && (
          <>
            <div className="rounded-xl border border-border bg-muted/40 p-4 shadow-sm">
              {quartiereLabel && (
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-primary">
                  {quartiereLabel}
                </p>
              )}
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-muted-foreground">
                  Totale {comparisonMode ? "(A)" : "voti"}
                </span>
                <span className="text-2xl font-bold tabular-nums text-foreground">{totalA.toLocaleString("it-IT")}</span>
              </div>
              {comparisonMode && (
                <div className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-3">
                  <span className="text-xs font-medium text-muted-foreground">Totale (B)</span>
                  <span className="text-2xl font-bold tabular-nums text-foreground">{totalB.toLocaleString("it-IT")}</span>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Quartiere</label>
              <Select value={quartiere || "__all__"} onValueChange={onQuartiereChange}>
                <SelectTrigger className="h-10 text-sm rounded-lg"><SelectValue placeholder="Tutti" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">Tutti i Quartieri</SelectItem>
                  {quartieri.map((q) => <SelectItem key={q} value={String(q)}>Quartiere {cleanInt(q)}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-border p-3.5 shadow-sm">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground">Confronto</p>
                <p className="text-[11px] text-muted-foreground">Affianca due elezioni</p>
              </div>
              <Switch checked={comparisonMode} onCheckedChange={onComparisonModeChange} />
            </div>

            {comparisonMode && (
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Metrica confronto</label>
                <Tabs value="raw">
                  <TabsList className="grid h-10 w-full grid-cols-1 rounded-lg">
                    <TabsTrigger value="raw" className="text-sm">Differenza voti</TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
            )}

            {comparisonWarning && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs font-medium text-amber-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{comparisonWarning}</span>
              </div>
            )}

            <div className="border-t border-border pt-4 space-y-5">
              {renderFilterGroup(
                comparisonMode ? "Selezione A" : "Filtri",
                filterA, onFilterAChange,
                collapsedFiltersA, () => setCollapsedFiltersA(!collapsedFiltersA),
              )}
              {comparisonMode && renderFilterGroup(
                "Selezione B",
                filterB, onFilterBChange,
                collapsedFiltersB, () => setCollapsedFiltersB(!collapsedFiltersB),
              )}
            </div>

            <p className="text-[11px] text-muted-foreground">{data.length.toLocaleString("it-IT")} righe caricate</p>
          </>
        )}
      </div>
    </aside>
  );
}

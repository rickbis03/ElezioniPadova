export interface ElectionRow {
  sezione: number;
  tipoElezione: string;
  quartiere: number;
  opzioneVotata: string;
  votiTotali: number;
  percentuale?: number;
}

export interface FilterSet {
  tipoElezione: string;
  partito: string;
}

export interface AggregatedSection {
  voti: number;
  quartiere: number;
  opzione: string;
}

export interface TopCandidate {
  nome: string;
  voti: number;
  elezione: string;
}

export interface ElectionDataHook {
  data: ElectionRow[];
  geoData: GeoJSON.FeatureCollection | null;
  loading: boolean;
  error: string | null;
  aggA: Map<number, AggregatedSection>;
  aggB: Map<number, AggregatedSection>;
  totalA: Map<number, number>;
  totalB: Map<number, number>;
  maxVoti: number;
  rawDeltaMap: Map<number, number>;
  pctDeltaMap: Map<number, number>;
  maxAbsRaw: number;
  maxAbsPct: number;
  topCandidates: Map<number, TopCandidate>;
  filteredData: (filter: FilterSet) => ElectionRow[];
  totalFilteredA: number;
  totalFilteredB: number;
}

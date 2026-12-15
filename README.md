# Elezioni Padova — Dashboard di analisi elettorale

Dashboard interattiva per l'analisi dei risultati elettorali del **Comune di Padova**, per sezione e quartiere: mappa choropleta, classifica sezioni, timeline storica di ogni sezione e modalità confronto tra elezioni.

## Requisiti

- Node.js 20+ (testato con Node 24) e npm
- Python 3.10+ con `pandas` (solo per rigenerare i dati)

## Quickstart

```bash
npm install        # dipendenze
npm run dev        # sviluppo su http://localhost:8080
```

| Comando | Descrizione |
| --- | --- |
| `npm run dev` | server di sviluppo (porta 8080) |
| `npm run build` | build di produzione in `dist/` (base path `/ElezioniPadova/`) |
| `npm run preview` | anteprima della build |
| `npm run test` | 24 test vitest (`npm run test:watch` in watch mode) |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript strict (il build di Vite **non** fa typecheck) |
| `npm run refresh` | rigenera i dati con `data/motore.py` e ricostruisce |

## Dati

```bash
cd data && python motore.py
```

Legge i CSV sorgente in `data/` (configurati in `data/config.json`), li normalizza e scrive l'unica fonte di verità usata dall'app:

- `public/database_sezioni_chirurgico.csv` — colonne `SEZIONE, Voti Totali, Opzione Votata, Tipo Elezione, QUARTIERE, QUARTIERE_LABEL`
- `public/mappa_sezioni.geojson` — confini delle sezioni (già presente, non rigenerato dal motore)

I nomi dei candidati sono uniformati dal modulo `data/normalizza.py` secondo il registro `data/nomi_candidati.json` (alias generati dai sorgenti 2022/2025 + override per i casi ambigui): formato canonico `Cognome Nome`, `Partito Democratico`, etichette `Quartiere N`. Eccezione: le preferenze Comunali 2017, il cui sorgente contiene solo il cognome con numero (`25) PIVA` → `Piva`), restano al solo cognome per non inventare l'identità del candidato. `QUARTIERE` resta numerico per filtri/URL/mappa, `QUARTIERE_LABEL` contiene la dicitura. Test: `python data/test_normalizza.py`.

Il referendum 2026 è stato rimosso da tutti i dati.

## Stack

- **Frontend**: React 18 + TypeScript (strict) + Vite, Tailwind CSS, Leaflet/react-leaflet, Radix UI, PapaParse
- **Dati**: Python + pandas
- **Test**: Vitest + Testing Library
- **Deploy**: GitHub Pages tramite `.github/workflows/deploy.yml` (push su `main`)

## Struttura

```
data/        motore Python, CSV sorgente, config.json
public/      CSV canonico + geojson, manifest.json, sw.js, icons/
src/
  pages/Index.tsx            stato globale + URL params + layout responsive
  hooks/use-mobile.tsx       rilevamento breakpoint mobile (768px)
  hooks/useElectionData.ts   caricamento e aggregazioni
  components/                mappa, sidebar, classifica, timeline, ricerca indirizzi
  lib/                       aggregazioni pure, formattazione, export CSV, URL params
  types/election.ts          tipi condivisi
  test/                      test vitest
```

## Note

- Nessuna `.env` né API key: i tile della mappa sono OpenStreetMap pubblici.
- Stato dei filtri persistito nell'URL, quindi i link sono condivisibili.
- **Mobile/PWA**: sotto i 768px la sidebar diventa un drawer, il pannello destro un bottom sheet, la mappa occupa tutto lo schermo (zoom in basso a destra, legenda in basso a sinistra) con safe-area per notch. `manifest.json` + `sw.js` rendono l'app installabile; il service worker si registra solo in produzione e non mette in cache i tile OSM.
- **Bundle**: `vite.config.ts` separa Leaflet, Radix, React e PapaParse in chunk dedicati (`manualChunks`): nessun file JS supera più la soglia di warning di Vite.
- **Classifica**: ogni riga mostra già il candidato più votato della sezione (e i suoi voti), scelto dall'elezione con preferenze dello stesso anno del filtro corrente, altrimenti dalla più recente.
- Vedi `MEMORY.md` per la storia del progetto e il lavoro pendente.

# MEMORY — Progetto ElezioniPadova

> File di ripresa per le sessioni future. Ultimo aggiornamento: 14/12/2026.

## Cos'è
Dashboard web di analisi elettorale per il **Comune di Padova**, per sezione e quartiere.
- Dati di base: `database_sezioni_chirurgico.csv` (per sezione, senza referendum 2026).
- Mappa: `mappa_sezioni.geojson` (confini delle sezioni).
- Due mondi nello stesso progetto: motore dati Python + app React/Vite.

## Ambiente (questo PC — progetto migrato dal vecchio)
- Percorso attuale: `C:\Users\rosse\Desktop\progetti\Elezioni\ElezioniPadova` (vecchi: `C:\Users\rosse\Desktop\ElezioniPadova`, `C:\Users\Utente\Desktop\ElezioniPadova`).
- Node 24.21, npm 11.19, Python 3.14.7, pandas 3.0.6 → `motore.py` verificato compatibile con pandas 3.0.
- Git 2.56 installato, repository inizializzato su `main`, GitHub CLI 2.106 installato e autenticato come `rickbis03`. Deploy: repo pubblico `rickbis03/ElezioniPadova`, Pages con source "GitHub Actions". Identità commit: `rickbis03 <rickbis03@users.noreply.github.com>` (profilo con nome/email privati).
- Nessun `.env`/API key nel progetto; `.gitignore` copre `.env`, `__pycache__`, `dist`.

## Struttura (tutto in `C:\Users\rosse\Desktop\progetti\Elezioni\ElezioniPadova`)
- `data/` → motore Python (`motore.py`, `normalizza.py`, `nomi_candidati.json`, `genera_alias.py`, `test_normalizza.py`) + CSV sorgente + `config.json` + `database_pulito.csv`, `mappatura_sezioni.csv`.
  - `motore.py` legge i sorgenti da `data/` e scrive in `public/database_sezioni_chirurgico.csv` (unica fonte di verità).
  - `config.json` configura percorsi e file da processare (dichiarativo).
- `public/` → `database_sezioni_chirurgico.csv` (canonico, caricato all'avvio) + `mappa_sezioni.geojson` + `.nojekyll`.
- `src/` → app React:
  - `pages/Index.tsx` — stato globale con URL params. Carica CSV e geojson all'avvio.
  - `hooks/useElectionData.ts` — hook centralizzato per calcolo aggregati (importa da `aggregation.ts`).
  - `components/ElectionMap.tsx` — mappa Leaflet/choropleth con GeoJSON persistente, zoom cleanup, bounds memoizzati.
  - `components/RankingList.tsx` — classifica sezioni (riceve agg pre-calcolati come props).
  - `components/SectionHistoryChart.tsx` — pannello sezione cliccata + timeline storica con tab Lista/Preferenze.
  - `components/AppSidebar.tsx` — filtri, toggle Confronto, upload CSV con validazione, export CSV.
  - `components/ErrorBoundary.tsx` — boundary errori globali.
  - `lib/aggregation.ts` — funzioni pure testabili: `aggregateBySezione`, `aggregateTotalBySezione`, `filterData`, colori.
  - `lib/formatText.ts` — formatter/ordinamento (preserva abbreviazioni 2-3 lettere).
  - `lib/exportCsv.ts` — esportazione CSV con escaping virgolette.
  - `lib/urlParams.ts` — persistenza stato in URL (replaceState in useEffect, no side-effect in setState).
  - `types/election.ts` — `ElectionRow`, `FilterSet`, `AggregatedSection`.
- `src/test/aggregation.test.ts` — 24 test vitest.
- `.github/workflows/deploy.yml` — deploy automatico su GitHub Pages.

## Come avviare
- Dati: `cd data && python motore.py` (richiede pandas). Logging incluso, nessun input manuale.
- App: `cd ElezioniPadova && npm run dev` (risponde su http://localhost:8080).
- Build: `npm run build` (base path `/ElezioniPadova/` per GitHub Pages).
- Refresh completo: `npm run refresh` (motore + build).
- Test: `npm run test` o `npm run test:watch`.
- Lint: `npm run lint`.
- Typecheck: `npm run typecheck` (il build di Vite **non** fa typecheck → lanciarlo sempre a mano).

## Sessione 05/10/2026 — ripresa dopo migrazione PC
- **Verifica ambiente**: lint 0 errori (3 warning react-refresh benigni), 24/24 test OK, Node/npm/Python/pandas tutti presenti.
- **Motore rieseguito** con pandas 3.0.6 → output invariato per righe (7908) ma `QUARTIERE` ora scritto intero (`1` e non `1.0`) grazie a `.fillna(0).astype(int)`; il front-end usa `parseFloat` + `Math.round` quindi compatibile.
- **4 errori TypeScript sistemati** (mai visti perché il build non fa typecheck):
  - `ElectionMap.tsx`: rimossi i cast `as unknown as L.GeoJSON` (tipo class, non accettato da `L.geoJSON()`) → cast impliciti corretti;
  - `Index.tsx`: rimossi da `<ElectionMap>` i props inesistenti `filterA`, `filterB`, `totalA`, `totalB`.
- **Toggle metrica confronto aggiunto** nella sidebar (Tabs Δ voti / Δ pp) → finalmente `mapMetric` non è più solo impostabile via URL `mm`. Solo visibile in modalità Confronto.
- Aggiunto script `npm run typecheck`.
- `src/data/` (vuota) eliminata; `.gitignore` esteso a `.env*`, `__pycache__/`, `*.pyc`, `Thumbs.db`.
- Build rigenerata: ~523 KB JS (gzip ~163 KB), ~39 KB CSS.
- `MEMORY.md` e `README.md` aggiornati al percorso di questo PC.

### Fix desktop (fine sessione 05/10/2026)
- **Hover con selezione attiva**: in `ElectionMap.tsx` l'`mouseover` non applica più il bordo blu quando una sezione è già selezionata (`if (selectedRef.current !== null) return`).
- **Selezione multipla**: aggiunto `selectedRef = { sez, layer }` → selezionando una sezione diversa la precedente torna allo stile base; deselect azzera il ref.
- **Stili sempre freschi**: `getStyle(sez, selected)` è ora definito nell'effetto e passato tramite `styleRef` (prima la chiusura in `onEachFeature` catturava `aggA`/`comparisonMode` del primo render → stili obsoleti dopo cambio filtri).
- **Ricerca indirizzi rimossa**: eliminato `src/components/AddressSearch.tsx`, lo stato `searchMarker`, il marker Leaflet e il prop relativo (index.html/top-left ora libero).
- Piano Mobile: le modifiche parziali inserite per errore sono state **riportate allo stato pre-mobile** (`Index.tsx` pulito).
- Verifica: lint 0 errori, 24/24 test, typecheck OK, build 519 KB (gzip ~162 KB).

### Opacità mappa + selezione a sorgente unica (fine sessione 05/10/2026)
- **Opacità**: `fillOpacity` delle sezioni 0.85 → **0.5** (hover 0.95 → 0.7), tile OSM `opacity` 0.6 → **0.85**: ora si vedono strade/quartieri sotto le campiture.
- **Selezione con sorgente unica**: `Index` passa `selectedSezione={selectedSection}` a `ElectionMap` → la selezione è lo **stato React**, non più solo un ref locale.
  - Il loop di restyle applica `styleRef.current(sez, isSelected)` a **ogni** layer (weight + color + fill + fillColor): niente più residui di hover o vecchie selezioni arancioni.
  - **✕ del pannello ora deseleziona anche il poligono** (prima restava arancione: bug di sincronizzazione).
  - `selectedRef` resta solo come mirror della prop per la guard dell'hover e per l'immediata reazione al click; viene riallineato a ogni cambio di `selectedSezione`.
  - `selectedSezione` aggiunto alle dipendenze dell'effetto di restyle.

### Opacità + isolamento + selezione nella dashboard (fine sessione 05/10/2026)
- **Opacità campiture**: `fillOpacity` **0.3** (base), **0.5** (hover e sezione selezionata), tile OSM `opacity` **1**; stile B&N (`grayscale(100%)`) invariato.
- **Isolamento sezione**: con una selezione attiva le altre sezioni vanno a `fillOpacity: 0.08` (quasi invisibili → si vedono le strade sotto); deselezionando tornano a 0.3. Logica in `getStyle` (`ElectionMap.tsx`), quindi aggiornata dal loop di restyle.
- **Pannello destro**: `<SectionHistoryChart key={selectedSection}>` → **remount a ogni cambio sezione** (prima header/candidati/timeline restavano della sezione vecchia, perché il componente veniva ri-usato con lo stato interno); wrapper `max-h-[55%] overflow-y-auto` per renderlo scrollabile.
- **Classifica cliccabile**: `RankingList` riceve `selectedSezione` + `onSectionSelect` → ogni riga è `role="button"` con `onClick`/`Enter`/`Space` che chiama lo **stesso handler della mappa**; riga selezionata evidenziata (`bg-primary/10` + bordo `primary`) e `scrollIntoView({block:"nearest"})`.
- **Totali sidebar sulla sezione**: con selezione attiva l'etichetta diventa `Sezione N` e i totali sono `aggA/aggB.get(sez)?.voti` (voti di quella sezione per il filtro corrente); senza selezione restano `totalFilteredA/B` con `Quartiere N`.

## Miglioramenti implementati (11/09/2026)

### Fase 1 — Pulizia
- Eliminati 40+ componenti UI shadcn inutilizzati (accordion, alert, badge, calendar, card, ecc.)
- Rimossi `command.tsx`, `sidebar.tsx`, `toast.tsx`, `toaster.tsx`, `use-toast.ts`
- File morti rimossi: `App.css`, `padovaQuartieri.ts`, `NavLink.tsx`, `bun.lock`, `voti_referendum1.csv.csv`, `example.test.ts`
- Dipendenze rimaste: ~18 (da ~70). Rimosso: `@tanstack/react-query`, `next-themes`, `recharts`, `date-fns`, `cmdk`, `zod`, `react-hook-form`, `@hookform/resolvers`, `input-otp`, `react-day-picker`, `react-resizable-panels`, `vaul`, `lovable-tagger`, `class-variance-authority`
- `@types/leaflet` e `@types/papaparse` spostati in devDependencies
- `sonner.tsx` semplificato senza `next-themes`
- Funzioni inutilizzate rimosse da `aggregation.ts` (`computeRawDelta`, `computePctDelta`, `quantile`, `getColorQuantile`)

### Fase 2 — Bug critici
- **Race condition**: `AddressSearch` usa AbortController per cancellare fetch precedenti
- **Zoom leak**: controllo zoom creato una volta sola con cleanup in useEffect
- **GeoJSON persistente**: layer creato una volta, solo style aggiornato (no recreating)
- **Memo bounds**: `comuneBounds` memoizzato con useMemo
- **Bounds cleanup**: legend e zoom con cleanup nei return useEffect

### Fase 3 — Deduplicazione
- `RankingList` riceve `aggA`, `aggB`, `totalA`, `totalB` come props (non ricalcola)
- `useElectionData` importa `aggregateBySezione`, `aggregateTotalBySezione`, `filterData` da `aggregation.ts`
- `ElectionMap` importa `getColor`, `getDivergingColor` da `aggregation.ts`

### Fase 4 — Qualità
- **CSV escaping**: `exportCsv` gestisce virgolette e virgole nei valori
- **Upload validazione**: controllo estensione `.csv` e colonne richieste con toast errori
- **formatLabel**: preserva abbreviazioni 2-3 lettere maiuscole (PD, FI, LSP)
- **urlParams**: `replaceState` spostato in `useEffect` (no side-effect in setState)
- **Ranking truncation**: indicatore "Mostrate top 100 su N"
- **HMR overlay**: riabilitato in `vite.config.ts`
- **NaN quartiere**: warning in `motore.py` + fillna(0) per quartieri non trovati

### Fase 5 — TypeScript strict + React quality
- `strict: true` e `noImplicitAny: true` in `tsconfig.app.json`
- `React.StrictMode` in `main.tsx`
- ESLint: `@typescript-eslint/no-unused-vars` come warn con `argsIgnorePattern: "^_"`
- Zero errori lint, solo 3 warning benigni (react-refresh only-export-components)

### Fase 6 — Deploy GitHub Pages
- `base: "/ElezioniPadova/"` in `vite.config.ts`
- `public/.nojekyll` creato
- `.github/workflows/deploy.yml` — build + deploy automatico su push a `main`
- Print CSS migliorato (nasconde sidebar, zoom, controlli, forza colori)

## Decisioni prese
1. **Referendum 2026 rimosso** da tutti i dati (motore + output). Non deve ricomparire.
2. **Modalità Confronto** implementata:
   - Toggle "Confronto" in sidebar → due selettori Elezione Base (A) / Elezione Attuale (B).
   - Δ calcolato come **anno più recente − anno più vecchio** (non importa quale sia A o B).
   - Colori: **Blu = guadagna, Rosso = perde**; neutro grigio chiaro.
   - Metrica Δ scelta con toggle **Δ voti / Δ pp** in sidebar (visibile solo in Confronto, salvata in URL come `mm`).
3. **Mappa**: tiles OpenStreetMap (senza key), stile bianco e nero + semitrasparente, bloccata sul Comune di Padova.
4. **Timeline sezione**: tab separate "Lista" (voti totali PD per elezione) e "Preferenze" (breakdown candidati per elezione). Il tipo è derivabile dal nome: `Pref. ...` = preferenze, il resto = liste.
5. **HashRouter** usato per GitHub Pages (no server-side routing necessario).
6. **Base path**: `vite.config.ts` usa `command === "build" ? "/ElezioniPadova/" : "/"` per funzionare sia in dev che in prod. Fetch in `useElectionData.ts` usano `import.meta.env.BASE_URL`.

## Piano Mobile (Opzione A — Layout responsive + PWA)

> **Implementato il 14/12/2026** — dettagli in fondo. Quanto segue era lo stato di partenza.

### Stato di partenza su mobile (pre-implementazione)
- Layout 3 colonne fisse: sidebar `w-72` + main flex-1 + aside `w-80` → overflow nascosto, sidebar e aside irraggiungibili
- Nessuna responsive class, nessun hamburger menu, nessun drawer
- Hover events su mappa (mouseover/mouseout) non funzionano su touch
- Nessuna safe-area handling per telefoni con notch

### Piano implementativo
1. **Hamburger button + Sidebar drawer** (slide da sinistra, overlay scuro)
   - Stato: `sidebarOpen` in Index.tsx
   - Su `md:` sidebar visibile come ora, su mobile: drawer con transitions
   - Aggiungere `useMediaQuery` hook o breakpoint Tailwind `md:hidden`/`md:block`

2. **Aside destra → Bottom sheet mobile**
   - Su mobile: pannello che sale dal basso con drag handle
   - Su `lg:`: visibile come ora, su mobile: toggle con state `asideOpen`
   - RankingList e SectionHistoryChart dentro il bottom sheet

3. **Mappa full-screen su mobile**
   - Su mobile: mappa occupa 100vh, controlli sovrapposti
   - Barra `AddressSearch` rimossa (05/10/2026): l'angolo top-left è libero per l'hamburger

4. **Touch events per mappa**
   - Aggiungere gestione tap/click su poligoni (mouseover è desktop-only)
   - Leaflet gestisce già tap nativamente, ma gli handler manuali vanno adattati

5. **Safe-area CSS**
   - `env(safe-area-inset-top/bottom)` per notch e home indicator

6. **PWA layer** (dopo il responsive)
   - `manifest.json` con icona, nome, theme color
   - Service worker per cache assets
   - Installabilità su home screen

### File da modificare
- `src/pages/Index.tsx` — stati sidebarOpen/asideOpen, layout responsive
- `src/components/AppSidebar.tsx` — wrapper drawer per mobile
- `src/components/ElectionMap.tsx` — touch events, layout mobile
- `src/components/RankingList.tsx` — containment per bottom sheet
- `src/components/SectionHistoryChart.tsx` — containment per bottom sheet
- `src/index.css` — safe-area, transitions, mobile overrides
- Hook riutilizzato: `src/hooks/use-mobile.tsx` (nessun `useMediaQuery` nuovo). Nuovi: `public/manifest.json`, `public/sw.js`, `public/icons/*.png`

## Lavoro pendente (aggiornato 14/12/2026)
1. **Piano Mobile** — fatto il 14/12/2026 (drawer, bottom sheet, touch, safe-area, PWA). Vedi sezione dedicata in fondo.
2. **Git + deploy** — fatto: commit `0b304e0` su `main`, repo pubblico `rickbis03/ElezioniPadova`, Pages attivo con `build_type=workflow`. URL https://rickbis03.github.io/ElezioniPadova/ verificato HTTP 200; workflow `Deploy to GitHub Pages` completato (build 1m14s + deploy 9s). Nota: GitHub avvisa che Node 20 è deprecato e le action vengono forzate su Node 24 (warning benigno, da aggiornare in `deploy.yml` se serve).
3. Code-splitting fatto il 14/12/2026 (`manualChunks` in `vite.config.ts`): leaflet, radix, react-vendor, papaparse separati. Nessun chunk >500 KB, nessun warning. README aggiornato.

## Sessione 14/12/2026 — restyling UI/UX
- Restyling "dashboard moderna" (solo frontend, nessuna logica toccata): design token slate/indigo, DM Sans finalmente applicato, radius 12px, tipografia 11–28px, controlli 40px, icone Chevron/X con `aria-expanded`, skeleton/empty/error state, legenda e tooltip mappa con classi CSS condivise, selezione indigo.
- Verifica: lint 0 errori (3 warning react-refresh pre-esistenti), typecheck OK, 24/24 test, build OK (523 KB JS).
- Dev server locale su http://localhost:8080.

## Sessione 14/12/2026 — Piano Mobile + PWA
- `Index.tsx`: root `h-[100dvh]`; sidebar drawer (<768px) con overlay scuro e pulsante X; aside bottom sheet con drag handle e auto-apertura alla selezione; barra mobile con hamburger e toggle "Classifica/Sez. N".
- `AppSidebar.tsx`: `h-full`, `onClose`, header con safe-area top e X su mobile.
- `ElectionMap.tsx`: prop `isMobile`; zoom spostato in basso a destra e legenda in basso a sinistra su mobile; hover disabilitato quando `(hover: hover)` è falso; padding fitBounds ridotto. Tap gestito dal click Leaflet esistente.
- `index.css`: safe-area, touch target 36px per zoom, legenda compatta, tooltip max-width 200px.
- PWA: `public/manifest.json` con path relativi (funziona in dev `/` e prod `/ElezioniPadova/`), icone PNG 192/512/apple-touch generate con Pillow, `public/sw.js` (cache-first asset, network-first navigazioni, stale-while-revalidate per CSV/geojson, mai cache di tile OSM o sw.js), registrato in `main.tsx` solo se `import.meta.env.PROD`.
- Verifica: lint 0 errori (3 warning noti), typecheck OK, 24/24 test, build OK (526 KB JS, 48 KB CSS); `%BASE_URL%` correttamente sostituito in `dist/index.html`.
- **Fix z-index (stessa data)**: i pani Leaflet hanno z-index 400 e i controlli 1000; con `<main>` solo `relative` (nessun contesto di stacking) coprivano barra mobile/drawer/bottom sheet → la mappa si vedeva ma non i pulsanti. Ora `<main>` ha `z-0` e la barra flottante è sorella di main: barra `z-40`, backdrop `z-50`, bottom sheet `z-[55]`, drawer `z-[60]`. Non togliere `z-0` da main.
- **Fix select/tooltip (stessa data)**: Radix renderizza `SelectContent` e `TooltipContent` in un portal su `document.body` con `z-50` → finivano sotto il drawer (`z-[60]`), quindi la selezione del Quartiere sembrava non funzionare su mobile. Portati a `z-[80]` in `src/components/ui/select.tsx` e `tooltip.tsx`. Qualsiasi nuovo componente Radix con portal deve stare sopra `z-[60]`.

## Sessione 14/12/2026 — code-splitting
- `vite.config.ts`: `build.rollupOptions.output.manualChunks` separa `leaflet` (include react-leaflet/@react-leaflet), `@radix-ui`, React/ReactDOM/Router/scheduler in `react-vendor`, `papaparse`. Nessun catch-all `vendor`: generava un ciclo `vendor -> react-vendor -> vendor`.
- Build senza warning (>500 KB e circolari). Verificato a runtime con Chrome headless su build servita sotto `/ElezioniPadova/`: tutti gli asset 200, DOM con mappa/classifica/dati caricati.
- `public/sw.js` funziona invariato: i nuovi chunk hashed vengono cache-first al primo caricamento.

## Sessione 15/12/2026 — normalizzazione nomi e diciture
- Problema: `Opzione Votata` aveva 83 valori distinti per gli stessi candidati (2017 `NN) COGNOME`, 2022 `COGNOME_NOME`, 2020 `NOME_COGNOME`, 2025 `COGNOME   NOME`; più `PARTITO DEMOCRATICO` maiuscolo).
- `data/nomi_candidati.json`: 82 alias generati da `genera_alias.py` (2022/2025) + 8 override espliciti (nomi invertiti 2020, `02) BARZON VINANTE`). 22 cognomi del 2017 non hanno nome completo altrove → restano cognome solo normalizzato (es. `Benetazzo`).
- `data/normalizza.py`: `normalizza_opzione`, `normalizza_quartiere`, `quartiere_label`; usato da `motore.py` e da `data/test_normalizza.py` (16 asserzioni OK).
- CSV rigenerato: **7907 righe**, **70 valori distinti** (69 nomi + Partito Democratico), colonna `QUARTIERE_LABEL` aggiunta. `QUARTIERE` resta numerico: fondamentale non rompere parseInt/parseFloat in filtri, URL, mappa, export, test.
- `src/lib/aliasCandidati.ts` generato dal JSON (81 chiavi normalizzate); `formatText.ts` esporta `normalizzaOpzione` (usata per URL params e CSV uploadati) e `quartiereLabel`. UIC: badge classifica e tooltip mappa usano "Quartiere N".
- Nuovo test `src/test/formatText.test.ts`: 27/27 test totali. Build OK, index JS 113 KB.
- **Fix cache SW**: il CSV live era già pulito ma la PWA mostrava ancora i vecchi nomi con numeri: `sw.js` usava stale-while-revalidate per `.csv`/`.geojson` e serviva la copia vecchia al primo caricamento. Versione cache → `elezioni-padova-v2` e dati in network-first. Se ricompaiono vecchi valori, è sempre colpa della cache: prima sospettare il SW, non i dati.
- **Correzione 2017 (stessa data)**: l'utente ha chiarito che per `Pref. Comunali 2017` vuole il **solo cognome** (`Sez. 178 → Piva (65)`), non il nome completo preso dal 2022. 10 alias `NN) COGNOME` sono stati riportati al cognome normalizzato (`20) MICALIZZI → Micalizzi`, `02) BARZON VINANTE → Barzon Vinante`). Regola aggiunta anche a `genera_alias.py`. CSV rigenerato: 7907 righe, distinti 80 (70 + 10 cognomi 2017). Test aggiornati (30/30); verificato in Chrome con filtro 2017: Sez. 178 → `Piva (65)`.

## Sessione 15/12/2026 — candidato più votato nella classifica
- `computeTopCandidates(data, tipoElezione)` in `aggregation.ts`: per sezione restituisce `{nome, voti, elezione}` dell'elezione con preferenze dello stesso anno del filtro A (altrimenti la più recente, es. Pref. Regionali 2025). `TopCandidate` tipo condiviso in `types/election.ts`.
- `useElectionData` espone `topCandidates`; `RankingList` mostra `· Nome Cognome (voti)` al posto del solo partito, con `title` che indica l'elezione. Se non ci sono preferenze, ricade sull'opzione aggregata.
- Test: 30/30 (3 nuovi in `aggregation.test.ts`). Verificato in Chrome headless: 98 righe con pattern "· Nome Cognome (voti)". Build OK, index JS 114 KB.

## Note operative
- `node_modules` presente (build offline ok).
- pandas 3.0.6 installato globalmente (serve per `motore.py`).
- Porto 8080 a volte occupato da altro Vite → dev parte su 8081.
- Nessun `.env`/API key nel progetto.
- Build output (dopo code-splitting): index 110 KB, react-vendor 181 KB, leaflet 152 KB, radix 82 KB, papaparse 19 KB; CSS 33 KB + 15 KB Leaflet. Nessun chunk >500 KB.

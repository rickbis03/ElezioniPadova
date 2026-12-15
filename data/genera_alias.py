import re
import glob
import json
from pathlib import Path
import pandas as pd

BASE = Path(r"C:\Users\rosse\Desktop\progetti\Elezioni\ElezioniPadova")
DATA = BASE / "data"


def norm(s):
    s = re.sub(r"^\d+\)\s*", "", str(s))
    s = s.replace("_", " ")
    return re.sub(r"\s+", " ", s).strip()


def title(s):
    return " ".join(p.capitalize() for p in norm(s).split(" ") if p.isalpha())


def base(s):
    return re.sub(r"\s+", " ", norm(s)).strip().upper()


def valid(s):
    return bool(s) and all(p.replace("-", "").isalpha() for p in s.split(" "))


canonical = {}
# 2022: COGNOME_NOME nelle intestazioni
for p in glob.glob(str(DATA / "voti_preferenze_comune2022.csv*")):
    df = pd.read_csv(p, sep=None, engine="python", quoting=3, nrows=1)
    for c in df.columns:
        v = title(c)
        if valid(v) and len(v.split(" ")) >= 2:
            canonical[base(v)] = v

# 2025: COGNOME_CANDIDATO + NOME_CANDIDATO
for p in glob.glob(str(DATA / "voti_preferenze_regionali2025.csv*")):
    df = pd.read_csv(p, sep=None, engine="python", quoting=3)
    for _, r in df.iterrows():
        if "PARTITO DEMOCRATICO" not in str(r.get("NOME_LISTA", "")).upper():
            continue
        v = title(str(r.get("COGNOME_CANDIDATO", "")) + " " + str(r.get("NOME_CANDIDATO", "")))
        if valid(v) and len(v.split(" ")) >= 2:
            canonical[base(v)] = v

# 2020: nomi invertiti (Nome_Cognome) -> override espliciti
OVERRIDES = {
    "STEFANO_ARTUSO": "Artuso Stefano",
    "CECILIA_ALFIER": "Alfier Cecilia",
    "LUIGI_BISATO": "Bisato Luigi",
    "LUISA_GIULIARI": "Giuliari Luisa",
    "GIULIO_CAMPAGNARO": "Campagnaro Giulio",
    "PIERANGELA_VESENTINI": "Vesentini Pierangela",
    "SALIM_EL_MAOUED": "El Maoued Salim",
    "02) BARZON VINANTE": "Barzon Vinante Anna",
}
for v in OVERRIDES.values():
    canonical[base(v)] = v

surname_index = {}
for v in canonical.values():
    surname_index.setdefault(v.split(" ")[0].upper(), set()).add(v)
first_names = {v.split(" ")[1].upper() for v in canonical.values() if len(v.split(" ")) > 1}

final = pd.read_csv(BASE / "public/database_sezioni_chirurgico.csv", dtype=str, keep_default_na=False)
raws = sorted(final["Opzione Votata"].unique(), key=str.upper)

# Bootstrap: da eseguire solo su dati ancora non normalizzati.
# Su dati gia' canonici non sovrascrivere il registro (si perderebbero gli alias storici).
if not any("_" in r or re.match(r"^\d+\)", r) or "  " in r for r in raws):
    print("Dati gia' normalizzati: nomi_candidati.json non modificato.")
    raise SystemExit(0)

alias = {}
unresolved = []
for raw in raws:
    if raw == "PARTITO DEMOCRATICO":
        continue
    # 2017: il sorgente ha solo il cognome con numero (es. "25) PIVA").
    # Non inventare il nome completo prendendolo da altre elezioni.
    if re.match(r"^\d+\)", raw):
        alias[raw] = title(raw)
        unresolved.append((raw, alias[raw]))
        continue
    b = base(raw)
    if b in canonical:
        alias[raw] = canonical[b]
        continue
    if raw in OVERRIDES:
        alias[raw] = OVERRIDES[raw]
        continue
    toks = norm(raw).split(" ")
    resolved = None
    if len(toks) >= 2 and toks[0].upper() in first_names and toks[1].upper() in surname_index:
        cand = [c for c in surname_index[toks[1].upper()] if len(c.split(" ")) > 1 and c.split(" ")[1].upper() == toks[0].upper()]
        if len(cand) == 1:
            resolved = cand[0]
    if resolved is None and len(toks) == 1 and toks[0].upper() in surname_index:
        cand = surname_index[toks[0].upper()]
        if len(cand) == 1:
            resolved = next(iter(cand))
    if resolved is None:
        # cognome solo, senza nome completo disponibile: resta il cognome normalizzato
        resolved = title(raw)
        unresolved.append((raw, resolved))
    alias[raw] = resolved

registry = {
    "partito": "Partito Democratico",
    "canonical": sorted(set(alias.values())),
    "alias": dict(sorted(alias.items(), key=lambda x: x[0].upper())),
}
out = DATA / "nomi_candidati.json"
out.write_text(json.dumps(registry, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

print("Alias scritti:", len(alias))
print("Nomi canonici:", len(registry["canonical"]))
print("Cognomi soli (nessun nome completo trovato):", len(unresolved))
for raw, res in unresolved:
    print("  |%s| -> %s" % (raw, res))

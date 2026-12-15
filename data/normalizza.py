"""Normalizzazione centralizzata di nomi e diciture per ElezioniPadova.

La mappa degli alias e il registro dei nomi canonici vivono in
`nomi_candidati.json` (generato da `genera_alias.py` + override manuali).
Questo modulo e' usato da `motore.py` prima di scrivere il CSV canonico.
"""

import json
import os
import re

BASE = os.path.dirname(os.path.abspath(__file__))
REGISTRO_PATH = os.path.join(BASE, "nomi_candidati.json")

with open(REGISTRO_PATH, "r", encoding="utf-8") as f:
    REGISTRO = json.load(f)

ALIAS = REGISTRO["alias"]
PARTITO = REGISTRO["partito"]


def _testo(raw):
    """Testo pulito: niente prefissi numerici, underscore o spazi ripetuti."""
    s = re.sub(r"^\d+\)\s*", "", str(raw))
    s = s.replace("_", " ")
    return re.sub(r"\s+", " ", s).strip()


def _base(raw):
    return _testo(raw).upper()


def _title(raw):
    return " ".join(
        p.capitalize() for p in _testo(raw).split(" ") if p.isalpha()
    )


ALIAS_BASE = {_base(k): v for k, v in ALIAS.items()}


def normalizza_opzione(raw):
    """Porta qualsiasi variante di candidato/partito alla dicitura canonica."""
    if not raw:
        return ""
    if _base(raw) == PARTITO.upper():
        return PARTITO
    if raw in ALIAS:
        return ALIAS[raw]
    b = _base(raw)
    if b in ALIAS_BASE:
        return ALIAS_BASE[b]
    # Valore non registrato (es. CSV caricato dall'utente): pulizia generica
    return _title(raw)


def normalizza_quartiere(raw):
    """Quartiere come intero, compatibile con la logica numerica dell'app."""
    try:
        return int(float(str(raw).strip()))
    except (TypeError, ValueError):
        return 0


def quartiere_label(quartiere):
    """Dicitura uniforme usata nelle etichette e nei dati."""
    return "Quartiere %d" % normalizza_quartiere(quartiere)

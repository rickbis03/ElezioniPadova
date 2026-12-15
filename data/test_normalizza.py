"""Test rapido della normalizzazione: python data/test_normalizza.py"""

from normalizza import normalizza_opzione, normalizza_quartiere, quartiere_label

CASI = {
    "PARTITO DEMOCRATICO": "Partito Democratico",
    "BEAN_PIETRO": "Bean Pietro",
    "PIETRO_BEAN": "Bean Pietro",
    "MICALIZZI_ANDREA": "Micalizzi Andrea",
    "20) MICALIZZI": "Micalizzi",
    "25) PIVA": "Piva",
    "MICALIZZI                                                                                            ANDREA                                            ": "Micalizzi Andrea",
    "08) BRESSA": "Bressa",
    "BRESSA_ANTONIO": "Bressa Antonio",
    "STEFANO_ARTUSO": "Artuso Stefano",
    "02) BARZON VINANTE": "Barzon Vinante",
    "ANDREELLA_ELVIRA_DETTA_ETTA": "Andreella Elvira Detta Etta",
    "SALIM_EL_MAOUED": "El Maoued Salim",
    "03) BENETAZZO": "Benetazzo",
}

for raw, atteso in CASI.items():
    ottenuto = normalizza_opzione(raw)
    assert ottenuto == atteso, f"{raw!r}: atteso {atteso!r}, ottenuto {ottenuto!r}"

assert normalizza_quartiere("1.0") == 1
assert quartiere_label(4) == "Quartiere 4"
assert normalizza_opzione("UNKNOWN_OPZIONE") == "Unknown Opzione"

print(f"OK: {len(CASI) + 3} asserzioni superate")

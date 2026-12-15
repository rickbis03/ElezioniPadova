import pandas as pd
import os
import json
import logging

import normalizza

logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")
logger = logging.getLogger("motore")

BASE = os.path.dirname(os.path.abspath(__file__))
CONFIG_PATH = os.path.join(BASE, "config.json")

with open(CONFIG_PATH, "r", encoding="utf-8") as f:
    CONFIG = json.load(f)

OUTPUT = os.path.join(BASE, CONFIG["output"])
COLONNE_DA_IGNORARE = set(CONFIG["colonne_da_ignorare"])

logger.info("Avvio MOTORE SEZIONI V6.0...")

tutti_i_dati = []
righe_scartate = 0
righe_totali = 0


def pulisci_sezioni(df_da_pulire):
    global righe_scartate
    before = len(df_da_pulire)
    df_da_pulire = df_da_pulire.copy()
    df_da_pulire['SEZIONE'] = pd.to_numeric(df_da_pulire['SEZIONE'], errors='coerce')
    df_da_pulire = df_da_pulire.dropna(subset=['SEZIONE'])
    dropped = before - len(df_da_pulire)
    righe_scartate += dropped
    df_da_pulire['SEZIONE'] = df_da_pulire['SEZIONE'].astype(int)
    return df_da_pulire


file_base = os.path.join(BASE, "voti_comunali.csv")
if not os.path.exists(file_base) and os.path.exists(file_base + ".csv"):
    file_base += ".csv"

try:
    df_base = pd.read_csv(file_base, sep=None, engine='python', quoting=3)
    df_base.columns = df_base.columns.str.strip().str.upper().str.replace('"', '')
    mappa_df = df_base[['QUARTIERE', 'SEZIONE']].copy()
    mappa_df = pulisci_sezioni(mappa_df).drop_duplicates()
    logger.info("Dizionario Mappatura Quartieri pronto (%d sezioni).", len(mappa_df))
except Exception as e:
    logger.error("Errore fatale mappatura: %s", e)
    exit(1)

for file_name, info in CONFIG["files"].items():
    actual_name = os.path.join(BASE, file_name)
    if not os.path.exists(actual_name) and os.path.exists(actual_name + ".csv"):
        actual_name += ".csv"
    if not os.path.exists(actual_name):
        logger.warning("File non trovato, salto: %s", file_name)
        continue

    try:
        df = pd.read_csv(actual_name, sep=None, engine='python', quoting=3)
        df.columns = df.columns.str.strip().str.upper().str.replace('"', '')
        if 'NUMERO_SEZIONE' in df.columns:
            df.rename(columns={'NUMERO_SEZIONE': 'SEZIONE'}, inplace=True)

        df = pulisci_sezioni(df)
        righe_totali += len(df)

        if info['tipo'] == "liste":
            if 'PARTITO DEMOCRATICO' in df.columns:
                temp = df[['SEZIONE', 'PARTITO DEMOCRATICO']].copy()
                temp.rename(columns={'PARTITO DEMOCRATICO': 'Voti Totali'}, inplace=True)
                temp['Opzione Votata'] = normalizza.normalizza_opzione('PARTITO DEMOCRATICO')
                temp['Tipo Elezione'] = info['elezione']
                tutti_i_dati.append(temp)
                logger.info("  [OK] %s (%d righe)", file_name, len(temp))

        elif info['tipo'] == "referendum":
            db_ref = pd.melt(df, id_vars=['SEZIONE'], value_vars=['VOTI_SI', 'VOTI_NO'],
                             var_name='Opzione Votata', value_name='Voti Totali')
            db_ref['Opzione Votata'] = db_ref['Opzione Votata'].map(normalizza.normalizza_opzione)
            db_ref['Tipo Elezione'] = info['elezione']
            tutti_i_dati.append(db_ref)
            logger.info("  [OK] %s (%d righe)", file_name, len(db_ref))

        elif info['tipo'] == "preferenze":
            if 'NOME_LISTA' in df.columns:
                df_pd = df[df['NOME_LISTA'].str.contains('PARTITO DEMOCRATICO', na=False, case=False)].copy()
                df_pd['Opzione Votata'] = (
                    df_pd['COGNOME_CANDIDATO'].astype(str) + " " + df_pd['NOME_CANDIDATO'].astype(str)
                ).map(normalizza.normalizza_opzione)
                temp = df_pd[['SEZIONE', 'Opzione Votata', 'VOTI']].rename(columns={'VOTI': 'Voti Totali'})
                temp['Tipo Elezione'] = info['elezione']
                tutti_i_dati.append(temp)
                logger.info("  [OK] %s (%d righe)", file_name, len(temp))
            else:
                candidati = [c for c in df.columns if c not in COLONNE_DA_IGNORARE and "TOTALE" not in c]
                db_pref = pd.melt(df, id_vars=['SEZIONE'], value_vars=candidati,
                                  var_name='Opzione Votata', value_name='Voti Totali')
                db_pref['Opzione Votata'] = db_pref['Opzione Votata'].map(normalizza.normalizza_opzione)
                db_pref['Tipo Elezione'] = info['elezione']
                tutti_i_dati.append(db_pref)
                logger.info("  [OK] %s (%d righe)", file_name, len(db_pref))

    except Exception as e:
        logger.error("Errore su %s: %s", file_name, e)

if tutti_i_dati:
    df_finale = pd.concat(tutti_i_dati, ignore_index=True)
    df_finale = pd.merge(df_finale, mappa_df, on='SEZIONE', how='left')
    df_finale['Voti Totali'] = pd.to_numeric(df_finale['Voti Totali'], errors='coerce').fillna(0)
    df_finale = df_finale[df_finale['Voti Totali'] > 0]

    nan_quartiere = df_finale['QUARTIERE'].isna().sum()
    if nan_quartiere > 0:
        logger.warning("Righe con QUARTIERE NaN dopo merge: %d (sezioni non trovate nella mappatura)", nan_quartiere)
    df_finale['QUARTIERE'] = df_finale['QUARTIERE'].fillna(0).astype(int)
    df_finale['QUARTIERE_LABEL'] = df_finale['QUARTIERE'].map(normalizza.quartiere_label)

    righe_dopo_filtro = len(df_finale)

    df_finale.to_csv(OUTPUT, index=False)
    logger.info("=== COMPLETATO ===")
    logger.info("Output: %s (%d righe)", OUTPUT, righe_dopo_filtro)
    logger.info("Righe scartate (totali/tot): %d", righe_scartate)
else:
    logger.error("Nessun dato processato.")
    exit(1)

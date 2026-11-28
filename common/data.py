"""טעינת הנתונים המשותפת לכל העמודים. הקובץ נטען פעם אחת ונשמר במטמון."""
from pathlib import Path

import pandas as pd
import streamlit as st

DATA_PATH = Path(__file__).resolve().parent.parent / "data" / "olim_final.csv.gz"

CATEGORICAL_COLS = ["gender", "erez_moza", "subcont", "yeshuv_klita", "machoz", "mikzoa"]
CLUSTER_COLS = ["socio_cluster", "peri_cluster"]


@st.cache_data(show_spinner="טוען נתונים...")
def load_olim() -> pd.DataFrame:
    """מחזיר טבלה שבה כל שורה היא עולה אחד (2015-2025).

    socio_cluster ו-peri_cluster הם מספרים שלמים 1-10, ו-NA כשהיישוב לא הותאם למדד.
    """
    df = pd.read_csv(DATA_PATH, encoding="utf-8-sig")
    for col in CLUSTER_COLS:
        df[col] = df[col].astype("Int64")
    for col in CATEGORICAL_COLS:
        df[col] = df[col].astype("category")
    return df

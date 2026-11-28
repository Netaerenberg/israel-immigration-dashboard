"""שאלת משנה 4: חיזוי.
אחראיות: תהל ולינוי. העבודה בקובץ הזה בלבד (פונקציות עזר שלכן, כתבו כאן למטה)."""
import streamlit as st

from common.data import load_olim
from common.filters import sidebar_filters

QUESTION = "חיזוי"  # TODO (תהל ולינוי): לנסח את שאלת החיזוי המדויקת

df = sidebar_filters(load_olim(), key_prefix="q4")

st.title("חיזוי")
st.markdown(f"**שאלה:** {QUESTION}")

# TODO (תהל ולינוי): להוסיף את ויזואליזציית החיזוי.
st.info("העמוד בבנייה.")
st.caption(f"בסינון הנוכחי: {len(df):,} עולים")

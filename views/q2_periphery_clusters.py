"""שאלת משנה 2: מיקום יישובי הקליטה על הציר שבין המרכז לפריפריה לפי ארץ מוצא.
אחראית: מאי. העבודה בקובץ הזה בלבד (פונקציות עזר שלך, כתבי כאן למטה)."""
import streamlit as st

from common.data import load_olim
from common.filters import sidebar_filters

QUESTION = ("לאילו אשכולות פריפריאליות שייכים יישובי הקליטה של עולים מארצות מוצא שונות, "
            "ביחס להתפלגות כלל האוכלוסייה?")

df = sidebar_filters(load_olim(), key_prefix="q2")

st.title("מרכז ופריפריה: היכן נקלטים העולים")
st.markdown(f"**שאלה:** {QUESTION}")

# TODO (מאי): להחליף את תיבת הטקסט בוויזואליזציה של שאלה 2.
st.info("כאן יהיה תרשים מספר 2")

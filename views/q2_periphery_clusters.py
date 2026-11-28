"""שאלת משנה 2: מיקום יישובי הקליטה על הציר שבין המרכז לפריפריה לפי ארץ מוצא.
אחראית: מאי. העבודה בקובץ הזה בלבד (פונקציות עזר שלך, כתבי כאן למטה)."""
import plotly.express as px
import streamlit as st

from common.constants import COLUMN_LABELS
from common.data import load_olim
from common.filters import sidebar_filters

QUESTION = ("לאילו אשכולות פריפריאליות שייכים יישובי הקליטה של עולים מארצות מוצא שונות, "
            "ביחס להתפלגות כלל האוכלוסייה?")

df = sidebar_filters(load_olim(), key_prefix="q2")

st.title("מרכז ופריפריה: היכן נקלטים העולים")
st.markdown(f"**שאלה:** {QUESTION}")

# TODO (מאי): להחליף את התרשים הזמני בוויזואליזציה של שאלה 2.
# placeholder: התפלגות העולים בין אשכולות הפריפריאליות
dist = df["peri_cluster"].value_counts(normalize=True).sort_index().reset_index()
dist.columns = ["peri_cluster", "share"]
fig = px.bar(dist, x="peri_cluster", y="share", labels={
    "peri_cluster": COLUMN_LABELS["peri_cluster"], "share": "שיעור העולים"})
st.plotly_chart(fig, width="stretch")

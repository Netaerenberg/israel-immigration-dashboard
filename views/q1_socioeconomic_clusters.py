"""שאלת משנה 1: רמה חברתית-כלכלית של יישובי הקליטה לפי ארץ מוצא.
אחראיות: תהל ולינוי. העבודה בקובץ הזה בלבד (פונקציות עזר שלכן, כתבו כאן למטה)."""
import plotly.express as px
import streamlit as st

from common.constants import COLUMN_LABELS
from common.data import load_olim
from common.filters import sidebar_filters

QUESTION = ("לאילו אשכולות חברתיים-כלכליים שייכים יישובי הקליטה של עולים מארצות מוצא שונות, "
            "ביחס להתפלגות כלל האוכלוסייה בין האשכולות?")

df = sidebar_filters(load_olim(), key_prefix="q1")

st.title("רמה חברתית-כלכלית של יישובי הקליטה")
st.markdown(f"**שאלה:** {QUESTION}")

# TODO (תהל ולינוי): להחליף את התרשים הזמני בוויזואליזציה של שאלה 1.
# placeholder: התפלגות העולים בין האשכולות החברתיים-כלכליים
dist = df["socio_cluster"].value_counts(normalize=True).sort_index().reset_index()
dist.columns = ["socio_cluster", "share"]
fig = px.bar(dist, x="socio_cluster", y="share", labels={
    "socio_cluster": COLUMN_LABELS["socio_cluster"], "share": "שיעור העולים"})
st.plotly_chart(fig, width="stretch")

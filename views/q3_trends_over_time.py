"""שאלת משנה 3: שינויים בהיקף העלייה והרכב העולים לאורך זמן, סביב אירועים עולמיים.
אחראית: נטע. העבודה בקובץ הזה בלבד (פונקציות עזר שלך, כתבי כאן למטה)."""
import plotly.express as px
import streamlit as st

from common.constants import COLUMN_LABELS
from common.data import load_olim
from common.filters import sidebar_filters

QUESTION = ("כיצד השתנה היקף העלייה מכל ארץ מוצא בשנים 2015-2025, ומה השתנה בהרכב העולים "
            "ובדפוסי הקליטה סביב אירועים עולמיים מרכזיים?")

df = sidebar_filters(load_olim(), key_prefix="q3")

st.title("שינויים בעלייה לאורך זמן")
st.markdown(f"**שאלה:** {QUESTION}")

# TODO (נטע): להחליף את התרשים הזמני בוויזואליזציה של שאלה 3.
# רשימת האירועים נמצאת ב-common/constants.py (EVENTS).
# placeholder: מספר העולים בכל שנה מחמש ארצות המוצא הנפוצות
top = df["erez_moza"].value_counts().head(5).index
yearly = (df[df["erez_moza"].isin(top)]
          .groupby(["year_aliya", "erez_moza"], observed=True).size().reset_index(name="olim"))
fig = px.line(yearly, x="year_aliya", y="olim", color="erez_moza", markers=True, labels={
    "year_aliya": COLUMN_LABELS["year_aliya"], "olim": "מספר עולים", "erez_moza": COLUMN_LABELS["erez_moza"]})
st.plotly_chart(fig, width="stretch")

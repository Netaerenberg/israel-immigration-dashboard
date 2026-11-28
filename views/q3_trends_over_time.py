"""שאלת משנה 3: שינויים בהיקף העלייה והרכב העולים לאורך זמן, סביב אירועים עולמיים.
אחראית: נטע. העבודה בקובץ הזה בלבד (פונקציות עזר שלך, כתבי כאן למטה)."""
import streamlit as st

from common.data import load_olim
from common.filters import sidebar_filters

QUESTION = ("כיצד השתנה היקף העלייה מכל ארץ מוצא בשנים 2015-2025, ומה השתנה בהרכב העולים "
            "ובדפוסי הקליטה סביב אירועים עולמיים מרכזיים?")

df = sidebar_filters(load_olim(), key_prefix="q3")

st.title("שינויים בעלייה לאורך זמן")
st.markdown(f"**שאלה:** {QUESTION}")

# TODO (נטע): להחליף את תיבת הטקסט בוויזואליזציה של שאלה 3.
st.info("כאן יהיה תרשים מספר 3")

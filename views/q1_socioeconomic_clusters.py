"""שאלת משנה 1: רמה חברתית-כלכלית של יישובי הקליטה לפי ארץ מוצא.
אחראיות: תהל ולינוי. העבודה בקובץ הזה בלבד (פונקציות עזר שלכן, כתבו כאן למטה)."""
import streamlit as st

from common.data import load_olim
from common.filters import sidebar_filters

QUESTION = ("לאילו אשכולות חברתיים-כלכליים שייכים יישובי הקליטה של עולים מארצות מוצא שונות, "
            "ביחס להתפלגות כלל האוכלוסייה בין האשכולות?")

df = sidebar_filters(load_olim(), key_prefix="q1")

st.title("רמה חברתית-כלכלית של יישובי הקליטה")
st.markdown(f"**שאלה:** {QUESTION}")

# TODO (תהל ולינוי): להחליף את תיבת הטקסט בוויזואליזציה של שאלה 1.
st.info("כאן יהיה תרשים מספר 1")

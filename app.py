"""נקודת הכניסה של הדאשבורד "מאין ולאן: העלייה לישראל 2015-2025".

הקובץ הזה רק מחבר בין העמודים. כל אחת עובדת בקובץ העמוד שלה בתיקיית views/
ולא צריכה לגעת כאן. הרצה מקומית:  streamlit run app.py
"""
import streamlit as st

from common.style import apply_rtl_style
from common.theme import apply_theme

st.set_page_config(page_title="מאין ולאן: העלייה לישראל 2015-2025", page_icon="🛬", layout="wide")
apply_rtl_style()
apply_theme()

pages = [
    st.Page("views/home.py", title="עמוד פתיחה", icon="🏠", default=True),
    st.Page("views/q1_socioeconomic_clusters.py", title="1. רמה חברתית-כלכלית", icon="📊"),
    st.Page("views/q2_periphery_clusters.py", title="2. מרכז ופריפריה", icon="🗺️"),
    st.Page("views/q3_trends_over_time.py", title="3. שינויים לאורך זמן", icon="📈"),
    st.Page("views/q4_prediction.py", title="4. חיזוי", icon="🔮"),
]

st.navigation(pages).run()

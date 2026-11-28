"""עיצוב משותף: כיוון ימין-לשמאל, טיפוגרפיה ורווחים לכל הדאשבורד."""
import streamlit as st

_CSS = """
<style>
/* ימין-לשמאל */
.stApp, [data-testid="stSidebar"], .stMarkdown, .stAlert { direction: rtl; text-align: right; }
[data-testid="stMetricValue"], [data-testid="stMetricLabel"] { direction: rtl; text-align: right; }
.js-plotly-plot { direction: ltr; }

/* טיפוגרפיה: גופן אחיד, היררכיית כותרות ברורה */
html, body, .stApp, .stMarkdown, button, input, select, textarea {
    font-family: Arial, Heebo, sans-serif;
}
h1 { font-size: 2rem; font-weight: 700; color: #1F2933; margin-bottom: 0.25rem; }
h2 { font-size: 1.45rem; font-weight: 700; color: #1F2933; }
h3 { font-size: 1.15rem; font-weight: 600; color: #323F4B; }

/* רקע לבן אחיד, כדי שתפיסת הבהירות של הצבעים לא תושפע מהסביבה (Relative luminance) */
.stApp { background-color: #FFFFFF; }
[data-testid="stSidebar"] { background-color: #F3F5F7; }
.block-container { padding-top: 2rem; max-width: 1200px; }

/* טקסט הסבר מתחת לתרשים */
.chart-note { font-size: 0.9rem; color: #52606D; margin-top: -0.5rem; }
</style>
"""


def apply_rtl_style() -> None:
    st.markdown(_CSS, unsafe_allow_html=True)

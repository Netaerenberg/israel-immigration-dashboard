"""עיצוב משותף: כיוון ימין-לשמאל לכל הדאשבורד."""
import streamlit as st

_RTL_CSS = """
<style>
.stApp, [data-testid="stSidebar"], .stMarkdown, .stAlert { direction: rtl; text-align: right; }
[data-testid="stMetricValue"], [data-testid="stMetricLabel"] { direction: rtl; text-align: right; }
.js-plotly-plot { direction: ltr; }
</style>
"""


def apply_rtl_style() -> None:
    st.markdown(_RTL_CSS, unsafe_allow_html=True)

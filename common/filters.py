"""מסנני סרגל צד משותפים (שנים, מין, גיל). כל עמוד קורא להם עם key_prefix משלו,
כדי שבחירות בעמוד אחד לא ישפיעו על עמוד אחר."""
import pandas as pd
import streamlit as st


def sidebar_filters(df: pd.DataFrame, key_prefix: str) -> pd.DataFrame:
    """מציג מסנני שנה, מין וגיל בסרגל הצד ומחזיר את הטבלה המסוננת."""
    with st.sidebar:
        st.subheader("סינון")
        y_min, y_max = int(df["year_aliya"].min()), int(df["year_aliya"].max())
        years = st.slider("שנות עלייה", y_min, y_max, (y_min, y_max), key=f"{key_prefix}_years")
        genders = st.multiselect(
            "מין", sorted(df["gender"].dropna().unique()),
            default=sorted(df["gender"].dropna().unique()), key=f"{key_prefix}_gender")
        ages = st.slider("גיל בעת העלייה", int(df["age"].min()), int(df["age"].max()),
                         (int(df["age"].min()), int(df["age"].max())), key=f"{key_prefix}_age")

    mask = (df["year_aliya"].between(*years)
            & df["gender"].isin(genders)
            & df["age"].between(*ages))
    return df[mask]

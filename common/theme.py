"""עיצוב גרפי אחיד לכל התרשימים בדאשבורד (Plotly).

העיצוב נגזר מהחומר שנלמד בקורס (נושא 4: Marks and Channels). ההסבר המלא נמצא
ב-docs/DESIGN_GUIDE.md. הכלל החשוב ביותר: מציגים תרשים עם show_chart(fig) ולא עם
st.plotly_chart(fig), כי ברירת המחדל של Streamlit דורסת את הצבעים שלנו.

שימוש טיפוסי:
    from common.theme import (CATEGORICAL, SEQUENTIAL, DIVERGING, style_figure,
                              show_chart, top_n_with_other)
    fig = px.bar(...)
    fig = style_figure(fig, title="...", x_title="...", y_title="...")
    show_chart(fig)
"""
import pandas as pd
import plotly.graph_objects as go
import plotly.io as pio
import streamlit as st

from common.constants import EVENTS

# ---------------------------------------------------------------------------
# צבעים
# ---------------------------------------------------------------------------

# ערוץ זהות (Identity) לנתונים קטגוריים ללא סדר, כמו ארץ מוצא ואזור מוצא.
# פלטה של Okabe-Ito, בטוחה לעיוורון צבעים. שבעה גוונים בלבד, כי מעבר לכך הגוונים
# כבר לא ניתנים להבחנה (Discriminability). ערכים נוספים מקבצים ל"אחר".
CATEGORICAL = [
    "#0072B2",  # כחול
    "#E69F00",  # כתום
    "#009E73",  # ירוק
    "#CC79A7",  # סגול-ורוד
    "#56B4E9",  # תכלת
    "#D55E00",  # אדום-כתום
    "#7F7F7F",  # אפור כהה
]
OTHER_COLOR = "#C9CED3"  # הקטגוריה "אחר" וכל מה שנמצא ברקע

# ערוץ גודל (Magnitude, בהירות) לנתונים סדורים, כמו אשכולות 1-10. גוון אחד, בהירות עולה.
SEQUENTIAL = [
    "#EAF2FA", "#D3E3F3", "#B9D2EA", "#9BBFE0", "#7CAAD4",
    "#5D94C6", "#437BB3", "#2D629C", "#1B4A82", "#0B3363",
]

# סולם מתפצל להשוואה לנקודת ייחוס: שיעור בקרב העולים חלקי שיעור באוכלוסייה.
# מרכז אפור-בהיר = ערך הייחוס, כתום = נמוך מהצפוי, כחול = גבוה מהצפוי.
DIVERGING = [
    "#B25400", "#E08A2E", "#F5C99B", "#F2F2F2", "#B7D0E8", "#5D94C6", "#1B4A82",
]

HIGHLIGHT = "#D55E00"  # הדגשה: ערוץ גוון בודד על רקע אפור (Popout)
MUTED = "#C9CED3"      # כל מה שלא מודגש
TEXT = "#1F2933"
GRID = "#E4E7EB"
FONT = "Arial, Heebo, sans-serif"

TEMPLATE_NAME = "immigration"

_template = go.layout.Template()
_template.layout = go.Layout(
    font=dict(family=FONT, size=14, color=TEXT),
    paper_bgcolor="white",
    plot_bgcolor="white",
    colorway=CATEGORICAL,
    title=dict(font=dict(size=18), x=1, xanchor="right"),
    xaxis=dict(showgrid=False, zeroline=False, linecolor="#9AA5B1", ticks="outside",
               tickcolor="#9AA5B1", title=dict(standoff=10), automargin=True),
    yaxis=dict(showgrid=True, gridcolor=GRID, gridwidth=1, zeroline=False,
               linecolor="rgba(0,0,0,0)", ticks="", title=dict(standoff=10), automargin=True),
    # המקרא מתחת לתרשים, כדי שלא יתחרה בכותרת ובסימוני האירועים שבחלק העליון
    legend=dict(orientation="h", yanchor="top", y=-0.22, xanchor="right", x=1,
                title=dict(side="left")),
    margin=dict(l=60, r=30, t=80, b=110),
    hoverlabel=dict(font=dict(family=FONT, size=13), align="right"),
    colorscale=dict(sequential=[[i / (len(SEQUENTIAL) - 1), c] for i, c in enumerate(SEQUENTIAL)]),
)
pio.templates[TEMPLATE_NAME] = _template


def apply_theme() -> None:
    """קובע את התבנית כברירת מחדל לכל תרשימי Plotly. נקרא פעם אחת מ-app.py."""
    pio.templates.default = TEMPLATE_NAME


# ---------------------------------------------------------------------------
# פונקציות עזר
# ---------------------------------------------------------------------------

def style_figure(fig: go.Figure, *, title: str | None = None, x_title: str | None = None,
                 y_title: str | None = None, legend_title: str | None = None,
                 height: int = 440) -> go.Figure:
    """מחיל את העיצוב המשותף ומוודא כותרת, כותרות צירים ומקרא.

    כל תרשים חייב כותרת וכותרות צירים (הקריטריון 'האם הצירים והמקרא ברורים'),
    ולכן אותן מעבירים כאן במפורש.
    """
    fig.update_layout(template=TEMPLATE_NAME, height=height)
    if title is not None:
        fig.update_layout(title_text=title)
    if x_title is not None:
        fig.update_xaxes(title_text=x_title)
    if y_title is not None:
        fig.update_yaxes(title_text=y_title)
    if legend_title is not None:
        fig.update_layout(legend_title_text=legend_title)
    return fig


def show_chart(fig: go.Figure) -> None:
    """מציג תרשים Plotly בלי שהעיצוב של Streamlit ידרוס את הצבעים שלנו."""
    st.plotly_chart(fig, theme=None, width="stretch",
                    config={"displaylogo": False, "modeBarButtonsToRemove": ["lasso2d", "select2d"]})


def top_n_with_other(df: pd.DataFrame, col: str, n: int = 7, other_label: str = "אחר") -> pd.DataFrame:
    """משאיר את n הקטגוריות השכיחות ביותר בעמודה ומקבץ את השאר ל'אחר'.

    יש 154 ארצות מוצא, ולא ניתן להבחין בין כל כך הרבה גוונים. מחזיר עותק, וסדר
    הקטגוריות הוא מהשכיחה לנדירה ו'אחר' אחרון.
    """
    top = df[col].value_counts().head(n).index.tolist()
    out = df.copy()
    out[col] = out[col].astype(object).where(out[col].isin(top), other_label)
    out[col] = pd.Categorical(out[col], categories=top + [other_label], ordered=True)
    return out


def color_map_for(categories: list[str], other_label: str = "אחר") -> dict[str, str]:
    """ממפה קטגוריות לצבעי CATEGORICAL, ו'אחר' לאפור. מעבירים ל-color_discrete_map."""
    mapping, i = {}, 0
    for cat in categories:
        if cat == other_label:
            mapping[cat] = OTHER_COLOR
        else:
            mapping[cat] = CATEGORICAL[i % len(CATEGORICAL)]
            i += 1
    return mapping


def add_event_markers(fig: go.Figure, events: dict[str, tuple[int, int]] | None = None) -> go.Figure:
    """מוסיף קווים אנכיים מקווקווים לאירועים עולמיים על ציר X של שנים (מספרי).

    המיקום הוא שנה + חלק יחסי מהשנה לפי החודש. הקו אפור כדי לא להתחרות בנתונים.
    """
    for label, (year, month) in (events or EVENTS).items():
        x = year + (month - 1) / 12
        fig.add_vline(x=x, line_dash="dash", line_color="#7B8794", line_width=1,
                      annotation_text=label, annotation_position="top",
                      annotation_font=dict(size=11, color="#52606D"))
    return fig

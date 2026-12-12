"""התפלגות כלל האוכלוסייה בין אשכולות הפריפריאליות (בסיס ההשוואה לשאלה 2).

סוכמה האוכלוסייה של כל היישובים בכל אשכול, מלוח היישובים של מדד הפריפריאליות
של הלמ"ס לשנת 2015 (לוח 2) ולשנת 2020 (לוח 2, פרסום 24_22_420).
הנתיבים מקומיים ונשמרו לתיעוד בלבד, כמו בשאר הסקריפטים בתיקייה.
פלט: data/peri_population.csv
"""
import pandas as pd

TABLES = {2015: "tab02.xls", 2020: "24_22_420t2.xlsx"}
POP_COL, CODE_COL, CLUSTER_COL, FIRST_ROW = 7, 3, 15, 7


def population_by_cluster(path: str) -> pd.Series:
    df = pd.read_excel(path, header=None)
    df = df[pd.to_numeric(df[CODE_COL], errors="coerce").notna() & (df.index >= FIRST_ROW)]
    return df.groupby(df[CLUSTER_COL].astype(int))[POP_COL].sum()


out = pd.DataFrame({f"pop_{y}": population_by_cluster(p) for y, p in TABLES.items()})
for y in TABLES:
    out[f"share_{y}"] = (out[f"pop_{y}"] / out[f"pop_{y}"].sum()).round(6)
out.index.name = "peri_cluster"
out.to_csv("data/peri_population.csv", encoding="utf-8-sig")

# אותם נתונים כ-JSON לאתר (public/data/peri_population.json): לכל שנת מדד, שיעור
# האוכלוסייה בכל אשכול 1-10, לפי הסדר.
import json  # noqa: E402

shares = {str(y): [float(out.loc[k, f"share_{y}"]) for k in range(1, 11)] for y in (2015, 2020)}
with open("public/data/peri_population.json", "w", encoding="utf-8") as f:
    json.dump(shares, f)

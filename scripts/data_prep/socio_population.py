"""התפלגות כלל האוכלוסייה בין האשכולות החברתיים-כלכליים (בסיס ההשוואה לשאלה 1).

מספר התושבים בכל אשכול נלקח מלוח 3 בפרסומי המדד החברתי-כלכלי של הרשויות המקומיות
של הלמ"ס לשנים 2015, 2017, 2019 ו-2021 ("גודל האוכלוסייה וממוצעי המשתנים... לפי אשכול").
השיעור מחושב מסכום עשרת האשכולות (ב-2015 הסכום גבוה ב-0.16% מהערך הכלל-ארצי שבלוח).
הנתיבים מקומיים ונשמרו לתיעוד בלבד, כמו בשאר הסקריפטים בתיקייה.
פלט: data/socio_population.csv ו-public/data/socio_population.json
"""
import json

import pandas as pd

TABLES = {
    2015: "socio2015_population_by_cluster.xlsx",
    2017: "socio2017_population_by_cluster.xls",
    2019: "socio2019_population_by_cluster.xlsx",
    2021: "socio2021_population_by_cluster.xlsx",
}
CLUSTER_COL, POP_COL, FIRST_ROW = 0, 3, 12  # עמודת האשכול, עמודת האוכלוסייה, שורת אשכול 1


def population_by_cluster(path: str) -> pd.Series:
    df = pd.read_excel(path, header=None).iloc[FIRST_ROW:FIRST_ROW + 10]
    s = df.set_index(df[CLUSTER_COL].astype(int))[POP_COL].astype(float)
    assert list(s.index) == list(range(1, 11)), path
    return s


out = pd.DataFrame({f"pop_{y}": population_by_cluster(p).round().astype(int) for y, p in TABLES.items()})
for y in TABLES:
    out[f"share_{y}"] = (out[f"pop_{y}"] / out[f"pop_{y}"].sum()).round(6)
out.index.name = "socio_cluster"
out.to_csv("data/socio_population.csv", encoding="utf-8-sig")

# לאתר: לכל שנת מדד, שיעור האוכלוסייה בכל אשכול 1-10, לפי הסדר (כמו peri_population.json).
shares = {str(y): [float(out.loc[k, f"share_{y}"]) for k in range(1, 11)] for y in TABLES}
with open("public/data/socio_population.json", "w", encoding="utf-8") as f:
    json.dump(shares, f)

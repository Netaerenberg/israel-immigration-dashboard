"""מכין את קובצי ה-JSON שהאתר טוען (public/data/).

הנתונים נשמרים ברמת העולה הבודד (שורה לכל עולה), במבנה של טבלת עובדות
וטבלאות ממדים (star schema):

    olim.json       טבלת העובדות: שורה לכל עולה. כל ערך טקסט מוחלף במספר
                    שמצביע לטבלת ממד, ולכן הקובץ קטן (כ-0.8MB אחרי דחיסה).
    towns.json      טבלת ממד: יישוב הקליטה, המחוז, ולכל שנת מדד את האשכול
                    ואת הערך הרציף של מדד הפריפריאליות ושל המדד החברתי-כלכלי.
    countries.json  טבלת ממד: ארץ המוצא ואזור המוצא.
    meta.json       מספרים כלליים לעמוד הפתיחה ולמסננים.

האשכול של יישוב זהה לכל העולים שנקלטו בו באותה שנת מדד, ולכן הוא נשמר פעם
אחת בטבלת היישובים ולא 384 אלף פעם. הסקריפט מוודא את זה.

הרצה (מתיקיית השורש של המאגר):
    python scripts/build_json.py
"""
import json
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "data" / "olim_final.csv.gz"
OUT = ROOT / "public" / "data"

AGE_BAND = 5      # רוחב קבוצת גיל בשנים (למסנן הגיל)
AGE_TOP = 80      # מגיל זה ומעלה: קבוצה אחת ("80 ומעלה")
UNKNOWN_TOWN = "לא ידוע"   # 92 עולים רשומים בלי יישוב קליטה; נשמרים כדי שהסכום יישאר מלא


def index_table(df: pd.DataFrame, kind: str) -> dict:
    """לכל יישוב: {שנת מדד: [אשכול, ערך]}. null כשהיישוב לא הותאם למדד."""
    year_col, cl_col, val_col = f"{kind}_index_year", f"{kind}_cluster", f"{kind}_value"
    per = df.groupby(["yeshuv_klita", year_col])[[cl_col, val_col]].agg(["nunique", "first"])
    assert (per[(cl_col, "nunique")] <= 1).all(), f"ליישוב יש יותר מאשכול {kind} אחד באותה שנת מדד"
    out: dict = {}
    for (town, year), row in per.iterrows():
        cl, val = row[(cl_col, "first")], row[(val_col, "first")]
        out.setdefault(town, {})[str(int(year))] = (
            None if pd.isna(cl) else [int(cl), round(float(val), 4)])
    return out


def dump(name: str, obj) -> None:
    (OUT / name).write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":")),
                            encoding="utf-8")


def main() -> None:
    df = pd.read_csv(SRC, encoding="utf-8-sig")
    df["yeshuv_klita"] = df["yeshuv_klita"].fillna(UNKNOWN_TOWN)

    # ממדים, מהשכיח לנדיר (כך גם המספרים הקטנים שכיחים יותר והקובץ נדחס טוב יותר)
    towns = df["yeshuv_klita"].value_counts().index.tolist()
    countries = df["erez_moza"].value_counts().index.tolist()
    genders = sorted(df["gender"].dropna().unique().tolist())
    # המקצוע בעת העלייה (שאלה 3), כמו שהוא בקובץ. מהשכיח לנדיר; ריק = "לא צויין"
    df["mikzoa"] = df["mikzoa"].fillna("לא צויין").astype(str).str.strip()
    jobs = df["mikzoa"].value_counts().index.tolist()

    machoz = df.groupby("yeshuv_klita")["machoz"].first()
    # קואורדינטות למפה (scripts/data_prep/town_coords.py). יישוב שלא הותאם מקבל null
    coords_path = ROOT / "data" / "town_coords.csv"
    coords = (pd.read_csv(coords_path, encoding="utf-8-sig").set_index("yeshuv_klita")
              if coords_path.exists() else pd.DataFrame(columns=["lat", "lon"]))
    peri, socio = index_table(df, "peri"), index_table(df, "socio")
    subcont = df.groupby("erez_moza")["subcont"].agg(lambda s: s.mode().iat[0])

    towns_file = [{
        "name": t,
        "district": None if pd.isna(machoz[t]) else machoz[t],
        "peri": peri.get(t, {}),
        "socio": socio.get(t, {}),
        "lat": float(coords.at[t, "lat"]) if t in coords.index else None,
        "lon": float(coords.at[t, "lon"]) if t in coords.index else None,
    } for t in towns]
    countries_file = [{"name": c, "subcont": subcont[c]} for c in countries]

    olim = {
        "genders": genders,
        "jobs": jobs,
        "columns": {
            "town": df["yeshuv_klita"].map({t: i for i, t in enumerate(towns)}).astype(int).tolist(),
            "country": df["erez_moza"].map({c: i for i, c in enumerate(countries)}).astype(int).tolist(),
            "year": df["year_aliya"].astype(int).tolist(),
            "month": df["month_aliya"].astype(int).tolist(),
            "gender": df["gender"].map({g: i for i, g in enumerate(genders)}).astype(int).tolist(),
            "age": df["age"].astype(int).tolist(),
            "periYear": df["peri_index_year"].astype(int).tolist(),
            "socioYear": df["socio_index_year"].astype(int).tolist(),
            "job": df["mikzoa"].map({j: i for i, j in enumerate(jobs)}).astype(int).tolist(),  # אינדקס במערך jobs
        },
    }
    n = len(df)
    assert all(len(v) == n for v in olim["columns"].values()), "כל העמודות חייבות להיות באורך זהה"
    assert n == 384_644, f"מספר העולים השתנה: {n:,}"

    meta = {
        "totalOlim": n,
        "years": [int(df["year_aliya"].min()), int(df["year_aliya"].max())],
        "ageBand": AGE_BAND,
        "ageTop": AGE_TOP,
        "ageBands": list(range(0, AGE_TOP + 1, AGE_BAND)),
        "nCountries": len(countries),
        "nTowns": len(towns) - (UNKNOWN_TOWN in towns),
        "missingPeri": int(df["peri_cluster"].isna().sum()),
        "missingSocio": int(df["socio_cluster"].isna().sum()),
        "unknownTown": int((df["yeshuv_klita"] == UNKNOWN_TOWN).sum()),
    }

    OUT.mkdir(parents=True, exist_ok=True)
    for old in ("olim_cube.json",):          # הפורמט המסוכם הקודם
        (OUT / old).unlink(missing_ok=True)
    dump("olim.json", olim)
    dump("towns.json", towns_file)
    dump("countries.json", countries_file)
    (OUT / "meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"olim.json: {n:,} עולים | towns.json: {len(towns)} יישובים | "
          f"countries.json: {len(countries)} ארצות")
    print("meta.json:", meta)


if __name__ == "__main__":
    main()

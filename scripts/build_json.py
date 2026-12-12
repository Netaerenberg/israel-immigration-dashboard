"""מכין את קובצי ה-JSON שהאתר טוען (public/data/).

האתר הוא אתר סטטי, ולכן לא טוען את 384 אלף העולים. במקום זה הטבלה מסוכמת
לפי כל המימדים שהעמודים והמסננים צריכים, וכל שורה בסיכום היא שילוב אחד
של ערכים עם מספר העולים בו.

הרצה (מתיקיית השורש של המאגר):
    python scripts/build_json.py

פלט:
    public/data/olim_cube.json   הסיכום, בפורמט עמודות (ראו src/lib/types.ts)
    public/data/meta.json        מספרים כלליים לעמוד הפתיחה ולמסננים
"""
import json
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "data" / "olim_final.csv.gz"
OUT = ROOT / "public" / "data"

AGE_BAND = 5      # רוחב קבוצת גיל בשנים
AGE_TOP = 80      # מגיל זה ומעלה: קבוצה אחת ("80+")
MISSING = 0       # אשכול חסר (יישוב שלא הותאם למדד הלמ"ס) נשמר כ-0


def main() -> None:
    df = pd.read_csv(SRC, encoding="utf-8-sig")
    df["age_band"] = (df["age"] // AGE_BAND * AGE_BAND).clip(upper=AGE_TOP)
    for col in ("peri_cluster", "socio_cluster"):
        df[col] = df[col].fillna(MISSING).astype(int)

    # מילונים: כל ערך טקסט נשמר פעם אחת, ובסיכום מופיע רק המספר שלו
    countries = df["erez_moza"].value_counts().index.tolist()          # מהשכיחה לנדירה
    subcont_of = df.groupby("erez_moza")["subcont"].agg(lambda s: s.mode().iat[0])
    genders = sorted(df["gender"].dropna().unique().tolist())
    df["country_id"] = df["erez_moza"].map({c: i for i, c in enumerate(countries)})
    df["gender_id"] = df["gender"].map({g: i for i, g in enumerate(genders)})

    keys = ["country_id", "year_aliya", "month_aliya", "gender_id", "age_band",
            "peri_cluster", "socio_cluster"]
    cube = df.groupby(keys).size().reset_index(name="n")
    assert cube["n"].sum() == len(df), "הסיכום חייב לכלול את כל העולים"

    names = {"country_id": "country", "year_aliya": "year", "month_aliya": "month",
             "gender_id": "gender", "age_band": "ageBand", "peri_cluster": "peri",
             "socio_cluster": "socio", "n": "n"}
    payload = {
        "dims": {
            "country": countries,
            "subcont": [subcont_of[c] for c in countries],
            "gender": genders,
        },
        "columns": {names[k]: cube[k].astype(int).tolist() for k in names},
    }
    meta = {
        "totalOlim": int(len(df)),
        "years": [int(df["year_aliya"].min()), int(df["year_aliya"].max())],
        "ageBands": list(range(0, AGE_TOP + 1, AGE_BAND)),
        "nCountries": int(df["erez_moza"].nunique()),
        "nTowns": int(df["yeshuv_klita"].nunique()),
        "missingPeri": int((df["peri_cluster"] == MISSING).sum()),
        "missingSocio": int((df["socio_cluster"] == MISSING).sum()),
    }

    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "olim_cube.json").write_text(
        json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    (OUT / "meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"olim_cube.json: {len(cube):,} שורות מסוכמות מתוך {len(df):,} עולים")
    print("meta.json:", meta)


if __name__ == "__main__":
    main()

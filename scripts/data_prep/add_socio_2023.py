"""הוספת המדד החברתי-כלכלי 2023 של הלמ"ס (פורסם ב-21/12/2026) לטבלת העולים.

הסקריפט מעדכן את data/olim_final.csv.gz במקום, באותם כללים כמו add_socio.py:
1. עולי 2023-2025 עוברים ממדד 2021 למדד 2023 (המדד העדכני ביותר שנתוניו מתייחסים
   לשנת העלייה או לשנה שקדמה לה). עולי 2015-2022 נשארים עם המדד שהיה להם.
2. יישוב שחסר במדד מסוים מקבל את ערך המדד הבא שבו הוא מופיע. לכן עולה שנקלט ביישוב
   שלא הופיע באף מדד קודם (למשל רשות חדשה), ומופיע במדד 2023, מקבל את ערך 2023.
התאמת שמות היישובים: אותן פונקציות כמו במדדים הקודמים (add_periphery.py).

מקור: אפיון יחידות גאוגרפיות וסיווגן לפי הרמה החברתית-כלכלית של האוכלוסייה בשנת 2023,
לוח א2 (רשויות מקומיות) ולוח ב (יישובים בתוך מועצות אזוריות).
שימוש (מתיקיית השורש): python scripts/data_prep/add_socio_2023.py <לוח א2.xlsx> <לוח ב.xlsx>
"""
import importlib.util
import sys
from pathlib import Path

import pandas as pd

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
SRC = ROOT / "data" / "olim_final.csv.gz"

_spec = importlib.util.spec_from_file_location("names", HERE / "add_periphery.py")
names = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(names)

INDEX = 2023
FIRST_YEAR = 2023  # עולי 2023 ואילך מקבלים את מדד 2023


def read_table(path, first, name_col, value_col, cluster_col):
    df = pd.read_excel(path, header=None)
    df = df[(df.index >= first) & pd.to_numeric(df[cluster_col], errors="coerce").notna()]
    return pd.DataFrame({"name": df[name_col].astype(str).str.strip(),
                         "value": df[value_col].astype(float),
                         "cluster": df[cluster_col].astype(int)})


def main(auth_path, loc_path):
    auth = read_table(auth_path, 13, 2, 4, 7)   # לוח א2: שם, ערך מדד, אשכול
    loc = read_table(loc_path, 13, 7, 11, 14)   # לוח ב: שם יישוב, ערך מדד 2023, אשכול 2023
    print(f"מדד {INDEX}: {len(auth)} רשויות, {len(loc)} יישובים במועצות אזוריות")
    exact, lo = names.build_lookup(loc, auth)  # יישוב גובר על רשות באותו שם

    olim = pd.read_csv(SRC, encoding="utf-8-sig")
    cols = olim.columns.tolist()
    found = {t: names.lookup(t, exact, lo) for t in olim["yeshuv_klita"].dropna().unique()}
    val = olim["yeshuv_klita"].map(lambda t: found.get(t, (None, None))[0])
    cl = olim["yeshuv_klita"].map(lambda t: found.get(t, (None, None))[1])

    # 1. עולי 2023 ואילך: מדד 2023
    new = olim["year_aliya"] >= FIRST_YEAR
    olim.loc[new, "socio_index_year"] = INDEX
    olim.loc[new, "socio_value"] = val[new]
    olim.loc[new, "socio_cluster"] = cl[new]

    # 2. עולים מוקדמים יותר שלא היה להם אשכול: מהמדד הבא שבו היישוב מופיע (2023)
    fill = ~new & olim["socio_cluster"].isna() & cl.notna()
    olim.loc[fill, "socio_value"] = val[fill]
    olim.loc[fill, "socio_cluster"] = cl[fill]

    olim["socio_cluster"] = pd.to_numeric(olim["socio_cluster"]).astype("Int64")
    olim["socio_index_year"] = olim["socio_index_year"].astype(int)
    olim = olim[cols]

    ok = olim["socio_cluster"].notna()
    print(f"עולי {FIRST_YEAR} ואילך: {new.sum():,}; מתוכם עם אשכול: {(new & ok).sum():,}")
    print(f"השלמות של עולים מוקדמים ממדד {INDEX}: {fill.sum()}")
    print(f"עולים עם אשכול: {ok.sum():,} מתוך {len(olim):,}; בלי אשכול: {(~ok).sum()}")
    miss = olim.loc[~ok, "yeshuv_klita"].fillna("(ריק)").value_counts()
    print("יישובים בלי אשכול:\n" + miss.head(12).to_string())
    print("עולים לפי שנת מדד:", olim["socio_index_year"].value_counts().sort_index().to_dict())
    olim.to_csv(SRC, index=False, encoding="utf-8-sig", compression="gzip")
    print("נשמר:", SRC)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])

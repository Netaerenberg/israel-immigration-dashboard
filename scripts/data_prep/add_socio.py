"""חיבור האשכול החברתי-כלכלי לכל עולה.
לכל שנת עלייה מותאם המדד העדכני ביותר שנתוניו מתייחסים לשנה זו או לשנה שקדמה לה.
יישוב שחסר במדד מסוים (למשל הוקם אחריו) מקבל את ערך המדד הבא שבו הוא מופיע.
שימוש: python3 add_socio.py <olim_periphery.csv> <פלט>
"""
import importlib.util
import sys

import pandas as pd

_spec = importlib.util.spec_from_file_location("names", "/home/claude/add_periphery.py")
names = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(names)

CBS = "/home/claude/cbs/"
# (קובץ, שורה ראשונה, עמודת שם, עמודת ערך או None, עמודת אשכול)
INDEXES = {
    2015: [(CBS + "socio2015_t1_authorities.xls", 8, 2, 4, 6),
           (CBS + "socio2015_t2_rc_localities.xls", 8, 6, 10, 11)],
    2017: [(CBS + "socio2017_authorities.xlsx", 6, 2, 4, 6),
           (CBS + "socio2017_rc_localities.xlsx", 11, 6, 10, 12)],
    2019: [(CBS + "socio2019_authorities.xlsx", 6, 2, 5, 7),
           (CBS + "socio2019_rc_localities.xlsx", 10, 6, 10, 12)],
    2021: [(CBS + "socio2021_t02_authorities.xlsx", 6, 2, 5, 7),
           (CBS + "socio2021_t07_rc_localities.xlsx", 9, 6, 10, 12)],
    # נוסף בדצמבר 2026 (פרסום 21/12/2026). העדכון בפועל: add_socio_2023.py
    2023: [(CBS + "socio2023_a2_authorities.xlsx", 13, 2, 4, 7),
           (CBS + "socio2023_b_rc_localities.xlsx", 13, 7, 11, 14)],
}
# שנת עלייה -> שנת מדד
YEAR_TO_INDEX = {2015: 2015, 2016: 2015, 2017: 2017, 2018: 2017,
                 2019: 2019, 2020: 2019, 2021: 2021, 2022: 2021,
                 2023: 2023, 2024: 2023, 2025: 2023}


def read_table(path, first, name_col, value_col, cluster_col):
    df = pd.read_excel(path, header=None)
    df = df[(df.index >= first) & pd.to_numeric(df[cluster_col], errors="coerce").notna()]
    return pd.DataFrame({
        "name": df[name_col].astype(str).str.strip(),
        "value": df[value_col].astype(float) if value_col is not None else float("nan"),
        "cluster": df[cluster_col].astype(int)})


def main(src, out):
    olim = pd.read_csv(src, encoding="utf-8-sig")
    lookups = {}
    for year, tables in INDEXES.items():
        auth, loc = (read_table(*t) for t in tables)
        print(f"מדד {year}: {len(auth)} רשויות, {len(loc)} יישובים במועצות אזוריות")
        lookups[year] = names.build_lookup(loc, auth)  # יישוב גובר על רשות באותו שם

    years = sorted(lookups)
    rows, filled = [], 0
    for town in olim["yeshuv_klita"].unique():
        found = {y: names.lookup(town, *lookups[y]) for y in years}
        for i, y in enumerate(years):  # חסר -> המדד הבא שבו היישוב מופיע
            if found[y][1] is None:
                later = [found[z] for z in years[i + 1:] if found[z][1] is not None]
                if later:
                    found[y] = later[0]
                    filled += 1
        rows.append({"yeshuv_klita": town,
                     **{f"v{y}": found[y][0] for y in years},
                     **{f"c{y}": found[y][1] for y in years}})
    m = pd.DataFrame(rows)
    olim = olim.merge(m, on="yeshuv_klita", how="left")

    olim["socio_index_year"] = olim["year_aliya"].map(YEAR_TO_INDEX)
    olim["socio_value"] = float("nan")
    olim["socio_cluster"] = pd.NA
    for y in years:
        sel = olim["socio_index_year"] == y
        olim.loc[sel, "socio_value"] = olim.loc[sel, f"v{y}"]
        olim.loc[sel, "socio_cluster"] = olim.loc[sel, f"c{y}"]
    olim["socio_cluster"] = pd.to_numeric(olim["socio_cluster"]).astype("Int64")
    olim["peri_cluster"] = pd.to_numeric(olim["peri_cluster"]).astype("Int64")
    olim = olim.drop(columns=[c for c in olim.columns if c[:1] in "vc" and c[1:].isdigit()])

    ok = olim["socio_cluster"].notna()
    print(f"\nעולים שקיבלו אשכול חברתי-כלכלי: {ok.sum():,} מתוך {len(olim):,} ({ok.mean():.1%})")
    print(f"השלמות ממדד מאוחר יותר: {filled}")
    miss = olim.loc[~ok, "yeshuv_klita"].value_counts()
    print(f"יישובים ללא התאמה ({len(miss)}):")
    print(miss.head(15).to_string())
    print("\nעולים לפי שנת מדד:", olim["socio_index_year"].value_counts().sort_index().to_dict())
    olim.to_csv(out, index=False, encoding="utf-8-sig")
    print("נשמר:", out)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])

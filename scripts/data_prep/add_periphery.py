"""חיבור אשכול הפריפריאליות לכל עולה.
- עולים 2015–2019 מקבלים את מדד 2015, עולים 2020–2025 את מדד 2020.
- יישוב שחסר במדד 2015 (הוקם אחריו) מקבל את ערך 2020.
- מוסרים עולים שיישוב הקליטה שלהם הוא נתב"ג.
שימוש: python3 add_periphery.py <olim_all.csv> <פלט>
"""
import re
import sys

import pandas as pd

P15_LOC = "/home/claude/peri2015b/1/tab02.xls"
P15_AUTH = "/home/claude/peri2015b/1/tab01.xls"
ATT = "/mnt/user-data/attachments/acaca037-3569-5f76-b3b4-a462f3cf0672/"
P20_LOC = ATT + "a3f79528-24_22_420t2.xlsx"
P20_AUTH = ATT + "26973fd0-24_22_420t1.xlsx"


def norm(name):
    """נרמול בסיסי: גרשיים, מקפים, רווחים, ואותיות י/ו כפולות."""
    s = str(name).strip()
    s = re.sub(r"[\"'׳״`]", "", s)
    s = re.sub(r"\s*[-–]\s*", " ", s)
    s = re.sub(r"[()]", " ", s)
    s = re.sub(r"\s+", " ", s).strip()
    s = s.replace("יי", "י").replace("וו", "ו")
    return s


def loose(name):
    """נרמול רופף: בלי י ו-ו בכלל. משמש רק כשההתאמה חד-ערכית."""
    return norm(name).replace("י", "").replace("ו", "")


def read_localities(path):
    df = pd.read_excel(path, header=None)
    df = df[pd.to_numeric(df[3], errors="coerce").notna() & (df.index >= 7)]
    return pd.DataFrame({"code": df[3].astype(int), "name": df[4].astype(str).str.strip(),
                         "value": df[13].astype(float), "cluster": df[15].astype(int)})


def read_authorities(path, name_col, value_col, cluster_col, first_row):
    df = pd.read_excel(path, header=None)
    df = df[(df.index >= first_row) & pd.to_numeric(df[value_col], errors="coerce").notna()
            & pd.to_numeric(df[cluster_col], errors="coerce").notna()]
    return pd.DataFrame({"name": df[name_col].astype(str).str.strip(),
                         "value": df[value_col].astype(float), "cluster": df[cluster_col].astype(int)})


def build_lookup(loc, auth):
    """מילון שם מנורמל -> (ערך, אשכול). יישובים קודם, רשויות (מועצות אזוריות) כגיבוי."""
    exact, lo = {}, {}
    for df in (auth, loc):  # loc אחרון כדי שיגבר
        for r in df.itertuples():
            exact[norm(r.name)] = (r.value, r.cluster)
            lo.setdefault(loose(r.name), set()).add((r.value, r.cluster))
    lo = {k: next(iter(v)) for k, v in lo.items() if len(v) == 1}
    return exact, lo


# שמות שכתובים אחרת במאגר העולים ובלמ"ס (נבדקו ידנית)
MANUAL = {
    "אפרתה": "אפרת",
    "יהוד": "יהוד-מונוסון",
    "בנימינה": "בנימינה-גבעת עדה",
    "גבעת עדה": "בנימינה-גבעת עדה",
    "קרית יערים טלסטון": "קריית יערים",
    "עמר": "עומר",
    "קדימה": "קדימה-צורן",
    "צורן": "קדימה-צורן",
    "כדורי - ביס חקלאי": "כדורי",
    "בית אריה": "בית אריה-עופרים",
    "שושנת העמקים רסקו": "שושנת העמקים",
    "גבעון חדשה": "גבעון החדשה",
    "לי און": "שריגים (לי-און)",
    "בן שמן כפר הנוער": "בן שמן (כפר נוער)",
    "נאות הגולן": "נאות גולן",
    "טבעון": "קריית טבעון",
    "צפורי": "ציפורי",
}


def lookup(name, exact, lo):
    name = MANUAL.get(str(name).strip(), name)
    k = norm(name)
    if k in exact:
        return exact[k]
    return lo.get(loose(name), (None, None))


def main(src, out):
    olim = pd.read_csv(src, encoding="utf-8-sig")
    before = len(olim)
    olim = olim[~olim["machoz"].astype(str).str.contains("נתב")]
    print(f"הוסרו {before - len(olim)} עולים שנקלטו בנתב\"ג; נשארו {len(olim):,}")

    l15, l20 = read_localities(P15_LOC), read_localities(P20_LOC)
    a15 = read_authorities(P15_AUTH, 2, 9, 11, 9)
    a20 = read_authorities(P20_AUTH, 2, 9, 11, 9)
    print(f"מדד 2015: {len(l15)} יישובים, {len(a15)} רשויות | מדד 2020: {len(l20)} יישובים, {len(a20)} רשויות")
    e15, o15 = build_lookup(l15, a15)
    e20, o20 = build_lookup(l20, a20)

    rows = []
    for town in olim["yeshuv_klita"].unique():
        v15, c15 = lookup(town, e15, o15)
        v20, c20 = lookup(town, e20, o20)
        filled = v15 is None and v20 is not None
        if filled:
            v15, c15 = v20, c20
        rows.append((town, v15, c15, v20, c20, filled))
    m = pd.DataFrame(rows, columns=["yeshuv_klita", "v15", "c15", "v20", "c20", "filled_from_2020"])
    olim = olim.merge(m, on="yeshuv_klita", how="left")

    early = olim["year_aliya"] <= 2019
    olim["peri_index_year"] = early.map({True: 2015, False: 2020})
    olim["peri_value"] = olim["v15"].where(early, olim["v20"])
    olim["peri_cluster"] = olim["c15"].where(early, olim["c20"]).astype("Int64")
    olim = olim.drop(columns=["v15", "c15", "v20", "c20"])

    ok = olim["peri_cluster"].notna()
    print(f"\nעולים שקיבלו אשכול: {ok.sum():,} מתוך {len(olim):,} ({ok.mean():.1%})")
    print(f"יישובים שהותאמו: {m['c20'].notna().sum()} מתוך {len(m)}")
    print(f"יישובים שקיבלו ב-2015 את ערך 2020: {int(m['filled_from_2020'].sum())}")
    miss = olim.loc[~ok, "yeshuv_klita"].value_counts()
    print(f"\nיישובים ללא התאמה ({len(miss)}), לפי מספר עולים:")
    print(miss.head(25).to_string())
    miss.to_csv("/home/claude/unmatched_towns.csv", encoding="utf-8-sig", header=["olim"])

    olim.to_csv(out, index=False, encoding="utf-8-sig")
    print("\nנשמר:", out)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])

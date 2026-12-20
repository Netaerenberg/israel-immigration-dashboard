"""קואורדינטות (קו רוחב וקו אורך) לכל יישוב קליטה, למפה של שאלה 2.

המקור: קובץ היישובים של הלמ"ס לשנת 2021 (bycode2021.xlsx), עמודת "קואורדינטות".
הערך שם הוא 10 ספרות: 5 ספרות של מזרח ו-5 של צפון ברשת ישראל החדשה (ITM),
ביחידות של 10 מטרים. הסקריפט ממיר אותן לקו רוחב וקו אורך (WGS84).

שמות היישובים מותאמים באותה דרך כמו בחיבור מדד הפריפריאליות (add_periphery.py):
נרמול כתיב, טבלת התאמה ידנית, והתאמה רופפת רק כשהיא חד-ערכית.

שימוש (מתיקיית השורש של המאגר):
    pip install pyproj
    python scripts/data_prep/town_coords.py
קלט:  data/olim_final.csv.gz, ו-bycode2021.xlsx בתיקייה data/cbs/ (או בתיקייה שב-CBS_DIR)
פלט:  data/town_coords.csv (yeshuv_klita, lat, lon)
"""
import importlib.util
import os

import pandas as pd
from pyproj import Transformer

_spec = importlib.util.spec_from_file_location(
    "names", os.path.join(os.path.dirname(__file__), "add_periphery.py"))
names = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(names)

CBS = os.environ.get("CBS_DIR", "data/cbs/")
# שמות שכתובים אחרת במאגר העולים ובקובץ היישובים (נבדקו ידנית)
EXTRA = {"מודיעין-מכבים-רעות": "מודיעין-מכבים-רעות*"}


def load_localities() -> pd.DataFrame:
    b = pd.read_excel(CBS + "bycode2021.xlsx")
    b = b[b["קואורדינטות"].notna()].copy()
    code = b["קואורדינטות"].astype("int64").astype(str).str.zfill(10)
    x = code.str[:5].astype(int) * 10
    y = code.str[5:].astype(int) * 10
    itm_to_wgs84 = Transformer.from_crs(2039, 4326, always_xy=True)
    b["lon"], b["lat"] = itm_to_wgs84.transform(x.values, y.values)
    return b[["שם יישוב", "lat", "lon"]].rename(columns={"שם יישוב": "name"})


def main() -> None:
    loc = load_localities()
    exact, lo = {}, {}
    for r in loc.itertuples():
        exact[names.norm(r.name)] = (r.lat, r.lon)
        lo.setdefault(names.loose(r.name), set()).add((r.lat, r.lon))
    lo = {k: next(iter(v)) for k, v in lo.items() if len(v) == 1}
    for ours, cbs in EXTRA.items():
        exact[names.norm(ours)] = exact[names.norm(cbs)]

    olim = pd.read_csv("data/olim_final.csv.gz", encoding="utf-8-sig")
    towns = olim["yeshuv_klita"].dropna().value_counts()
    rows = []
    for town, n in towns.items():
        lat, lon = names.lookup(town, exact, lo)
        rows.append((town, n, lat, lon))
    out = pd.DataFrame(rows, columns=["yeshuv_klita", "n", "lat", "lon"])
    hit = out["lat"].notna()
    print(f"יישובים עם קואורדינטות: {hit.sum()} מתוך {len(out)}; "
          f"עולים מכוסים: {out.loc[hit, 'n'].sum() / out['n'].sum():.2%}")
    print("ללא התאמה (לפי מספר עולים):")
    print(out.loc[~hit].head(15).to_string(index=False))
    out.loc[hit, ["yeshuv_klita", "lat", "lon"]].round(5).to_csv(
        "data/town_coords.csv", index=False, encoding="utf-8-sig")


if __name__ == "__main__":
    main()

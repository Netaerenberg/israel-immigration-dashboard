"""רקע עם גבולות למפה של שאלה 4: public/data/q4_borders.geo.json.

המקור: Natural Earth (naturalearthdata.com), מפת המדינות ברזולוציה 1:10 מיליון, ברשות הציבור.
הקווים הם קווי השליטה בפועל (de facto) כפי ש-Natural Earth מגדירה אותם: רמת הגולן בתוך ישראל,
והגדה המערבית ורצועת עזה כאזור נפרד, כך שהקו הירוק נראה במפה.

הסקריפט חותך את המדינות לאזור שסביב ישראל ומפשט את הקווים, כדי שהקובץ יהיה קטן.
הוא צריך את הקובץ המקורי (כ-13MB) ואת הספרייה shapely:
    pip install shapely
    curl -L -o ne10.geojson https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_countries.geojson
    python scripts/q4_borders.py ne10.geojson
"""
import json
import sys
from pathlib import Path

from shapely.geometry import box, mapping, shape

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "data" / "q4_borders.geo.json"

AREA = box(33.9, 29.2, 36.3, 33.6)  # קצת רחב יותר מהמסגרת של המפה בעמוד
SIMPLIFY = 0.003  # מעלות, כ-300 מטר: מספיק לתצוגה, והקובץ קטן פי מאות
# קוד המדינה ב-Natural Earth -> השם במפה. PSX ב-Natural Earth = הגדה המערבית ורצועת עזה
KEEP = {"ISR": "ישראל", "PSX": "הגדה המערבית ורצועת עזה", "LBN": "לבנון", "SYR": "סוריה", "JOR": "ירדן", "EGY": "מצרים"}


def main(src: str) -> None:
    world = json.loads(Path(src).read_text(encoding="utf-8"))
    features = []
    for f in world["features"]:
        code = f["properties"]["ADM0_A3"]
        if code not in KEEP:
            continue
        geom = shape(f["geometry"]).intersection(AREA).simplify(SIMPLIFY, preserve_topology=True)
        if geom.is_empty:
            continue
        features.append({"type": "Feature", "properties": {"name": KEEP[code], "code": code},
                         "geometry": json.loads(json.dumps(mapping(geom)))})
    # עיגול ל-4 ספרות אחרי הנקודה (כ-10 מטר), כדי להקטין את הקובץ
    text = json.dumps({"type": "FeatureCollection", "features": features}, ensure_ascii=False, separators=(",", ":"))
    data = json.loads(text, parse_float=lambda x: round(float(x), 4))
    OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"נשמר: {OUT.relative_to(ROOT)} ({OUT.stat().st_size / 1e3:.0f}KB): {[f['properties']['name'] for f in features]}")


if __name__ == "__main__":
    main(sys.argv[1])

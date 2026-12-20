"""שאלה 4: מחשבון "לאן הגיעו עולים כמוך".

הסקריפט מכין את כל מה שעמוד 4 מציג, ושומר אותו בקובץ אחד: public/data/q4.json.
האתר לא מריץ Python, ולכן המודל מאומן כאן פעם אחת, והתוצאות נשמרות מראש לכל צירוף אפשרי.

מה הסקריפט עושה, לפי הסדר:
1. קורא את טבלת העולים ומקבץ את המאפיינים לקבוצות (ארץ, קבוצת גיל, מין, מקצוע).
2. מגדיר שלושה דברים לנבא: רמה חברתית-כלכלית של היישוב, מיקום בין מרכז לפריפריה, ומחוז.
3. בודק את המודל: מאמן על 80% מהעולים, בודק על 20%, ומשווה לניחוש נאיבי (תמיד התשובה השכיחה).
4. מאמן את המודל על כל העולים, ומחשב לכל צירוף של מאפיינים:
   - מה המודל מעריך (הסתברות לכל תשובה),
   - מה קרה בפועל לעולים עם אותו צירוף (כמה היו, לאן הגיעו, ובכל יישוב כמה עולים נקלטו).
5. שומר הכול ל-JSON, יחד עם רשימת היישובים והקואורדינטות שלהם (למפה).

הרצה (מתיקיית השורש של המאגר):
    python scripts/q4_model.py
זמן ריצה: כדקה-שתיים.
"""
import json
from itertools import product
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.inspection import permutation_importance
from sklearn.metrics import accuracy_score, balanced_accuracy_score, confusion_matrix

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "data" / "olim_final.csv.gz"
COORDS = ROOT / "data" / "town_coords.csv"  # קו רוחב ואורך לכל יישוב, למפה
OUT = ROOT / "public" / "data" / "q4.json"

SEED = 0  # קבוע, כדי שכל הרצה תיתן בדיוק אותן תוצאות
N_COUNTRIES = 25  # 25 הארצות הגדולות (מעל 800 עולים כל אחת). השאר: "ארץ אחרת"
N_JOBS = 18  # 18 המקצועות הנפוצים. השאר: "מקצוע אחר"
OTHER_COUNTRY, OTHER_JOB = "ארץ אחרת", "מקצוע אחר"

# קבוצות גיל: חלוקה שיש לה משמעות לקליטה (ילדים, צעירים, גיל עבודה, לפני פרישה, פנסיה)
AGE_BINS = [-1, 17, 29, 44, 64, 200]
AGE_LABELS = ["0-17", "18-29", "30-44", "45-64", "65+"]

# המקצועות "לא צויין" ו"מקצוע לא מוגדר" הם בעצם אותו דבר: אין מידע
JOB_MERGE = {"מקצוע לא מוגדר": "לא צויין"}

# מה מנבאים. כל יעד מחולק לשלוש קבוצות, כי 10 אשכולות הם יותר מדי (בחלקם כמעט אין עולים).
# הגבולות נבחרו כך שבכל קבוצה יהיה חלק ניכר מהעולים.
TARGETS = {
    "socio": {
        "label": "רמה חברתית-כלכלית של היישוב",
        "classes": ["נמוכה (אשכולות 1-4)", "בינונית (5-6)", "גבוהה (7-10)"],
        "make": lambda df: pd.cut(df["socio_cluster"], [0, 4, 6, 10], labels=False),
    },
    "peri": {
        "label": "מרכז או פריפריה",
        "classes": ["פריפריה (אשכולות 1-5)", "ביניים (6-8)", "מרכז (9-10)"],
        "make": lambda df: pd.cut(df["peri_cluster"], [0, 5, 8, 10], labels=False),
    },
    "district": {
        "label": "מחוז",
        "classes": ["מחוז תל אביב והמרכז", "מחוז חיפה והצפון", "מחוז הדרום וירושלים"],
        "make": lambda df: df["machoz"].map(
            {"מחוז תל אביב והמרכז": 0, "מחוז חיפה והצפון": 1, "מחוז הדרום וירושלים": 2}),
    },
}
FEATURES = ["country", "age_group", "gender", "job"]
FEATURE_LABELS = {"country": "ארץ מוצא", "age_group": "קבוצת גיל", "gender": "מין", "job": "מקצוע"}


def load() -> pd.DataFrame:
    """שלב 1: קריאת הנתונים והכנת המאפיינים."""
    df = pd.read_csv(SRC, encoding="utf-8-sig")
    # רק עולים שיש להם יישוב ושני המדדים (נשארים כמעט כולם: חסרים כמה מאות מתוך 384 אלף)
    df = df.dropna(subset=["yeshuv_klita", "socio_cluster", "peri_cluster", "machoz"]).copy()

    top_countries = df["erez_moza"].value_counts().index[:N_COUNTRIES]
    df["country"] = df["erez_moza"].where(df["erez_moza"].isin(top_countries), OTHER_COUNTRY)

    df["age_group"] = pd.cut(df["age"], AGE_BINS, labels=AGE_LABELS).astype(str)

    jobs = df["mikzoa"].replace(JOB_MERGE)
    top_jobs = jobs.value_counts().index[:N_JOBS]
    df["job"] = jobs.where(jobs.isin(top_jobs), OTHER_JOB)

    for name, t in TARGETS.items():
        df[name] = t["make"](df).astype(int)
    return df


def encode(df: pd.DataFrame) -> pd.DataFrame:
    """המודל עובד עם עמודות מסוג category (ולא טקסט חופשי)."""
    return pd.DataFrame({f: pd.Categorical(df[f], categories=CATEGORIES[f]) for f in FEATURES})


def new_model() -> HistGradientBoostingClassifier:
    # Gradient Boosting: הרבה עצי החלטה קטנים, שכל אחד מתקן את הטעויות של הקודמים.
    # מתאים לטבלאות עם עמודות קטגוריות, ורץ מהר.
    return HistGradientBoostingClassifier(categorical_features="from_dtype", max_iter=200, random_state=SEED)


def evaluate(df: pd.DataFrame) -> dict:
    """שלב 3: עד כמה המודל טוב? מאמנים על 80% מהעולים ובודקים על 20% שהוא לא ראה."""
    test = np.random.RandomState(SEED).rand(len(df)) < 0.2
    X = encode(df)
    out = {}
    for name, t in TARGETS.items():
        y = df[name].to_numpy()
        model = new_model().fit(X[~test], y[~test])
        pred = model.predict(X[test])

        # ניחוש נאיבי: תמיד לנחש את התשובה השכיחה באימון
        naive_class = np.bincount(y[~test]).argmax()
        # ארץ בלבד: לכל ארץ, לנחש את התשובה השכיחה אצל עולי אותה ארץ
        by_country = pd.Series(y[~test]).groupby(df["country"].to_numpy()[~test]).agg(lambda s: s.mode().iat[0])
        country_pred = df["country"][test].map(by_country).to_numpy()

        # חשיבות מאפיינים: מערבבים עמודה אחת ובודקים כמה הדיוק יורד. על מדגם, כדי שירוץ מהר.
        sample = np.flatnonzero(test)[:20000]
        imp = permutation_importance(model, X.iloc[sample], y[sample], n_repeats=3,
                                     random_state=SEED, scoring="balanced_accuracy")

        # מטריצת בלבול: כל שורה = התשובה האמיתית, מנורמלת ל-100% (איזה חלק מהם המודל ניחש לכל תשובה)
        cm = confusion_matrix(y[test], pred, labels=[0, 1, 2], normalize="true")

        out[name] = {
            "accuracy": round(accuracy_score(y[test], pred), 4),
            "balanced": round(balanced_accuracy_score(y[test], pred), 4),
            "naive": round(float(np.mean(y[test] == naive_class)), 4),
            "countryOnly": round(float(np.mean(y[test] == country_pred)), 4),
            "importance": {f: round(float(v), 4) for f, v in zip(FEATURES, imp.importances_mean)},
            "confusion": np.round(cm, 4).tolist(),
        }
        print(f"{name:9} דיוק {out[name]['accuracy']:.1%} | ארץ בלבד {out[name]['countryOnly']:.1%} "
              f"| ניחוש נאיבי {out[name]['naive']:.1%} | חשיבות: {out[name]['importance']}")
    return out


def profiles(df: pd.DataFrame) -> list:
    """שלב 4: לכל צירוף של מאפיינים, הערכת המודל ומה שקרה בפועל."""
    combos = pd.DataFrame(list(product(*(CATEGORIES[f] for f in FEATURES))), columns=FEATURES)

    # הערכת המודל, אחרי אימון על כל העולים
    probs = {}
    for name in TARGETS:
        model = new_model().fit(encode(df), df[name])
        probs[name] = model.predict_proba(encode(combos))

    # מה קרה בפועל: לכל צירוף, כמה עולים היו בכל קבוצה ובאילו יישובים
    groups = df.groupby(FEATURES, observed=True)
    counts = {name: groups[name].value_counts().unstack(fill_value=0) for name in TARGETS}
    towns = groups["yeshuv_klita"].value_counts()
    town_index = {t: i for i, t in enumerate(TOWNS)}

    out = []
    for i, row in combos.iterrows():
        key = tuple(row[f] for f in FEATURES)
        n = int(groups.size().get(key, 0))
        item = {
            "k": [CATEGORIES[f].index(row[f]) for f in FEATURES],  # אינדקסים לרשימות ב-options
            "n": n,
            "model": {name: [round(float(p), 3) for p in probs[name][i]] for name in TARGETS},
        }
        if n > 0:
            item["actual"] = {name: [int(counts[name].loc[key].get(c, 0)) for c in range(3)] for name in TARGETS}
            # כל היישובים של הצירוף, מהגדול לקטן: [מספר היישוב ברשימה towns, מספר עולים]
            item["towns"] = [[town_index[t], int(c)] for t, c in towns.loc[key].items()]
        out.append(item)
    return out


def overall(df: pd.DataFrame) -> dict:
    """כלל העולים, להשוואה: כמה בכל קבוצה, וכמה בכל יישוב (לפי הסדר של רשימת towns)."""
    per_town = df["yeshuv_klita"].value_counts()
    return {
        "n": len(df),
        **{name: [int((df[name] == c).sum()) for c in range(3)] for name in TARGETS},
        "towns": [int(per_town[t]) for t in TOWNS],
    }


def town_table() -> list:
    """רשימת היישובים: שם, ומיקום [קו אורך, קו רוחב] או null כשאין קואורדינטות."""
    coords = pd.read_csv(COORDS, encoding="utf-8-sig").set_index("yeshuv_klita")
    return [{"name": t, "lonlat": [round(float(coords.at[t, "lon"]), 4), round(float(coords.at[t, "lat"]), 4)]
             if t in coords.index else None} for t in TOWNS]


def main() -> None:
    global CATEGORIES, TOWNS
    df = load()
    TOWNS = df["yeshuv_klita"].value_counts().index.tolist()  # מהגדול לקטן
    print(f"{len(df):,} עולים עם יישוב ומדדים")
    # הערכים האפשריים של כל מאפיין, מהשכיח לנדיר ("אחר" בסוף)
    CATEGORIES = {
        "country": [c for c in df["country"].value_counts().index if c != OTHER_COUNTRY] + [OTHER_COUNTRY],
        "age_group": AGE_LABELS,
        "gender": sorted(df["gender"].unique()),
        "job": [j for j in df["job"].value_counts().index if j != OTHER_JOB] + [OTHER_JOB],
    }

    result = {
        "features": FEATURES,
        "featureLabels": FEATURE_LABELS,
        "options": CATEGORIES,
        "targets": {name: {"label": t["label"], "classes": t["classes"]} for name, t in TARGETS.items()},
        "evaluation": evaluate(df),
        "towns": town_table(),
        "overall": overall(df),
        "profiles": profiles(df),
    }
    OUT.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    missing = sum(t["lonlat"] is None for t in result["towns"])
    print(f"יישובים: {len(TOWNS)}, מהם {missing} בלי קואורדינטות (לא יופיעו במפה)")
    print(f"נשמר: {OUT.relative_to(ROOT)} ({OUT.stat().st_size / 1e6:.1f}MB, {len(result['profiles']):,} צירופים)")


if __name__ == "__main__":
    main()

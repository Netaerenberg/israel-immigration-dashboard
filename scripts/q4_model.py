"""שאלה 4: מחשבון "לאן הגיעו עולים כמוך".

הסקריפט מכין את כל מה שעמוד 4 מציג, ושומר אותו בקובץ אחד: public/data/q4.json.
האתר לא מריץ Python, ולכן המודל מאומן כאן פעם אחת, והתוצאות נשמרות מראש לכל צירוף אפשרי.

מה הסקריפט עושה, לפי הסדר:
1. קורא את טבלת העולים ומקבץ את המאפיינים לקבוצות (ארץ, קבוצת גיל, מין, מקצוע).
   רק שנים 2015-2025, כמו בשאר העמודים (גם כשיתווספו לנתונים שנים מאוחרות יותר).
2. מגדיר שלושה דברים לנבא: רמה חברתית-כלכלית של היישוב, מיקום בין מרכז לפריפריה, ומחוז.
3. בודק את המודל ב-cross-validation (5-fold): מחלק את העולים ל-5 חלקים, וכל חלק משמש פעם אחת לבדיקה.
   משווה לניחוש נאיבי (תמיד התשובה השכיחה) ולניחוש לפי ארץ בלבד.
   הגדרות המודל נלקחות מ-scripts/q4_params.json, שנוצר ב-q4_tune.py (Optuna). אם אין קובץ, ברירת מחדל.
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
from sklearn.model_selection import StratifiedKFold

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "data" / "olim_final.csv.gz"
COORDS = ROOT / "data" / "town_coords.csv"  # קו רוחב ואורך לכל יישוב, למפה
PARAMS = ROOT / "scripts" / "q4_params.json"  # הגדרות המודל שנבחרו ב-q4_tune.py
YEARS = (2015, 2025)  # אותן שנים כמו בשאר העמודים
FOLDS = 5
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
    df = df[df["year_aliya"].between(*YEARS)]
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


def set_categories(df: pd.DataFrame) -> None:
    """הערכים האפשריים של כל מאפיין, מהשכיח לנדיר ("אחר" בסוף). משותף לאימון ולצירופים."""
    global CATEGORIES
    CATEGORIES = {
        "country": [c for c in df["country"].value_counts().index if c != OTHER_COUNTRY] + [OTHER_COUNTRY],
        "age_group": AGE_LABELS,
        "gender": sorted(df["gender"].unique()),
        "job": [j for j in df["job"].value_counts().index if j != OTHER_JOB] + [OTHER_JOB],
    }


def encode(df: pd.DataFrame) -> pd.DataFrame:
    """המודל עובד עם עמודות מסוג category (ולא טקסט חופשי)."""
    return pd.DataFrame({f: pd.Categorical(df[f], categories=CATEGORIES[f]) for f in FEATURES})


def model_params() -> tuple[str, dict]:
    """ההגדרות שנבחרו ב-q4_tune.py (Optuna), או ברירת מחדל אם עוד לא הורץ."""
    if PARAMS.exists():
        saved = json.loads(PARAMS.read_text(encoding="utf-8"))
        return saved["chosen"], saved["params"]
    return "default", {"max_iter": 200}


def new_model() -> HistGradientBoostingClassifier:
    # Gradient Boosting: הרבה עצי החלטה קטנים, שכל אחד מתקן את הטעויות של הקודמים.
    # מתאים לטבלאות עם עמודות קטגוריות, ורץ מהר.
    return HistGradientBoostingClassifier(categorical_features="from_dtype", random_state=SEED, **model_params()[1])


def evaluate(df: pd.DataFrame) -> dict:
    """שלב 3: עד כמה המודל טוב? Cross-validation: 5 בדיקות, כל פעם על חמישית מהעולים שהמודל לא ראה.
    המספרים הם ממוצע של 5 הבדיקות, וסטיית התקן מראה כמה הם יציבים."""
    X = encode(df)
    folds = list(StratifiedKFold(FOLDS, shuffle=True, random_state=SEED).split(X, df["socio"]))
    out = {}
    for name in TARGETS:
        y = df[name].to_numpy()
        acc, bal, naive, country = [], [], [], []
        for i, (train, test) in enumerate(folds):
            model = new_model().fit(X.iloc[train], y[train])
            pred = model.predict(X.iloc[test])
            acc.append(accuracy_score(y[test], pred))
            bal.append(balanced_accuracy_score(y[test], pred))
            # ניחוש נאיבי: תמיד לנחש את התשובה השכיחה באימון
            naive.append(np.mean(y[test] == np.bincount(y[train]).argmax()))
            # ארץ בלבד: לכל ארץ, לנחש את התשובה השכיחה אצל עולי אותה ארץ
            by_country = pd.Series(y[train]).groupby(df["country"].to_numpy()[train]).agg(lambda s: s.mode().iat[0])
            country.append(np.mean(y[test] == df["country"].iloc[test].map(by_country).to_numpy()))
            if i == 0:
                # חשיבות מאפיינים (בבדיקה הראשונה): מערבבים עמודה אחת ובודקים כמה הדיוק יורד. על מדגם, כדי שירוץ מהר.
                sample = test[:20000]
                imp = permutation_importance(model, X.iloc[sample], y[sample], n_repeats=3,
                                             random_state=SEED, scoring="balanced_accuracy")
                # מטריצת בלבול: כל שורה = התשובה האמיתית, מנורמלת ל-100%
                cm = confusion_matrix(y[test], pred, labels=[0, 1, 2], normalize="true")
        r = lambda xs: round(float(np.mean(xs)), 4)
        out[name] = {
            "accuracy": r(acc), "accuracySd": round(float(np.std(acc)), 4), "balanced": r(bal),
            "naive": r(naive), "countryOnly": r(country), "folds": FOLDS,
            "importance": {f: round(float(v), 4) for f, v in zip(FEATURES, imp.importances_mean)},
            "confusion": np.round(cm, 4).tolist(),
        }
        print(f"{name:9} דיוק {out[name]['accuracy']:.1%} (±{out[name]['accuracySd']:.1%}) | ארץ בלבד {out[name]['countryOnly']:.1%} "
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


def tuning_summary() -> dict | None:
    """תוצאות הניסיונות לשיפור (cross-validation לכל הגדרה), מתוך q4_params.json, להצגה בעמוד."""
    if not PARAMS.exists():
        return None
    cv = json.loads(PARAMS.read_text(encoding="utf-8"))["cv"]
    return {t: {c: r["accuracy"] for c, r in v.items()} for t, v in cv.items()}


def town_table() -> list:
    """רשימת היישובים: שם, ומיקום [קו אורך, קו רוחב] או null כשאין קואורדינטות."""
    coords = pd.read_csv(COORDS, encoding="utf-8-sig").set_index("yeshuv_klita")
    return [{"name": t, "lonlat": [round(float(coords.at[t, "lon"]), 4), round(float(coords.at[t, "lat"]), 4)]
             if t in coords.index else None} for t in TOWNS]


def main() -> None:
    global TOWNS
    df = load()
    TOWNS = df["yeshuv_klita"].value_counts().index.tolist()  # מהגדול לקטן
    set_categories(df)
    chosen, params = model_params()
    print(f"{len(df):,} עולים עם יישוב ומדדים, שנים {YEARS[0]}-{YEARS[1]} | הגדרות המודל: {chosen} {params}")

    result = {
        "features": FEATURES,
        "featureLabels": FEATURE_LABELS,
        "options": CATEGORIES,
        "targets": {name: {"label": t["label"], "classes": t["classes"]} for name, t in TARGETS.items()},
        "years": list(YEARS),
        "model": {"chosen": chosen, "params": params, "tuning": tuning_summary()},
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

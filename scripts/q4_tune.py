"""שאלה 4: ניסיונות לשפר את המודל (בעקבות הפגישה עם המתרגל).

מה נבדק:
1. Cross-validation: במקום חלוקה אחת ל-80/20, חלוקה ל-5 חלקים (5-fold). כל חלק משמש פעם אחת לבדיקה,
   והתוצאה היא ממוצע של 5 בדיקות, עם סטיית תקן. כך המספרים לא תלויים במזל של חלוקה אחת.
2. Optuna: חיפוש אוטומטי של הגדרות המודל (מספר העצים, קצב הלמידה, גודל העצים וכו').
   Optuna מנסה צירופים של הגדרות, לומד מהניסיונות הקודמים, ובוחר את הצירוף שנתן את הדיוק הגבוה ביותר.
3. תיקון נתונים: משקל לפי גודל הקבוצה (class_weight="balanced"), כדי שהמודל לא יעדיף תמיד את הקבוצה הגדולה.

התוצאה נשמרת ב-scripts/q4_params.json, ו-q4_model.py משתמש בהגדרות האלה.
הרצה (כ-15 דקות, צריך pip install optuna):
    python scripts/q4_tune.py
"""
import json
import time
from pathlib import Path

import numpy as np
import optuna
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import accuracy_score, balanced_accuracy_score
from sklearn.model_selection import StratifiedKFold, cross_validate

import q4_model as m

OUT = Path(__file__).resolve().parent / "q4_params.json"
TRIALS = 30  # כמה צירופי הגדרות Optuna מנסה
TUNE_SAMPLE = 120_000  # החיפוש רץ על מדגם, כדי שיסתיים בזמן סביר; הבדיקה הסופית על כל העולים


def model(**params) -> HistGradientBoostingClassifier:
    return HistGradientBoostingClassifier(categorical_features="from_dtype", random_state=m.SEED, **params)


def tune(X, y) -> dict:
    """Optuna: מחפש את ההגדרות עם הדיוק הממוצע הגבוה ביותר ב-3-fold על מדגם."""
    rng = np.random.RandomState(m.SEED)
    idx = rng.choice(len(y), size=min(TUNE_SAMPLE, len(y)), replace=False)
    Xs, ys = X.iloc[idx], y[idx]
    cv = StratifiedKFold(3, shuffle=True, random_state=m.SEED)

    def objective(trial: optuna.Trial) -> float:
        params = {
            "learning_rate": trial.suggest_float("learning_rate", 0.02, 0.3, log=True),
            "max_iter": trial.suggest_int("max_iter", 100, 600, step=50),
            "max_leaf_nodes": trial.suggest_int("max_leaf_nodes", 15, 127, log=True),
            "min_samples_leaf": trial.suggest_int("min_samples_leaf", 20, 400, log=True),
            "l2_regularization": trial.suggest_float("l2_regularization", 1e-3, 10.0, log=True),
        }
        return cross_validate(model(**params), Xs, ys, cv=cv, scoring="accuracy")["test_score"].mean()

    optuna.logging.set_verbosity(optuna.logging.WARNING)
    study = optuna.create_study(direction="maximize", sampler=optuna.samplers.TPESampler(seed=m.SEED))
    study.optimize(objective, n_trials=TRIALS)
    print(f"Optuna: הכי טוב {study.best_value:.3%} אחרי {TRIALS} ניסיונות: {study.best_params}")
    return study.best_params


def cv_score(make, X, y) -> dict:
    """5-fold על כל העולים: ממוצע וסטיית תקן של דיוק ודיוק מאוזן."""
    cv = StratifiedKFold(5, shuffle=True, random_state=m.SEED)
    r = cross_validate(make(), X, y, cv=cv, scoring=["accuracy", "balanced_accuracy"], n_jobs=1)
    return {"accuracy": round(r["test_accuracy"].mean(), 4), "accuracySd": round(r["test_accuracy"].std(), 4),
            "balanced": round(r["test_balanced_accuracy"].mean(), 4)}


def main() -> None:
    df = m.load()
    m.set_categories(df)
    X = m.encode(df)
    t0 = time.time()
    best = tune(X, df["socio"].to_numpy())  # מכווננים על השאלה החברתית-כלכלית, ומשתמשים באותן הגדרות לכולן
    configs = {
        "default": lambda: model(max_iter=200),
        "optuna": lambda: model(**best),
        "balanced": lambda: model(**best, class_weight="balanced"),
    }
    results = {}
    for name in m.TARGETS:
        y = df[name].to_numpy()
        results[name] = {c: cv_score(make, X, y) for c, make in configs.items()}
        print(name, {c: f"{r['accuracy']:.1%}±{r['accuracySd']:.1%} (מאוזן {r['balanced']:.1%})" for c, r in results[name].items()})
    # בוחרים את ההגדרות עם הדיוק הממוצע הגבוה ביותר על שלוש השאלות
    mean = {c: np.mean([results[t][c]["accuracy"] for t in m.TARGETS]) for c in configs}
    chosen = max(mean, key=mean.get)
    params = {"default": {"max_iter": 200}, "optuna": best, "balanced": {**best, "class_weight": "balanced"}}[chosen]
    OUT.write_text(json.dumps({"chosen": chosen, "params": params, "cv": results}, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"נבחר: {chosen} | נשמר: {OUT.name} | {time.time() - t0:.0f} שניות")


if __name__ == "__main__":
    main()

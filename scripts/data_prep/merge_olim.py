"""איחוד קובצי העולים השנתיים לקובץ אחד.
שימוש: python3 merge_olim.py <תיקיית קבצים> <קובץ פלט>
"""
import glob
import os
import sys

import pandas as pd

COLS = ["year_aliya", "month_aliya", "age", "age_tday", "gender", "erez_moza",
        "subcont", "yeshuv_klita", "machoz", "mikzoa"]
ENCODINGS = ["utf-8-sig", "cp1255", "utf-16"]


def read_any(path):
    for enc in ENCODINGS:
        try:
            return pd.read_csv(path, encoding=enc), enc
        except (UnicodeDecodeError, UnicodeError):
            continue
    raise ValueError(f"לא הצלחתי לקרוא את {path}")


def main(folder, out):
    frames = []
    for path in sorted(glob.glob(os.path.join(folder, "*.csv"))):
        df, enc = read_any(path)
        df.columns = [c.strip() for c in df.columns]
        if set(COLS) - set(df.columns) and len(df.columns) == len(COLS):
            # כותרות בעברית (למשל ב-2024): אותן עמודות באותו סדר
            print(f"   {os.path.basename(path)}: כותרות בעברית, ממופות לפי סדר: {list(df.columns)}")
            df.columns = COLS
        missing = set(COLS) - set(df.columns)
        if missing:
            print(f"!! {os.path.basename(path)}: חסרות עמודות {missing}")
            continue
        years = sorted(df["year_aliya"].unique())
        print(f"{os.path.basename(path):<12} {enc:<9} {len(df):>7,} שורות, שנים {years}")
        frames.append(df[COLS])

    all_df = pd.concat(frames, ignore_index=True)
    for c in ["gender", "erez_moza", "subcont", "yeshuv_klita", "machoz", "mikzoa"]:
        all_df[c] = all_df[c].astype(str).str.strip()
    # שם המחוז השתנה בין השנים
    all_df["machoz"] = all_df["machoz"].replace({"מחוז הצפון": "מחוז חיפה והצפון"})

    print("\nסך הכל:", f"{len(all_df):,}", "עולים")
    print("שורות כפולות לגמרי:", f"{all_df.duplicated().sum():,}")
    print("עולים לפי שנה:\n", all_df.groupby("year_aliya").size().to_string())
    print("\nשמות מחוזות (לבדוק אחידות):\n", all_df["machoz"].value_counts().to_string())
    print("\nמספר ערכים:",
          {c: all_df[c].nunique() for c in ["erez_moza", "subcont", "yeshuv_klita", "mikzoa"]})
    print("טווח גילים:", all_df["age"].min(), "-", all_df["age"].max())

    all_df.to_csv(out, index=False, encoding="utf-8-sig")
    print("\nנשמר:", out)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])

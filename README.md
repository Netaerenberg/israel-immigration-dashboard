# מאין ולאן: העלייה לישראל 2015-2025

פרויקט הגמר בקורס ויזואליזציה של מידע (סמסטר א', תשפ"ז). דאשבורד אינטראקטיבי שבודק לאן נקלטים עולים מארצות מוצא שונות, מה רמתם החברתית-כלכלית ומיקומם הפריפריאלי של יישובי הקליטה, וכיצד זה השתנה לאורך השנים.

**האתר:** https://netaerenberg.github.io/israel-immigration-dashboard/

האתר סטטי ומתארח בדפי גיטהאב, ולכן הוא תמיד זמין: אין שרת שצריך לרוץ, להתעורר או להתקין.

## הרצה מקומית

```bash
npm install          # פעם אחת
npm run dev          # שרת פיתוח: http://localhost:5173/israel-immigration-dashboard/
npm run build        # בדיקת טיפוסים ובנייה (כמו בפריסה)
```

כשהנתונים משתנים (רק אז צריך פייתון):

```bash
pip install -r requirements.txt
python scripts/build_json.py     # מייצר מחדש את public/data/*.json
```

## איך זה עובד

```
data/olim_final.csv.gz  --(scripts/build_json.py)-->  public/data/*.json  --(React + ECharts)-->  האתר
```

- **פייתון** משמש רק להכנת הנתונים, פעם אחת, על המחשב. הטבלה של 384,644 העולים נשמרת ברמת העולה, כטבלת עובדות וטבלאות ממד (יישובים, ארצות), בקובצי JSON דחוסים (כ-0.7MB).
- **האתר** (ריאקט, טייפסקריפט, ECharts, ורכיבי ממשק מ-MUI) טוען את קובצי ה-JSON ומחשב את הסינון והתרשימים בדפדפן.
- **פריסה:** כל דחיפה ל-`main` בונה ומפרסמת את האתר מחדש (`.github/workflows/deploy.yml`).

## מבנה הפרויקט

```
src/
  pages/
    Home.tsx                 # עמוד פתיחה: השאלה המרכזית ושאלות המשנה
    Q1Socio.tsx              # שאלה 1 (תהל ולינוי)
    Q2Periphery.tsx          # שאלה 2 (מאי)
    Q3Trends.tsx             # שאלה 3 (נטע)
    Q4Prediction.tsx         # שאלה 4: חיזוי (תהל ולינוי)
  components/
    Chart.tsx                # כל תרשים מוצג דרכו (עיצוב אחיד + משפט הסבר)
    QuestionPage.tsx         # מסגרת לעמוד שאלה: כותרת, שאלה, מסננים, טעינה
    Filters.tsx              # מסנני שנה, מין וגיל
  lib/
    data.ts                  # טעינת הנתונים ופונקציות עזר (applyFilters, countBy, total)
    theme.ts                 # פלטות הצבעים ועיצוב הצירים (ראו docs/DESIGN_GUIDE.md)
    constants.ts             # אירועים עולמיים ושמות הנתונים בעברית
    mui.tsx                  # ערכת הנושא של MUI: ימין-לשמאל, גופן וצבעים
    types.ts                 # מבנה קובצי ה-JSON
  App.tsx                    # ניווט בין העמודים (לא לערוך בלי לעדכן את הקבוצה)
  styles.css                 # ימין-לשמאל וטיפוגרפיה
public/data/                 # קובצי ה-JSON שהאתר טוען (נוצרים מ-scripts/build_json.py)
data/                        # נתוני המקור אחרי איחוד וחיבור למדדי הלמ"ס
scripts/                     # הכנת הנתונים בפייתון
docs/DESIGN_GUIDE.md         # מדריך העיצוב: כללי הצבע והערוצים של הקורס
docs/AI_USAGE.md             # תיעוד השימוש בכלי בינה מלאכותית (לנספח הדו"ח)
```

## חלוקת העבודה

| שאלה | קובץ | אחראית |
| --- | --- | --- |
| 1. רמה חברתית-כלכלית | `src/pages/Q1Socio.tsx` | תהל ולינוי |
| 2. מרכז ופריפריה | `src/pages/Q2Periphery.tsx` | מאי |
| 3. שינויים לאורך זמן | `src/pages/Q3Trends.tsx` | נטע |
| 4. חיזוי | `src/pages/Q4Prediction.tsx` | תהל ולינוי |

כללי העבודה המשותפת נמצאים ב-[CONTRIBUTING.md](CONTRIBUTING.md).

## עיצוב

כל התרשימים משתמשים בעיצוב משותף. **חובה לקרוא את [docs/DESIGN_GUIDE.md](docs/DESIGN_GUIDE.md) לפני שמוסיפים תרשים.**

## הנתונים

תיאור העמודות ב-[data/README.md](data/README.md).

## שימוש בבינה מלאכותית

ההנחיות מחייבות לתעד כל שימוש בכלי בינה מלאכותית. כל שימוש נרשם ב-[docs/AI_USAGE.md](docs/AI_USAGE.md), וממנו נכתב הנספח בדו"ח.

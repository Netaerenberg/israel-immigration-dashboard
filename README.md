# מאין ולאן: העלייה לישראל 2015-2025

פרויקט הגמר בקורס ויזואליזציה של מידע (סמסטר א', תשפ"ז). דאשבורד אינטראקטיבי (Streamlit) שבודק לאן נקלטים עולים מארצות מוצא שונות, מה רמתם החברתית-כלכלית ומיקומם הפריפריאלי של יישובי הקליטה, וכיצד זה השתנה לאורך השנים.

## הרצה מקומית

```bash
pip install -r requirements.txt
streamlit run app.py
```

## מבנה הפרויקט

```
app.py                                  # ניווט בין העמודים (לא לערוך בלי לעדכן את הקבוצה)
views/
  home.py                               # עמוד פתיחה: השאלה המרכזית ושאלות המשנה
  q1_socioeconomic_clusters.py          # שאלה 1 (תהל ולינוי)
  q2_periphery_clusters.py              # שאלה 2 (מאי)
  q3_trends_over_time.py                # שאלה 3 (נטע)
  q4_prediction.py                      # שאלה 4: חיזוי (תהל ולינוי)
common/                                 # קוד משותף: נתונים, מסננים, קבועים, עיצוב (theme.py, style.py)
.streamlit/config.toml                  # צבעי הנושא של Streamlit
docs/DESIGN_GUIDE.md                    # מדריך העיצוב: כללי הצבע והערוצים של הקורס
data/olim_final.csv.gz                  # נתוני העולים אחרי איחוד וחיבור למדדי הלמ"ס
scripts/data_prep/                      # סקריפטי הכנת הנתונים (לתיעוד בדו"ח, לא נדרשים להרצה)
```

## חלוקת העבודה

| שאלה | קובץ | אחראית |
| --- | --- | --- |
| 1. רמה חברתית-כלכלית | `views/q1_socioeconomic_clusters.py` | תהל ולינוי |
| 2. מרכז ופריפריה | `views/q2_periphery_clusters.py` | מאי |
| 3. שינויים לאורך זמן | `views/q3_trends_over_time.py` | נטע |
| 4. חיזוי | `views/q4_prediction.py` | תהל ולינוי |

כללי העבודה המשותפת נמצאים ב-[CONTRIBUTING.md](CONTRIBUTING.md).

## עיצוב

כל התרשימים משתמשים בעיצוב משותף. **חובה לקרוא את [docs/DESIGN_GUIDE.md](docs/DESIGN_GUIDE.md) לפני שמוסיפים תרשים.**

## הנתונים

תיאור העמודות ב-[data/README.md](data/README.md).

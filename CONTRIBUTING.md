# כללי עבודה משותפת

המטרה: שכל אחת תעבוד במקביל בלי לדרוס את העבודה של האחרות.

## כללי הברזל

1. **כל אחת עורכת רק את קובץ השאלה שלה** (`views/qN_*.py`). פונקציות עזר שלך כותבים באותו קובץ, מתחת לשורת ה-TODO.
2. **לא עובדים ישירות על `main`.** כל אחת פותחת ענף משלה:
   ```bash
   git checkout -b q1-socioeconomic     # q2-periphery / q3-trends / q4-prediction
   ```
3. **קבצים משותפים** (`app.py`, `common/`, `requirements.txt`, `data/`) משנים רק אחרי שמודיעים בקבוצה, ובמיזוג נפרד וקטן.
4. **ספרייה חדשה:** מוסיפים אותה ל-`requirements.txt` ומודיעים בקבוצה. זו הסיבה העיקרית שהאתר נשבר אחרי פרסום.
5. **לא מוסיפים לגיט קבצי נתונים גדולים.** הקובץ הלא-דחוס (70MB) חסום ב-`.gitignore`.

## תהליך עבודה יומיומי

```bash
git pull origin main                  # לפני שמתחילים
git checkout q1-socioeconomic
git merge main                        # מביאים את מה שהאחרות מיזגו
# ...עובדים, בודקים עם: streamlit run app.py
git add views/q1_socioeconomic_clusters.py
git commit -m "q1: תרשים התפלגות אשכולות לפי ארץ מוצא"
git push origin q1-socioeconomic
```

כשהעמוד מוכן, פותחים Pull Request ל-`main` וחברה אחת מסתכלת לפני המיזוג.

## מה זמין לכולן ב-`common/`

| קובץ | מה יש בו |
| --- | --- |
| `common/data.py` | `load_olim()`: טבלת העולים (נטענת פעם אחת ונשמרת במטמון) |
| `common/filters.py` | `sidebar_filters(df, key_prefix)`: מסנני שנה, מין וגיל לסרגל הצד |
| `common/constants.py` | `EVENTS` (אירועים עולמיים), `COLUMN_LABELS` (שמות עמודות בעברית) |
| `common/style.py` | עיצוב ימין-לשמאל וטיפוגרפיה (מופעל כבר ב-`app.py`) |
| `common/theme.py` | פלטות צבעים, תבנית Plotly ו-`show_chart`, `style_figure`, `top_n_with_other` (ראו [docs/DESIGN_GUIDE.md](docs/DESIGN_GUIDE.md)) |

## להוסיף עמוד חדש

מוסיפים שורת `st.Page(...)` ברשימה ב-`app.py` ואת הקובץ ב-`views/`.
